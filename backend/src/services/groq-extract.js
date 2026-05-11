import xlsx from 'xlsx';

const GROQ_URL       = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL  = 'llama-3.3-70b-versatile';
const MAX_ROWS       = 1000;
const BATCH_SIZE     = 20;
const MIN_BATCH_SIZE = 4;
const MAX_RETRIES    = 4;
const TOKEN_HEADROOM = 1500;

const SYSTEM_PROMPT = `You are a strict data-extraction assistant for an HR employee management system.
Given raw spreadsheet rows (in arbitrary column layouts), extract employee records into this exact schema.

Schema fields (use null for unknown):
- name           (string, REQUIRED) — full name of the employee
- designation    (string|null)      — job title / role
- department     (string|null)      — department or team
- manager        (string|null)      — direct manager's name
- total_exp_yrs  (number|null)      — total years of professional experience (0–60)
- jft_exp_yrs    (number|null)      — years at current company (0–60)
- comm_score     (number|null)      — communication score on a 0–10 scale
- primary_skills (string|null)      — comma-separated skills
- current_project (string|null)     — current project

Rules:
- Map column names intelligently. Examples: "Full Name" / "Employee Name" / "Name" → name; "Role" / "Title" → designation; "Team" / "Dept" → department; "Years of Experience" / "YoE" / "Tenure" → total_exp_yrs; "Skills" / "Tech Stack" → primary_skills.
- Parse numeric strings: "5 years" → 5, "8/10" → 8, "9.5" → 9.5.
- If comm_score is given on a different scale (e.g. 1–5), normalise to 0–10 by multiplying. Note the scale in warnings.
- Skip rows whose name cannot be confidently determined. Record each skip in "warnings".
- Trim whitespace. Use null (not empty string) for missing values.
- Return STRICTLY VALID JSON only, matching:
  { "rows": [ { ...employee... }, ... ], "warnings": ["...", "..."] }
- Do not invent skills or projects that are not present in the source.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function parseDurationSeconds(s) {
  if (!s || typeof s !== 'string') return 0;
  let total = 0;
  for (const m of s.matchAll(/(\d+\.?\d*)\s*(ms|s|m|h)/g)) {
    const n = parseFloat(m[1]);
    if (m[2] === 'ms')      total += n / 1000;
    else if (m[2] === 's')  total += n;
    else if (m[2] === 'm')  total += n * 60;
    else if (m[2] === 'h')  total += n * 3600;
  }
  return total;
}

function readRateLimit(headers) {
  return {
    remainingTokens: parseFloat(headers.get('x-ratelimit-remaining-tokens') || 'NaN'),
    limitTokens:     parseFloat(headers.get('x-ratelimit-limit-tokens')     || 'NaN'),
    resetSeconds:    parseDurationSeconds(headers.get('x-ratelimit-reset-tokens')),
    retryAfter:      parseFloat(headers.get('retry-after') || 'NaN'),
  };
}

function estimateBatchTokens(rows) {
  const inputTokens = Math.ceil(JSON.stringify(rows).length / 4);
  return 700 + inputTokens + Math.ceil(inputTokens * 0.9);
}

function coerceNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function sanitiseRow(r) {
  if (!r || typeof r !== 'object') return null;
  const name = typeof r.name === 'string' ? r.name.trim() : null;
  if (!name) return null;
  return {
    name,
    designation:     typeof r.designation === 'string'      ? r.designation.trim()      : null,
    department:      typeof r.department === 'string'       ? r.department.trim()       : null,
    manager:         typeof r.manager === 'string'          ? r.manager.trim()          : null,
    total_exp_yrs:   coerceNumber(r.total_exp_yrs),
    jft_exp_yrs:     coerceNumber(r.jft_exp_yrs),
    comm_score:      (() => { const n = coerceNumber(r.comm_score); return n === null ? null : Math.max(0, Math.min(10, n)); })(),
    primary_skills:  typeof r.primary_skills === 'string'   ? r.primary_skills.trim()   : null,
    current_project: typeof r.current_project === 'string'  ? r.current_project.trim()  : null,
  };
}

async function callGroqOnce(rows, sheetName) {
  const userPrompt = `Sheet name: "${sheetName}"\nRows (JSON):\n${JSON.stringify(rows)}`;
  return fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: userPrompt },
      ],
      temperature: 0,
      response_format: { type: 'json_object' },
      max_tokens: 4096,
    }),
    signal: AbortSignal.timeout(90_000),
  });
}

async function processSlice(batch, sheetName, ctx) {
  let workingSlice = batch;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const res = await callGroqOnce(workingSlice, sheetName);
    const rl  = readRateLimit(res.headers);

    if (res.status === 413) {
      if (workingSlice.length <= MIN_BATCH_SIZE) {
        throw new Error(`Batch ${ctx.batchIndex + 1}: even ${MIN_BATCH_SIZE} rows exceed Groq's request limit.`);
      }
      const half = Math.max(MIN_BATCH_SIZE, Math.floor(workingSlice.length / 2));
      ctx.emit({ type: 'shrink', batch: ctx.batchIndex + 1, from: workingSlice.length, to: half });
      workingSlice = workingSlice.slice(0, half);
      continue;
    }

    if (res.status === 429) {
      const waitSec = Number.isFinite(rl.retryAfter) ? rl.retryAfter
                    : rl.resetSeconds > 0           ? rl.resetSeconds
                    : 5 * attempt;
      ctx.emit({ type: 'retry', batch: ctx.batchIndex + 1, attempt, waitSeconds: waitSec });
      await sleep((waitSec + 0.5) * 1000);
      continue;
    }

    if (!res.ok) {
      let body = '';
      try { body = await res.text(); } catch {}
      throw new Error(`Groq ${res.status}: ${body.slice(0, 200)}`);
    }

    const data = await res.json();
    return { data, rateLimit: rl, sliceSize: workingSlice.length };
  }

  throw new Error(`Batch ${ctx.batchIndex + 1}: retries exhausted (${MAX_RETRIES}).`);
}

export async function extractWithGroq(buffer, { onEvent } = {}) {
  const emit = (e) => { try { onEvent?.({ ...e, ts: Date.now() }); } catch {} };

  if (!process.env.GROQ_API_KEY) {
    return { ok: false, error: 'AI extraction is unavailable — set GROQ_API_KEY in backend/.env to enable it.' };
  }

  let wb;
  try { wb = xlsx.read(buffer, { type: 'buffer' }); }
  catch { return { ok: false, error: 'Could not read the Excel file.' }; }

  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { ok: false, error: 'Workbook has no sheets.' };
  const sheet = wb.Sheets[sheetName];

  const rawRows = xlsx.utils.sheet_to_json(sheet, { defval: null, raw: true });
  if (rawRows.length === 0) return { ok: false, error: 'Sheet appears empty.' };
  if (rawRows.length > MAX_ROWS) {
    return { ok: false, error: `Sheet has ${rawRows.length} rows. AI extraction is capped at ${MAX_ROWS} per file.` };
  }

  emit({ type: 'parse', sheetName, totalRows: rawRows.length });

  const allRows     = [];
  const allWarnings = [];
  let totalTokens = 0, promptTokens = 0, completionTokens = 0;
  const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
  let lastRateLimit = null;

  const queue = chunk(rawRows, BATCH_SIZE);
  const plannedBatches = queue.length;
  emit({ type: 'plan', batches: plannedBatches, batchSize: BATCH_SIZE, model });

  let batchIndex = 0;

  while (queue.length > 0) {
    const batch = queue.shift();
    const batchNo = batchIndex + 1;

    if (lastRateLimit && Number.isFinite(lastRateLimit.remainingTokens)) {
      const need = estimateBatchTokens(batch) + TOKEN_HEADROOM;
      if (need > lastRateLimit.remainingTokens && lastRateLimit.resetSeconds > 0) {
        const waitSec = lastRateLimit.resetSeconds + 0.5;
        emit({
          type: 'throttle',
          batch: batchNo,
          waitSeconds: waitSec,
          need,
          have: lastRateLimit.remainingTokens,
          reason: 'TPM budget',
        });
        await sleep(waitSec * 1000);
      }
    }

    emit({ type: 'batch_start', batch: batchNo, totalBatches: plannedBatches, rows: batch.length });

    const ctx = { batchIndex, emit };

    let result;
    try {
      result = await processSlice(batch, sheetName, ctx);
    } catch (e) {
      emit({ type: 'error', error: e.message || String(e), batch: batchNo });
      return { ok: false, error: e.message || String(e) };
    }

    if (result.sliceSize < batch.length) {
      const leftover = batch.slice(result.sliceSize);
      queue.unshift(leftover);
    }

    const content = result.data?.choices?.[0]?.message?.content;
    let extracted = 0;
    let batchWarnings = [];
    if (content) {
      let parsed;
      try { parsed = JSON.parse(content); }
      catch {
        allWarnings.push(`Batch ${batchNo}: malformed JSON response, skipped.`);
        parsed = null;
      }
      if (parsed) {
        const batchRows = Array.isArray(parsed.rows) ? parsed.rows : [];
        batchWarnings  = Array.isArray(parsed.warnings) ? parsed.warnings : [];
        for (const r of batchRows) {
          const clean = sanitiseRow(r);
          if (clean) { allRows.push(clean); extracted++; }
        }
        for (const w of batchWarnings) allWarnings.push(`Batch ${batchNo}: ${w}`);
      }
    } else {
      allWarnings.push(`Batch ${batchNo}: empty response.`);
    }

    if (result.data?.usage) {
      totalTokens      += result.data.usage.total_tokens      || 0;
      promptTokens     += result.data.usage.prompt_tokens     || 0;
      completionTokens += result.data.usage.completion_tokens || 0;
    }

    emit({
      type: 'batch_done',
      batch: batchNo,
      totalBatches: plannedBatches,
      extracted,
      skipped: result.sliceSize - extracted,
      tokensInBatch: result.data?.usage?.total_tokens || 0,
      tokensRemaining: Number.isFinite(result.rateLimit?.remainingTokens) ? result.rateLimit.remainingTokens : null,
      warnings: batchWarnings,
    });

    lastRateLimit = result.rateLimit;
    batchIndex++;
  }

  if (allRows.length === 0) {
    return { ok: false, error: 'Groq could not extract any valid employee rows. Check the file contents.' };
  }

  return {
    ok: true,
    rows: allRows,
    warnings: allWarnings,
    totalRows: rawRows.length,
    model,
    batches: batchIndex,
    tokensUsed: { total_tokens: totalTokens, prompt_tokens: promptTokens, completion_tokens: completionTokens },
  };
}

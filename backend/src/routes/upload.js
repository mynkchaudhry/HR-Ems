import express from 'express';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { db, withTx, nowIso } from '../services/db.js';
import { parseExcelBuffer } from '../services/excel-parse.js';
import { extractWithGroq } from '../services/groq-extract.js';
import { applyTiers } from '../services/tier-calc.js';
import { audit } from '../utils/audit.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      || file.mimetype === 'application/octet-stream'
      || /\.xlsx$/i.test(file.originalname);
    if (ok) cb(null, true);
    else cb(new Error('Only .xlsx files are allowed'));
  },
});

const previewCache = new Map();
const PREVIEW_TTL_MS = 10 * 60 * 1000;

function cachePreview(rows) {
  const token = uuid();
  const expiresAt = Date.now() + PREVIEW_TTL_MS;
  previewCache.set(token, { rows, expiresAt });
  for (const [k, v] of previewCache) if (v.expiresAt < Date.now()) previewCache.delete(k);
  return token;
}

/* ──────────────────────  Streaming jobs  ────────────────────── */

const jobs = new Map(); // jobId -> { status, events, listeners, expiresAt, fileName }
const JOB_TTL_MS = 30 * 60 * 1000;

function gcJobs() {
  const now = Date.now();
  for (const [id, job] of jobs) if (job.expiresAt < now) jobs.delete(id);
}

function makeJob(meta = {}) {
  const id = uuid();
  jobs.set(id, {
    id,
    status: 'running',
    events: [],
    listeners: new Set(),
    expiresAt: Date.now() + JOB_TTL_MS,
    ...meta,
  });
  gcJobs();
  return id;
}

function pushEvent(jobId, event) {
  const job = jobs.get(jobId);
  if (!job) return;
  const enriched = { ...event, ts: event.ts || Date.now() };
  job.events.push(enriched);

  // mirror to backend terminal for visibility
  const prefix = `[upload:${jobId.slice(0, 8)}]`;
  if (event.type === 'parse')        console.log(`${prefix} parse · sheet="${event.sheetName}" rows=${event.totalRows}`);
  else if (event.type === 'plan')    console.log(`${prefix} plan · ${event.batches} batches × ${event.batchSize} rows · model=${event.model}`);
  else if (event.type === 'batch_start') console.log(`${prefix} → batch ${event.batch}/${event.totalBatches} (${event.rows} rows)`);
  else if (event.type === 'batch_done')  console.log(`${prefix} ← batch ${event.batch}/${event.totalBatches} · extracted=${event.extracted} skipped=${event.skipped} tokens=${event.tokensInBatch} remaining=${event.tokensRemaining ?? '?'}`);
  else if (event.type === 'throttle')    console.log(`${prefix} ⏸ throttle ${event.waitSeconds.toFixed(1)}s · need=${event.need} have=${event.have} (${event.reason})`);
  else if (event.type === 'retry')       console.log(`${prefix} ↻ retry batch ${event.batch} attempt=${event.attempt} wait=${event.waitSeconds.toFixed(1)}s`);
  else if (event.type === 'shrink')      console.log(`${prefix} ✂ batch ${event.batch} shrunk ${event.from} → ${event.to} rows (413)`);
  else if (event.type === 'complete')    console.log(`${prefix} ✓ complete · ${event.payload.total_rows} rows · ${event.payload.batches || 1} batches · ${event.payload.tokens_used?.total_tokens || 0} tokens`);
  else if (event.type === 'error')       console.log(`${prefix} ✗ error: ${event.error}`);

  for (const send of job.listeners) {
    try { send(enriched); } catch {}
  }
}

function finishJob(jobId, terminalEvent) {
  pushEvent(jobId, terminalEvent);
  const job = jobs.get(jobId);
  if (!job) return;
  job.status = terminalEvent.type === 'error' ? 'error' : 'done';
  for (const send of job.listeners) { try { send({ type: '__end__' }); } catch {} }
  job.listeners.clear();
}

/* ──────────────────────  Public routes  ────────────────────── */

// Legacy synchronous endpoint (kept for compatibility)
router.post('/upload-excel', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const useAi = req.query.ai === 'true' || req.query.ai === '1';

    const result = useAi
      ? await extractWithGroq(req.file.buffer)
      : parseExcelBuffer(req.file.buffer);

    if (!result.ok) return res.status(400).json({ error: result.error });

    const token = cachePreview(result.rows);
    res.json({
      ok: true,
      token,
      total_rows: result.rows.length,
      preview: result.rows.slice(0, 5),
      warnings: result.warnings || [],
      source: useAi ? 'ai' : 'strict',
      model: result.model || null,
      batches: result.batches || null,
      tokens_used: result.tokensUsed || null,
    });
  } catch (e) {
    next(e);
  }
});

// Streaming start: returns jobId immediately, processes async in the background
router.post('/upload-excel/start', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const useAi = req.query.ai === 'true' || req.query.ai === '1';

  const jobId = makeJob({ fileName: req.file.originalname, useAi });
  res.json({ jobId });

  // run async
  (async () => {
    const fileName = req.file.originalname;
    pushEvent(jobId, { type: 'queued', fileName, useAi, fileSize: req.file.size });

    try {
      const result = useAi
        ? await extractWithGroq(req.file.buffer, { onEvent: (e) => pushEvent(jobId, e) })
        : (() => {
            // strict mode: emit a single synthetic "batch" so the UI shows progress
            pushEvent(jobId, { type: 'parse', sheetName: 'sheet1', totalRows: 0 });
            const r = parseExcelBuffer(req.file.buffer);
            if (r.ok) {
              pushEvent(jobId, { type: 'plan', batches: 1, batchSize: r.rows.length, model: 'strict-parser' });
              pushEvent(jobId, { type: 'batch_start', batch: 1, totalBatches: 1, rows: r.rows.length });
              pushEvent(jobId, { type: 'batch_done', batch: 1, totalBatches: 1, extracted: r.rows.length, skipped: 0, tokensInBatch: 0, tokensRemaining: null, warnings: r.warnings || [] });
            }
            return r;
          })();

      if (!result.ok) {
        finishJob(jobId, { type: 'error', error: result.error });
        return;
      }

      const token = cachePreview(result.rows);
      finishJob(jobId, {
        type: 'complete',
        payload: {
          token,
          total_rows: result.rows.length,
          preview: result.rows.slice(0, 5),
          warnings: result.warnings || [],
          source: useAi ? 'ai' : 'strict',
          model: result.model || null,
          batches: result.batches || null,
          tokens_used: result.tokensUsed || null,
          file_name: fileName,
        },
      });
    } catch (e) {
      finishJob(jobId, { type: 'error', error: e?.message || String(e) });
    }
  })();
});

// SSE stream for job progress
router.get('/upload-excel/stream/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found or expired' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (event) => {
    if (event.type === '__end__') {
      res.write('event: end\ndata: {}\n\n');
      res.end();
      return;
    }
    res.write(`data: ${JSON.stringify(event)}\n\n`);
    if (event.type === 'complete' || event.type === 'error') {
      // keep open briefly to flush; final end signalled separately
    }
  };

  // Replay queued events
  for (const evt of job.events) send(evt);

  if (job.status === 'done' || job.status === 'error') {
    send({ type: '__end__' });
    return;
  }

  job.listeners.add(send);
  req.on('close', () => job.listeners.delete(send));

  // heartbeat to keep connection alive through proxies
  const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch {} }, 15_000);
  req.on('close', () => clearInterval(hb));
});

router.post('/upload-excel/confirm', express.json(), (req, res, next) => {
  try {
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ error: 'Missing token' });
    const cached = previewCache.get(token);
    if (!cached || cached.expiresAt < Date.now()) {
      previewCache.delete(token);
      return res.status(400).json({ error: 'Preview expired — re-upload the file' });
    }

    const insert = db.prepare(`
      INSERT INTO employees
        (name, designation, department, manager, total_exp_yrs, jft_exp_yrs,
         exp_tier, comm_score, comm_tier, primary_skills, current_project,
         photo_path, created_at, updated_at)
      VALUES
        (@name, @designation, @department, @manager, @total_exp_yrs, @jft_exp_yrs,
         @exp_tier, @comm_score, @comm_tier, @primary_skills, @current_project,
         NULL, @now, @now)
    `);

    let inserted = 0;
    const insertedIds = [];
    withTx(() => {
      for (const raw of cached.rows) {
        const withT = applyTiers(raw);
        const info = insert.run({
          name: withT.name,
          designation: withT.designation ?? null,
          department: withT.department ?? null,
          manager: withT.manager ?? null,
          total_exp_yrs: withT.total_exp_yrs ?? null,
          jft_exp_yrs: withT.jft_exp_yrs ?? null,
          exp_tier: withT.exp_tier ?? null,
          comm_score: withT.comm_score ?? null,
          comm_tier: withT.comm_tier ?? null,
          primary_skills: withT.primary_skills ?? null,
          current_project: withT.current_project ?? null,
          now: nowIso(),
        });
        insertedIds.push(info.lastInsertRowid);
        inserted++;
      }

      audit({
        actorUserId: req.user.id,
        action: 'bulk_upload',
        targetType: 'employee',
        targetId: null,
        details: { inserted_count: inserted, employee_ids: insertedIds },
      });
    });

    previewCache.delete(token);
    res.json({ ok: true, inserted });
  } catch (e) {
    next(e);
  }
});

export default router;

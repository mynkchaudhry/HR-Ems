import xlsx from 'xlsx';

export const REQUIRED_COLUMNS = [
  'name',
  'designation',
  'department',
  'manager',
  'total_exp_yrs',
  'jft_exp_yrs',
  'comm_score',
  'primary_skills',
  'current_project',
];

const NUMERIC_COLUMNS = new Set(['total_exp_yrs', 'jft_exp_yrs', 'comm_score']);

export function parseExcelBuffer(buffer) {
  const wb = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return { ok: false, error: 'Workbook has no sheets.' };
  }
  const sheet = wb.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: null, raw: true });

  if (rows.length === 0) {
    return { ok: false, error: 'Sheet is empty.' };
  }

  const presentCols = new Set(Object.keys(rows[0]));
  const missing = REQUIRED_COLUMNS.filter((c) => !presentCols.has(c));
  if (missing.length > 0) {
    return { ok: false, error: `Missing required columns: ${missing.join(', ')}` };
  }

  const warnings = [];
  const cleanRows = [];
  const seenNames = new Set();

  rows.forEach((raw, idx) => {
    const rowNum = idx + 2;
    const clean = {};

    for (const col of REQUIRED_COLUMNS) {
      let v = raw[col];
      if (typeof v === 'string') v = v.trim();
      if (NUMERIC_COLUMNS.has(col) && v !== null && v !== '') {
        const num = Number(v);
        if (!Number.isFinite(num)) {
          warnings.push(`Row ${rowNum}: "${col}" is not a number (got "${v}").`);
          v = null;
        } else {
          v = num;
        }
      }
      clean[col] = v === '' ? null : v;
    }

    if (!clean.name) {
      warnings.push(`Row ${rowNum}: missing name — will be skipped.`);
      return;
    }

    const nameKey = String(clean.name).toLowerCase();
    if (seenNames.has(nameKey)) {
      warnings.push(`Row ${rowNum}: duplicate name "${clean.name}" within file.`);
    }
    seenNames.add(nameKey);

    cleanRows.push(clean);
  });

  return { ok: true, rows: cleanRows, warnings, totalRows: rows.length };
}

import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { db, withTx, nowIso } from '../services/db.js';
import { applyTiers } from '../services/tier-calc.js';
import { audit } from '../utils/audit.js';
import { submissionLimiter } from '../middleware/rate-limit.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PHOTO_DIR = path.resolve(__dirname, '..', '..', 'uploads', 'photos');
fs.mkdirSync(PHOTO_DIR, { recursive: true });

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PHOTO_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Only JPEG, PNG, or WebP images are allowed'));
  },
});

function coreFields() {
  return db.prepare(
    "SELECT * FROM form_fields WHERE is_active = 1 AND is_core = 1 ORDER BY display_order"
  ).all();
}

function customFields() {
  return db.prepare(
    "SELECT * FROM form_fields WHERE is_active = 1 AND is_core = 0 ORDER BY display_order"
  ).all();
}

function coerceValue(field, raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  if (field.field_type === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  if (field.field_type === 'yesno') {
    const s = String(raw).toLowerCase();
    return s === 'yes' || s === 'true' || s === '1' ? 'yes' : 'no';
  }
  return String(raw);
}

const publicRouter = express.Router();

publicRouter.post('/', submissionLimiter, upload.single('photo'), (req, res, next) => {
  try {
    const core = coreFields();
    const custom = customFields();

    const coreValues = {};
    for (const f of core) {
      if (f.field_name === 'photo') continue;
      const raw = req.body[f.field_name];
      const v = coerceValue(f, raw);
      if (f.is_required && (v === null || v === '')) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: `Missing required field: ${f.field_label}` });
      }
      coreValues[f.maps_to_column] = v;
    }

    if (!req.file) {
      const photoField = core.find((f) => f.field_name === 'photo');
      if (photoField?.is_required) {
        return res.status(400).json({ error: 'Photo is required' });
      }
    }

    const customValues = [];
    for (const f of custom) {
      const raw = req.body[f.field_name];
      const v = coerceValue(f, raw);
      if (f.is_required && (v === null || v === '')) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: `Missing required field: ${f.field_label}` });
      }
      if (v !== null) customValues.push({ field_id: f.id, value: String(v) });
    }

    const photoPath = req.file ? `uploads/photos/${path.basename(req.file.path)}` : null;
    const withTiers = applyTiers(coreValues);

    let submissionId;
    withTx(() => {
      const info = db.prepare(`
        INSERT INTO pending_submissions
          (name, designation, department, manager, total_exp_yrs, jft_exp_yrs,
           exp_tier, comm_score, comm_tier, primary_skills, current_project,
           photo_path, status, submitted_at, created_at, updated_at)
        VALUES
          (@name, @designation, @department, @manager, @total_exp_yrs, @jft_exp_yrs,
           @exp_tier, @comm_score, @comm_tier, @primary_skills, @current_project,
           @photo_path, 'pending', @now, @now, @now)
      `).run({
        name: withTiers.name,
        designation: withTiers.designation ?? null,
        department: withTiers.department ?? null,
        manager: withTiers.manager ?? null,
        total_exp_yrs: withTiers.total_exp_yrs ?? null,
        jft_exp_yrs: withTiers.jft_exp_yrs ?? null,
        exp_tier: withTiers.exp_tier ?? null,
        comm_score: withTiers.comm_score ?? null,
        comm_tier: withTiers.comm_tier ?? null,
        primary_skills: withTiers.primary_skills ?? null,
        current_project: withTiers.current_project ?? null,
        photo_path: photoPath,
        now: nowIso(),
      });
      submissionId = info.lastInsertRowid;

      const insertCustom = db.prepare(`
        INSERT INTO employee_custom_data (employee_id, field_id, value, source_table)
        VALUES (?, ?, ?, 'pending_submissions')
      `);
      for (const c of customValues) insertCustom.run(submissionId, c.field_id, c.value);
    });

    res.status(201).json({ ok: true, submission_id: submissionId });
  } catch (e) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch {}
    }
    next(e);
  }
});

const adminRouter = express.Router();

adminRouter.get('/', (req, res) => {
  const status = req.query.status || 'pending';
  const rows = db.prepare(
    'SELECT * FROM pending_submissions WHERE status = ? ORDER BY submitted_at DESC'
  ).all(status);
  res.json({ submissions: rows, total: rows.length });
});

adminRouter.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM pending_submissions WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Submission not found' });
  const custom = db.prepare(`
    SELECT ff.id AS field_id, ff.field_name, ff.field_label, ff.field_type, ecd.value
    FROM employee_custom_data ecd
    JOIN form_fields ff ON ff.id = ecd.field_id
    WHERE ecd.source_table = 'pending_submissions' AND ecd.employee_id = ?
    ORDER BY ff.display_order
  `).all(id);
  res.json({ submission: row, custom_fields: custom });
});

adminRouter.post('/:id/approve', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const sub = db.prepare("SELECT * FROM pending_submissions WHERE id = ? AND status = 'pending'").get(id);
    if (!sub) return res.status(404).json({ error: 'Pending submission not found' });

    let newEmployeeId;
    withTx(() => {
      const info = db.prepare(`
        INSERT INTO employees
          (name, designation, department, manager, total_exp_yrs, jft_exp_yrs,
           exp_tier, comm_score, comm_tier, primary_skills, current_project,
           photo_path, created_at, updated_at)
        VALUES
          (@name, @designation, @department, @manager, @total_exp_yrs, @jft_exp_yrs,
           @exp_tier, @comm_score, @comm_tier, @primary_skills, @current_project,
           @photo_path, @now, @now)
      `).run({
        name: sub.name,
        designation: sub.designation,
        department: sub.department,
        manager: sub.manager,
        total_exp_yrs: sub.total_exp_yrs,
        jft_exp_yrs: sub.jft_exp_yrs,
        exp_tier: sub.exp_tier,
        comm_score: sub.comm_score,
        comm_tier: sub.comm_tier,
        primary_skills: sub.primary_skills,
        current_project: sub.current_project,
        photo_path: sub.photo_path,
        now: nowIso(),
      });
      newEmployeeId = info.lastInsertRowid;

      const customRows = db.prepare(
        "SELECT field_id, value FROM employee_custom_data WHERE source_table = 'pending_submissions' AND employee_id = ?"
      ).all(id);
      const insertCustom = db.prepare(`
        INSERT INTO employee_custom_data (employee_id, field_id, value, source_table)
        VALUES (?, ?, ?, 'employees')
      `);
      for (const c of customRows) insertCustom.run(newEmployeeId, c.field_id, c.value);

      db.prepare(`
        UPDATE pending_submissions
        SET status = 'approved', reviewed_by = ?, reviewed_at = ?, updated_at = ?
        WHERE id = ?
      `).run(req.user.id, nowIso(), nowIso(), id);

      audit({
        actorUserId: req.user.id,
        action: 'approve',
        targetType: 'submission',
        targetId: id,
        details: { new_employee_id: newEmployeeId, name: sub.name },
      });
    });

    res.json({ ok: true, employee_id: newEmployeeId });
  } catch (e) {
    next(e);
  }
});

const rejectSchema = z.object({
  reason: z.string().max(500).optional(),
});

adminRouter.post('/:id/reject', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { reason } = rejectSchema.parse(req.body || {});
    const sub = db.prepare("SELECT id, name FROM pending_submissions WHERE id = ? AND status = 'pending'").get(id);
    if (!sub) return res.status(404).json({ error: 'Pending submission not found' });

    db.prepare(`
      UPDATE pending_submissions
      SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, rejection_reason = ?, updated_at = ?
      WHERE id = ?
    `).run(req.user.id, nowIso(), reason || null, nowIso(), id);

    audit({
      actorUserId: req.user.id,
      action: 'reject',
      targetType: 'submission',
      targetId: id,
      details: { name: sub.name, reason: reason || null },
    });

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export { publicRouter, adminRouter };

import express from 'express';
import { z } from 'zod';
import { db, withTx, nowIso } from '../services/db.js';
import { applyTiers } from '../services/tier-calc.js';
import { audit } from '../utils/audit.js';

const router = express.Router();

function parseList(value) {
  if (value === undefined || value === null || value === '') return [];
  return Array.isArray(value) ? value : String(value).split(',').map((s) => s.trim()).filter(Boolean);
}

function loadCustomData(employeeId) {
  return db.prepare(`
    SELECT ff.id AS field_id, ff.field_name, ff.field_label, ff.field_type, ecd.value
    FROM employee_custom_data ecd
    JOIN form_fields ff ON ff.id = ecd.field_id
    WHERE ecd.source_table = 'employees' AND ecd.employee_id = ?
    ORDER BY ff.display_order
  `).all(employeeId);
}

router.get('/', (req, res) => {
  const departments = parseList(req.query.dept);
  const expTiers = parseList(req.query.tier);
  const commTiers = parseList(req.query.comm);
  const manager = req.query.manager?.trim();
  const skill = req.query.skill?.trim();
  const q = req.query.q?.trim();

  const where = [];
  const params = [];

  if (departments.length) {
    where.push(`department IN (${departments.map(() => '?').join(',')})`);
    params.push(...departments);
  }
  if (expTiers.length) {
    where.push(`exp_tier IN (${expTiers.map(() => '?').join(',')})`);
    params.push(...expTiers);
  }
  if (commTiers.length) {
    where.push(`comm_tier IN (${commTiers.map(() => '?').join(',')})`);
    params.push(...commTiers);
  }
  if (manager) {
    where.push(`manager = ?`);
    params.push(manager);
  }
  if (skill) {
    where.push(`primary_skills LIKE ?`);
    params.push(`%${skill}%`);
  }
  if (q) {
    where.push(`name LIKE ?`);
    params.push(`%${q}%`);
  }

  const sql = `SELECT * FROM employees ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY name ASC`;
  const rows = db.prepare(sql).all(...params);
  res.json({ employees: rows, total: rows.length });
});

router.get('/stats', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS c FROM employees').get().c;
  const byDept = db.prepare(`
    SELECT department, COUNT(*) AS count
    FROM employees WHERE department IS NOT NULL
    GROUP BY department ORDER BY count DESC
  `).all();
  const avgTotal = db.prepare('SELECT AVG(total_exp_yrs) AS v FROM employees').get().v;
  const avgComm = db.prepare('SELECT AVG(comm_score) AS v FROM employees').get().v;
  const leadSenior = db.prepare(
    "SELECT COUNT(*) AS c FROM employees WHERE exp_tier IN ('Lead','Senior')"
  ).get().c;

  res.json({
    total,
    by_department: byDept,
    avg_total_exp: avgTotal ? Number(avgTotal.toFixed(2)) : 0,
    avg_comm_score: avgComm ? Number(avgComm.toFixed(2)) : 0,
    lead_senior_count: leadSenior,
  });
});

router.get('/managers', (req, res) => {
  const rows = db.prepare(
    "SELECT DISTINCT manager FROM employees WHERE manager IS NOT NULL AND manager != '' ORDER BY manager"
  ).all();
  res.json({ managers: rows.map((r) => r.manager) });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Employee not found' });
  const custom = loadCustomData(id);
  res.json({ employee: row, custom_fields: custom });
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  designation: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  manager: z.string().nullable().optional(),
  total_exp_yrs: z.number().nullable().optional(),
  jft_exp_yrs: z.number().nullable().optional(),
  comm_score: z.number().min(0).max(10).nullable().optional(),
  primary_skills: z.string().nullable().optional(),
  current_project: z.string().nullable().optional(),
  custom_fields: z.record(z.any()).optional(),
});

router.put('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Employee not found' });

    const data = updateSchema.parse(req.body);
    const merged = applyTiers({ ...existing, ...data });

    withTx(() => {
      db.prepare(`
        UPDATE employees SET
          name = @name,
          designation = @designation,
          department = @department,
          manager = @manager,
          total_exp_yrs = @total_exp_yrs,
          jft_exp_yrs = @jft_exp_yrs,
          exp_tier = @exp_tier,
          comm_score = @comm_score,
          comm_tier = @comm_tier,
          primary_skills = @primary_skills,
          current_project = @current_project,
          updated_at = @updated_at
        WHERE id = @id
      `).run({
        id,
        name: merged.name,
        designation: merged.designation,
        department: merged.department,
        manager: merged.manager,
        total_exp_yrs: merged.total_exp_yrs,
        jft_exp_yrs: merged.jft_exp_yrs,
        exp_tier: merged.exp_tier,
        comm_score: merged.comm_score,
        comm_tier: merged.comm_tier,
        primary_skills: merged.primary_skills,
        current_project: merged.current_project,
        updated_at: nowIso(),
      });

      if (data.custom_fields) {
        const upsertCustom = db.prepare(`
          INSERT INTO employee_custom_data (employee_id, field_id, value, source_table)
          VALUES (?, ?, ?, 'employees')
        `);
        const deleteExisting = db.prepare(
          "DELETE FROM employee_custom_data WHERE source_table = 'employees' AND employee_id = ? AND field_id = ?"
        );
        const findField = db.prepare(
          'SELECT id FROM form_fields WHERE field_name = ? AND is_active = 1 AND is_core = 0'
        );
        for (const [fieldName, value] of Object.entries(data.custom_fields)) {
          const fld = findField.get(fieldName);
          if (!fld) continue;
          deleteExisting.run(id, fld.id);
          if (value !== null && value !== '') {
            upsertCustom.run(id, fld.id, String(value));
          }
        }
      }

      audit({
        actorUserId: req.user.id,
        action: 'edit',
        targetType: 'employee',
        targetId: id,
        details: { changed_fields: Object.keys(data) },
      });
    });

    const updated = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    res.json({ employee: updated, custom_fields: loadCustomData(id) });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id, name FROM employees WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Employee not found' });

    withTx(() => {
      db.prepare("DELETE FROM employee_custom_data WHERE source_table = 'employees' AND employee_id = ?").run(id);
      db.prepare('DELETE FROM employees WHERE id = ?').run(id);
      audit({
        actorUserId: req.user.id,
        action: 'delete',
        targetType: 'employee',
        targetId: id,
        details: { name: existing.name },
      });
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;

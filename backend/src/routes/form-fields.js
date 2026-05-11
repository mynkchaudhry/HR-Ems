import express from 'express';
import { z } from 'zod';
import { db } from '../services/db.js';
import { audit } from '../utils/audit.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const publicRouter = express.Router();

publicRouter.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, field_name, field_label, field_type, is_required, options_json,
           display_order, is_core, maps_to_column
    FROM form_fields
    WHERE is_active = 1
    ORDER BY display_order ASC
  `).all();
  const fields = rows.map((r) => ({
    ...r,
    is_required: !!r.is_required,
    is_core: !!r.is_core,
    options: r.options_json ? JSON.parse(r.options_json) : null,
  }));
  res.json({ fields });
});

const adminRouter = express.Router();

adminRouter.get('/', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM form_fields ORDER BY display_order ASC'
  ).all();
  res.json({
    fields: rows.map((r) => ({
      ...r,
      is_required: !!r.is_required,
      is_active: !!r.is_active,
      is_core: !!r.is_core,
      options: r.options_json ? JSON.parse(r.options_json) : null,
    })),
  });
});

const createSchema = z.object({
  field_name: z.string().min(1).max(64).regex(/^[a-z][a-z0-9_]*$/, 'use snake_case'),
  field_label: z.string().min(1).max(128),
  field_type: z.enum(['text', 'textarea', 'number', 'date', 'dropdown', 'file', 'yesno']),
  is_required: z.boolean().optional().default(false),
  options: z.array(z.string()).optional(),
  display_order: z.number().int().optional(),
});

adminRouter.post('/', (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    if (data.field_type === 'dropdown' && (!data.options || data.options.length === 0)) {
      return res.status(400).json({ error: 'Dropdown fields require options' });
    }
    const existing = db.prepare('SELECT id FROM form_fields WHERE field_name = ?').get(data.field_name);
    if (existing) return res.status(409).json({ error: 'Field name already exists' });

    const maxOrder = db.prepare('SELECT COALESCE(MAX(display_order), 0) AS m FROM form_fields').get().m;
    const order = data.display_order ?? maxOrder + 10;

    const info = db.prepare(`
      INSERT INTO form_fields
        (field_name, field_label, field_type, is_required, options_json, display_order, is_active, is_core, maps_to_column, created_by)
      VALUES (?, ?, ?, ?, ?, ?, 1, 0, NULL, ?)
    `).run(
      data.field_name,
      data.field_label,
      data.field_type,
      data.is_required ? 1 : 0,
      data.options ? JSON.stringify(data.options) : null,
      order,
      req.user.id,
    );

    audit({
      actorUserId: req.user.id,
      action: 'create_field',
      targetType: 'field',
      targetId: info.lastInsertRowid,
      details: { field_name: data.field_name, field_label: data.field_label, field_type: data.field_type },
    });
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    next(e);
  }
});

const updateSchema = z.object({
  field_label: z.string().min(1).max(128).optional(),
  is_required: z.boolean().optional(),
  options: z.array(z.string()).optional(),
  display_order: z.number().int().optional(),
});

adminRouter.put('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const field = db.prepare('SELECT * FROM form_fields WHERE id = ?').get(id);
    if (!field) return res.status(404).json({ error: 'Field not found' });

    const data = updateSchema.parse(req.body);

    const merged = {
      field_label: data.field_label ?? field.field_label,
      is_required: data.is_required !== undefined ? (data.is_required ? 1 : 0) : field.is_required,
      options_json: data.options !== undefined ? (data.options.length ? JSON.stringify(data.options) : null) : field.options_json,
      display_order: data.display_order ?? field.display_order,
    };

    db.prepare(`
      UPDATE form_fields
      SET field_label = ?, is_required = ?, options_json = ?, display_order = ?
      WHERE id = ?
    `).run(merged.field_label, merged.is_required, merged.options_json, merged.display_order, id);

    audit({
      actorUserId: req.user.id,
      action: 'update_field',
      targetType: 'field',
      targetId: id,
      details: { changed_fields: Object.keys(data) },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminRouter.delete('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const field = db.prepare('SELECT * FROM form_fields WHERE id = ?').get(id);
    if (!field) return res.status(404).json({ error: 'Field not found' });
    if (field.is_core) return res.status(403).json({ error: 'Cannot delete core field' });

    db.prepare('UPDATE form_fields SET is_active = 0 WHERE id = ?').run(id);
    audit({
      actorUserId: req.user.id,
      action: 'delete_field',
      targetType: 'field',
      targetId: id,
      details: { field_name: field.field_name },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export { publicRouter, adminRouter };

import express from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { db } from '../services/db.js';
import { audit } from '../utils/audit.js';

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, username, role, is_active, must_change_password, created_at, last_login
    FROM users
    ORDER BY created_at DESC
  `).all();
  res.json({
    users: rows.map((u) => ({
      ...u,
      is_active: !!u.is_active,
      must_change_password: !!u.must_change_password,
    })),
  });
});

const createSchema = z.object({
  username: z.string().min(3).max(64).regex(/^[a-z0-9_.-]+$/i, 'letters, numbers, _ . - only'),
  password: z.string().min(8).max(256),
  role: z.enum(['hr', 'super_admin']).default('hr'),
  must_change_password: z.boolean().optional().default(true),
});

router.post('/', (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(data.username);
    if (existing) return res.status(409).json({ error: 'Username already exists' });

    const hash = bcrypt.hashSync(data.password, 10);
    const info = db.prepare(`
      INSERT INTO users (username, password_hash, role, is_active, must_change_password)
      VALUES (?, ?, ?, 1, ?)
    `).run(data.username, hash, data.role, data.must_change_password ? 1 : 0);

    audit({
      actorUserId: req.user.id,
      action: 'create_user',
      targetType: 'user',
      targetId: info.lastInsertRowid,
      details: { username: data.username, role: data.role },
    });
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    next(e);
  }
});

const updateSchema = z.object({
  password: z.string().min(8).max(256).optional(),
  is_active: z.boolean().optional(),
  must_change_password: z.boolean().optional(),
  role: z.enum(['hr', 'super_admin']).optional(),
});

router.put('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!target) return res.status(404).json({ error: 'User not found' });
    const data = updateSchema.parse(req.body);

    if (target.role === 'super_admin' && (data.is_active === false || data.role === 'hr')) {
      const otherActive = db.prepare(
        "SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND is_active = 1 AND id != ?"
      ).get(id).c;
      if (otherActive === 0) {
        return res.status(400).json({ error: 'Cannot deactivate or demote the last active super admin' });
      }
    }

    const sets = [];
    const params = [];
    if (data.password) {
      sets.push('password_hash = ?');
      params.push(bcrypt.hashSync(data.password, 10));
      sets.push('must_change_password = ?');
      params.push(data.must_change_password === false ? 0 : 1);
    } else if (data.must_change_password !== undefined) {
      sets.push('must_change_password = ?');
      params.push(data.must_change_password ? 1 : 0);
    }
    if (data.is_active !== undefined) {
      sets.push('is_active = ?');
      params.push(data.is_active ? 1 : 0);
    }
    if (data.role) {
      sets.push('role = ?');
      params.push(data.role);
    }

    if (sets.length === 0) return res.json({ ok: true });

    params.push(id);
    db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...params);

    audit({
      actorUserId: req.user.id,
      action: 'update_user',
      targetType: 'user',
      targetId: id,
      details: { changed_fields: Object.keys(data) },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const target = db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(id);
    if (!target) return res.status(404).json({ error: 'User not found' });

    if (target.role === 'super_admin') {
      const otherSuper = db.prepare(
        "SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND is_active = 1 AND id != ?"
      ).get(id).c;
      if (otherSuper === 0) {
        return res.status(400).json({ error: 'Cannot delete the last active super admin' });
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    audit({
      actorUserId: req.user.id,
      action: 'delete_user',
      targetType: 'user',
      targetId: id,
      details: { username: target.username, role: target.role },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;

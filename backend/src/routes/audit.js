import express from 'express';
import { db } from '../services/db.js';

const router = express.Router();

router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  const isSuper = req.user.role === 'super_admin';
  const baseSql = `
    SELECT a.id, a.actor_user_id, u.username AS actor_username,
           a.action, a.target_type, a.target_id, a.details_json, a.timestamp
    FROM audit_log a
    LEFT JOIN users u ON u.id = a.actor_user_id
  `;

  const sql = isSuper
    ? `${baseSql} ORDER BY a.timestamp DESC LIMIT ? OFFSET ?`
    : `${baseSql} WHERE a.actor_user_id = ? ORDER BY a.timestamp DESC LIMIT ? OFFSET ?`;

  const rows = isSuper
    ? db.prepare(sql).all(limit, offset)
    : db.prepare(sql).all(req.user.id, limit, offset);

  res.json({
    entries: rows.map((r) => ({
      ...r,
      details: r.details_json ? JSON.parse(r.details_json) : null,
    })),
  });
});

export default router;

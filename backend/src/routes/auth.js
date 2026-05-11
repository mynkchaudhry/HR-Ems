import express from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { db, nowIso } from '../services/db.js';
import { signToken, setAuthCookie, clearAuthCookie, requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rate-limit.js';
import { audit } from '../utils/audit.js';

const router = express.Router();

const loginSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
});

router.post('/login', loginLimiter, (req, res, next) => {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const user = db.prepare(
      'SELECT id, username, password_hash, role, is_active, must_change_password FROM users WHERE username = ?'
    ).get(username);

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(nowIso(), user.id);

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);
    audit({ actorUserId: user.id, action: 'login', targetType: 'user', targetId: user.id });

    res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        must_change_password: !!user.must_change_password,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      must_change_password: !!req.user.must_change_password,
    },
  });
});

const changePwSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(256),
});

router.post('/change-password', requireAuth, (req, res, next) => {
  try {
    const { current_password, new_password } = changePwSchema.parse(req.body);
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!row || !bcrypt.compareSync(current_password, row.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    const newHash = bcrypt.hashSync(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
      .run(newHash, req.user.id);
    audit({ actorUserId: req.user.id, action: 'change_password', targetType: 'user', targetId: req.user.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;

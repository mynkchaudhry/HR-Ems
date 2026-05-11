import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pino from 'pino';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// In production (Render injects env vars directly) the .env file usually doesn't exist.
// Silence the warning by passing a missing path explicitly when not present.
dotenv.config({ quiet: true });

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not set. Copy .env.example to .env and set a value.');
  process.exit(1);
}

import { bootstrap } from './src/bootstrap.js';
import { requireAuth, requireRole } from './src/middleware/auth.js';
import { notFound, errorHandler } from './src/middleware/error.js';
import authRouter from './src/routes/auth.js';
import employeesRouter from './src/routes/employees.js';
import { publicRouter as submissionsPublic, adminRouter as submissionsAdmin } from './src/routes/submissions.js';
import uploadRouter from './src/routes/upload.js';
import { publicRouter as formFieldsPublic, adminRouter as formFieldsAdmin } from './src/routes/form-fields.js';
import usersRouter from './src/routes/users.js';
import auditRouter from './src/routes/audit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';

const logger = pino(
  isProd
    ? undefined
    : { transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } } }
);

// Seed super admin + core form fields if missing (idempotent).
bootstrap();

const app = express();

app.use((req, _res, next) => { req.log = logger; next(); });

// CORS: only needed when frontend lives on a different origin.
// In production (single-service deploy) the frontend is same-origin, so we skip CORS entirely unless explicitly configured.
if (process.env.CORS_ORIGIN) {
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
} else if (!isProd) {
  app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
}

app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', express.json(), authRouter);
app.use('/api/form-fields', formFieldsPublic);
app.use('/api/submissions', submissionsPublic);

app.use('/api/employees', express.json(), requireAuth, requireRole('hr', 'super_admin'), employeesRouter);
app.use('/api/admin/submissions', express.json(), requireAuth, requireRole('hr', 'super_admin'), submissionsAdmin);
app.use('/api/admin', requireAuth, requireRole('hr', 'super_admin'), uploadRouter);
app.use('/api/admin/form-fields', express.json(), requireAuth, requireRole('hr', 'super_admin'), formFieldsAdmin);
app.use('/api/admin/users', express.json(), requireAuth, requireRole('super_admin'), usersRouter);
app.use('/api/admin/audit-log', express.json(), requireAuth, requireRole('hr', 'super_admin'), auditRouter);

// Serve the built React app from frontend/dist in production.
const frontendDist = path.resolve(__dirname, '..', 'frontend', 'dist');
if (isProd && fs.existsSync(frontendDist)) {
  logger.info(`Serving frontend from ${frontendDist}`);
  app.use(express.static(frontendDist, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  logger.info(`JFT EMS backend listening on http://localhost:${PORT}`);
});

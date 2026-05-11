import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

const dbPath = path.resolve(backendRoot, process.env.DB_PATH || './db/jft.db');
const initSqlPath = path.resolve(backendRoot, 'db', 'init.sql');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const isFreshDb = !fs.existsSync(dbPath);

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

if (isFreshDb || process.env.FORCE_DB_INIT === '1') {
  const initSql = fs.readFileSync(initSqlPath, 'utf8');
  db.exec(initSql);
}

export function withTx(fn) {
  const tx = db.transaction(fn);
  return tx();
}

export function nowIso() {
  return new Date().toISOString();
}

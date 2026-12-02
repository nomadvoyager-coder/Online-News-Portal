import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let activeDb = null;

/**
 * Resolves a database path against repoRoot while preserving ':memory:'.
 */
export function resolveDbPath(dbPath = env.dbPath) {
  if (dbPath === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(dbPath) ? dbPath : path.resolve(env.repoRoot, dbPath);
}

/**
 * Opens a SQLite database connection, enables foreign keys, and applies schema.sql.
 */
export function initDb(dbPath = env.dbPath) {
  const resolvedPath = resolveDbPath(dbPath);
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  activeDb = db;
  return db;
}

/**
 * Returns the active database connection, initializing it if needed.
 */
export function getDb() {
  if (!activeDb || !activeDb.open) {
    return initDb(env.dbPath);
  }
  return activeDb;
}

/**
 * Closes the active database connection if open.
 */
export function closeDb() {
  if (activeDb && activeDb.open) {
    activeDb.close();
  }
  activeDb = null;
}

import fs from 'node:fs';
import { env } from '../config/env.js';
import { closeDb, initDb, resolveDbPath } from './connection.js';
import { seedIfEmpty } from './seed.js';

if (env.nodeEnv === 'production') {
  console.error('Refusing to run seed:reset when NODE_ENV=production.');
  process.exit(1);
}

const targetPath = resolveDbPath(env.dbPath);

closeDb();

if (targetPath !== ':memory:') {
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${targetPath}${suffix}`;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }
}

const db = initDb(targetPath);
seedIfEmpty(db, env);
closeDb();

console.log(`Database reset and seeded at ${targetPath}`);

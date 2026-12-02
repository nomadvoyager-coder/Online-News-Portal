const USER_PUBLIC_COLUMNS = 'user_id, username, full_name, role, auth_provider';

/**
 * Finds a user's public profile by user_id (never selects password_hash or email).
 */
export function findPublicById(db, userId) {
  return db
    .prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE user_id = ?`)
    .get(userId);
}

/**
 * Finds a user by username for authentication verification only.
 */
export function findAuthByUsername(db, username) {
  return db
    .prepare(
      `SELECT ${USER_PUBLIC_COLUMNS}, password_hash FROM users WHERE username = ?`
    )
    .get(username);
}

/**
 * Finds a user's public profile by Google subject identifier.
 */
export function findByGoogleSub(db, googleSub) {
  return db
    .prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE google_sub = ?`)
    .get(googleSub);
}

/**
 * Checks whether a username already exists.
 */
export function usernameExists(db, username) {
  const row = db
    .prepare('SELECT 1 AS found FROM users WHERE username = ?')
    .get(username);
  return Boolean(row);
}

/**
 * Creates a local reader user and returns the public user shape.
 */
export function createLocalReader(db, { username, fullName, passwordHash, createdAt }) {
  const result = db
    .prepare(
      `INSERT INTO users (username, full_name, password_hash, role, auth_provider, google_sub, email, created_at)
       VALUES (?, ?, ?, 'reader', 'local', NULL, NULL, ?)`
    )
    .run(username, fullName, passwordHash, createdAt);

  return findPublicById(db, result.lastInsertRowid);
}

/**
 * Creates a Google-authenticated reader user and returns the public user shape.
 */
export function createGoogleReader(db, { username, fullName, googleSub, email, createdAt }) {
  const result = db
    .prepare(
      `INSERT INTO users (username, full_name, password_hash, role, auth_provider, google_sub, email, created_at)
       VALUES (?, ?, NULL, 'reader', 'google', ?, ?, ?)`
    )
    .run(username, fullName, googleSub, email, createdAt);

  return findPublicById(db, result.lastInsertRowid);
}

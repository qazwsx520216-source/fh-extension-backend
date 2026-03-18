const bcrypt = require('bcrypt');
const pool = require('../db');

async function listUsers() {
  const result = await pool.query(
    `SELECT id, username, role, status, first_login_at, expire_at, created_at, updated_at
     FROM users
     ORDER BY created_at DESC`
  );
  return result.rows;
}

async function createUser({ username, password }) {
  const exists = await pool.query('SELECT id FROM users WHERE username = $1 LIMIT 1', [username]);
  if (exists.rows.length > 0) {
    const err = new Error('帳號已存在');
    err.status = 400;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (username, password_hash, role, status)
     VALUES ($1, $2, 'member', 'active')
     RETURNING id, username, role, status, first_login_at, expire_at, created_at, updated_at`,
    [username, passwordHash]
  );
  return result.rows[0];
}

async function extendTime({ username, hours, adminId }) {
  const found = await pool.query('SELECT * FROM users WHERE username = $1 LIMIT 1', [username]);
  if (found.rows.length === 0) {
    const err = new Error('會員不存在');
    err.status = 404;
    throw err;
  }

  const user = found.rows[0];
  const beforeExpireAt = user.expire_at;
  const baseTime = user.expire_at && new Date(user.expire_at).getTime() > Date.now()
    ? new Date(user.expire_at)
    : new Date();

  const afterDate = new Date(baseTime.getTime() + hours * 3600 * 1000);

  const updated = await pool.query(
    `UPDATE users
     SET expire_at = $2,
         status = 'active',
         first_login_at = COALESCE(first_login_at, NOW()),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, username, role, status, first_login_at, expire_at, created_at, updated_at`,
    [user.id, afterDate.toISOString()]
  );

  await pool.query(
    `INSERT INTO time_adjust_logs
      (user_id, admin_id, hours_added, before_expire_at, after_expire_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [user.id, adminId, hours, beforeExpireAt, afterDate.toISOString()]
  );

  return updated.rows[0];
}

module.exports = {
  listUsers,
  createUser,
  extendTime
};

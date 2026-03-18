const bcrypt = require('bcrypt');
const pool = require('../db');
const { signToken } = require('../utils/jwt');

const FIRST_LOGIN_HOURS = Number(process.env.FIRST_LOGIN_HOURS || 72);

async function writeLoginLog({
  userId = null,
  usernameSnapshot,
  ipAddress = null,
  userAgent = null,
  success,
  reason
}) {
  await pool.query(
    `INSERT INTO login_logs
      (user_id, username_snapshot, ip_address, user_agent, success, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, usernameSnapshot, ipAddress, userAgent, success, reason]
  );
}

async function login({ username, password, ipAddress, userAgent }) {
  const result = await pool.query(
    'SELECT * FROM users WHERE username = $1 LIMIT 1',
    [username]
  );

  if (result.rows.length === 0) {
    await writeLoginLog({
      usernameSnapshot: username,
      ipAddress,
      userAgent,
      success: false,
      reason: 'NO_USER'
    });
    const err = new Error('帳號或密碼錯誤');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  const user = result.rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);

  if (!ok) {
    await writeLoginLog({
      userId: user.id,
      usernameSnapshot: username,
      ipAddress,
      userAgent,
      success: false,
      reason: 'BAD_PASSWORD'
    });
    const err = new Error('帳號或密碼錯誤');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  let currentUser = user;

  if (!currentUser.first_login_at) {
    const updated = await pool.query(
      `UPDATE users
       SET first_login_at = NOW(),
           expire_at = NOW() + ($2 || ' hours')::interval,
           status = 'active',
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [currentUser.id, String(FIRST_LOGIN_HOURS)]
    );
    currentUser = updated.rows[0];
  }

  if (currentUser.expire_at && new Date(currentUser.expire_at).getTime() <= Date.now()) {
    const updated = await pool.query(
      `UPDATE users
       SET status = 'locked',
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [currentUser.id]
    );
    currentUser = updated.rows[0];
  }

  if (currentUser.status === 'locked' || currentUser.status === 'disabled') {
    await writeLoginLog({
      userId: currentUser.id,
      usernameSnapshot: username,
      ipAddress,
      userAgent,
      success: false,
      reason: 'ACCOUNT_LOCKED'
    });
    const err = new Error('帳號已鎖定');
    err.status = 403;
    err.code = 'ACCOUNT_LOCKED';
    throw err;
  }

  await writeLoginLog({
    userId: currentUser.id,
    usernameSnapshot: username,
    ipAddress,
    userAgent,
    success: true,
    reason: 'LOGIN_OK'
  });

  const token = signToken(currentUser);
  const remainingSeconds = currentUser.expire_at
    ? Math.max(0, Math.floor((new Date(currentUser.expire_at).getTime() - Date.now()) / 1000))
    : null;

  return {
    token,
    user: {
      id: currentUser.id,
      username: currentUser.username,
      role: currentUser.role,
      status: currentUser.status,
      first_login_at: currentUser.first_login_at,
      expire_at: currentUser.expire_at
    },
    remaining_seconds: remainingSeconds
  };
}

async function getCurrentUser(userId) {
  const result = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
  if (result.rows.length === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  let user = result.rows[0];

  if (user.expire_at && new Date(user.expire_at).getTime() <= Date.now() && user.status !== 'locked') {
    const updated = await pool.query(
      `UPDATE users SET status = 'locked', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [user.id]
    );
    user = updated.rows[0];
  }

  return {
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      status: user.status,
      first_login_at: user.first_login_at,
      expire_at: user.expire_at
    },
    remaining_seconds: user.expire_at
      ? Math.max(0, Math.floor((new Date(user.expire_at).getTime() - Date.now()) / 1000))
      : null
  };
}

module.exports = { login, getCurrentUser };

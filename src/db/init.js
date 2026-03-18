const bcrypt = require('bcrypt');
const pool = require('./index');

async function initDatabase() {
  const username = process.env.ADMIN_DEFAULT_USER || 'admin';
  const password = process.env.ADMIN_DEFAULT_PASS || 'ChangeMe123!';

  const existing = await pool.query(
    'SELECT id FROM users WHERE username = $1 LIMIT 1',
    [username]
  );

  if (existing.rows.length > 0) return;

  const passwordHash = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users
      (username, password_hash, role, status, first_login_at, expire_at)
     VALUES
      ($1, $2, 'admin', 'active', NOW(), NOW() + INTERVAL '10 years')`,
    [username, passwordHash]
  );

  console.log('Default admin created:', username);
}

module.exports = { initDatabase };

require('dotenv').config();
const app = require('./app');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function initDB() {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS "pgcrypto";

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'member',
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      first_login_at TIMESTAMP NULL,
      expire_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS login_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
      username_snapshot VARCHAR(50) NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      success BOOLEAN NOT NULL,
      reason VARCHAR(50),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS time_adjust_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      admin_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      hours_added INTEGER NOT NULL,
      before_expire_at TIMESTAMP NULL,
      after_expire_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
    CREATE INDEX IF NOT EXISTS idx_login_logs_user_id ON login_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_time_adjust_logs_user_id ON time_adjust_logs(user_id);
  `);

  console.log('✅ DB initialized');
}

async function ensureDefaultAdmin() {
  const username = process.env.ADMIN_DEFAULT_USER || 'admin';
  const password = process.env.ADMIN_DEFAULT_PASS || 'admin123';

  const existing = await pool.query(
    'SELECT id FROM users WHERE username = $1 LIMIT 1',
    [username]
  );

  if (existing.rows.length > 0) {
    console.log('✅ Default admin already exists');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users
      (username, password_hash, role, status, first_login_at, expire_at)
     VALUES
      ($1, $2, 'admin', 'active', NOW(), NOW() + INTERVAL '10 years')`,
    [username, passwordHash]
  );

  console.log('✅ Default admin created');
}

(async () => {
  try {
    await initDB();
    await ensureDefaultAdmin();

    app.listen(PORT, () => {
      console.log(`FH-Extension v5.1 backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
})();

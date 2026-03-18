const pool = require('../db');
const { verifyToken } = require('../utils/jwt');

async function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }

    const token = auth.slice(7);
    const payload = verifyToken(token);

    const result = await pool.query(
      'SELECT * FROM users WHERE id = $1 LIMIT 1',
      [payload.uid]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }

    req.user = result.rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'FORBIDDEN' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };

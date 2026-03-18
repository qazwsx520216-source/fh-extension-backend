const { asyncHandler } = require('../utils/asyncHandler');
const authService = require('../services/authService');

exports.login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const data = await authService.login({
    username,
    password,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || ''
  });
  res.json(data);
});

exports.me = asyncHandler(async (req, res) => {
  const data = await authService.getCurrentUser(req.user.id);
  res.json(data);
});

exports.logout = asyncHandler(async (req, res) => {
  res.json({ ok: true });
});

const { asyncHandler } = require('../utils/asyncHandler');
const adminService = require('../services/adminService');

exports.listUsers = asyncHandler(async (req, res) => {
  const users = await adminService.listUsers();
  res.json({ users });
});

exports.createUser = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const user = await adminService.createUser({ username, password });
  res.status(201).json({ user });
});

exports.extendTime = asyncHandler(async (req, res) => {
  const { username, hours } = req.body;
  const user = await adminService.extendTime({
    username,
    hours: Number(hours),
    adminId: req.user.id
  });
  res.json({ user });
});

exports.lockUser = asyncHandler(async (req, res) => {
  res.json({ message: 'pending' });
});

exports.unlockUser = asyncHandler(async (req, res) => {
  res.json({ message: 'pending' });
});

exports.loginLogs = asyncHandler(async (req, res) => {
  res.json({ message: 'pending' });
});

exports.timeAdjustLogs = asyncHandler(async (req, res) => {
  res.json({ message: 'pending' });
});

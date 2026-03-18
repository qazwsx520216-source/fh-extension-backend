const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAuth, requireAdmin);

router.get('/users', adminController.listUsers);
router.post('/users', adminController.createUser);
router.post('/extend-time', adminController.extendTime);
router.post('/lock-user', adminController.lockUser);
router.post('/unlock-user', adminController.unlockUser);
router.get('/login-logs', adminController.loginLogs);
router.get('/time-adjust-logs', adminController.timeAdjustLogs);

module.exports = router;

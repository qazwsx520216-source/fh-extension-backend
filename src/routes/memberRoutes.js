const express = require('express');
const router = express.Router();
const memberController = require('../controllers/memberController');
const { requireAuth } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/halls', memberController.getHalls);
router.get('/games', memberController.getGames);
router.get('/rooms', memberController.getRooms);

module.exports = router;

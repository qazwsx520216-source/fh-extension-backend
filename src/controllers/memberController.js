const { asyncHandler } = require('../utils/asyncHandler');
const roomService = require('../services/roomService');

exports.getHalls = asyncHandler(async (req, res) => {
  res.json({ halls: roomService.getHalls() });
});

exports.getGames = asyncHandler(async (req, res) => {
  const hall = req.query.hall;
  res.json({ games: roomService.getGames(hall) });
});

exports.getRooms = asyncHandler(async (req, res) => {
  const game = req.query.game;
  const page = Number(req.query.page || 1);
  res.json(roomService.getRooms(game, page));
});

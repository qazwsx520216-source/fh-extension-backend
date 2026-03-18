const HALL = {
  id: 'ATG',
  name: 'ATG電子',
  hotRatio: 0.25,
  games: [
    { id:'ATG_SET', name:'戰神賽特', total:3000, pages:6, perPage:500 },
    { id:'ATG_SET2', name:'戰神賽特2覺醒之力', total:3000, pages:6, perPage:500 },
    { id:'ATG_3K', name:'赤三國', total:1000, pages:6, perPage:200 },
    { id:'ATG_MONK', name:'孫行者', total:500, pages:5, perPage:100 },
    { id:'ATG_WUXIA', name:'武俠', total:500, pages:5, perPage:100 }
  ]
};

const BATCH_MS = 30 * 60 * 1000;

function getBatchId(ts = Date.now()) {
  return Math.floor(ts / BATCH_MS);
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getHalls() {
  return [{ id: HALL.id, name: HALL.name }];
}

function getGames(hallId) {
  if (hallId !== HALL.id) return [];
  return HALL.games;
}

function getRooms(gameId, page) {
  const game = HALL.games.find(g => g.id === gameId);
  if (!game) {
    const err = new Error('Invalid game');
    err.status = 400;
    throw err;
  }
  if (page < 1 || page > game.pages) {
    const err = new Error('Invalid page');
    err.status = 400;
    throw err;
  }

  const batchId = getBatchId();
  const pageIndex = page - 1;
  const rnd = mulberry32(hashString(`${game.id}|${pageIndex}|${batchId}`));
  const hotCount = Math.round(game.perPage * HALL.hotRatio);

  const idx = Array.from({ length: game.perPage }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }

  const hotSet = new Set(idx.slice(0, hotCount));
  const startNo = pageIndex * game.perPage + 1;
  const endNo = Math.min(startNo + game.perPage - 1, game.total);

  const rooms = [];
  for (let i = 0; i < game.perPage; i++) {
    const roomNo = startNo + i;
    if (roomNo > game.total) break;
    const rate = hotSet.has(i)
      ? 76 + Math.floor(rnd() * 21)
      : 10 + Math.floor(rnd() * 66);

    rooms.push({
      room_no: roomNo,
      rate,
      hot: rate > 75
    });
  }

  return {
    hall: { id: HALL.id, name: HALL.name },
    game,
    page,
    batch_id: batchId,
    refresh_in_seconds: Math.max(0, Math.floor((((batchId + 1) * BATCH_MS) - Date.now()) / 1000)),
    start_no: startNo,
    end_no: endNo,
    rooms
  };
}

module.exports = {
  getHalls,
  getGames,
  getRooms
};

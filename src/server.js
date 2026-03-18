require('dotenv').config();
const app = require('./app');
const { initDatabase } = require('./db/init');

const PORT = process.env.PORT || 3000;

(async () => {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`FH-Extension v5.1 Phase1 running on port ${PORT}`);
  });
})();

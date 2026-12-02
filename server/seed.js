const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seedData');

async function runSeed() {
  try {
    await connectDB();
    const result = await seedDatabase({ force: true });
    console.log('[Seed]', result.message);
  } catch (err) {
    console.error('[Seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

runSeed();

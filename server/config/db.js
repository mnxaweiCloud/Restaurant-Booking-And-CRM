const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

let listenersBound = false;
let connectPromise = null;

/**
 * Connect to MongoDB Atlas using process.env.MONGO_URI.
 * Reuses active/in-flight connections across serverless invocations.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectPromise) {
    return connectPromise;
  }

  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGO_URI is missing. Define MONGO_URI in /server/.env.');
  }

  if (!listenersBound) {
    mongoose.connection.on('error', (err) => {
      console.error(`[DB] MongoDB runtime connection error: ${err.message}`);
    });
    mongoose.connection.on('disconnected', () => {
      connectPromise = null;
      console.warn('[DB] MongoDB connection disconnected.');
    });
    listenersBound = true;
  }

  connectPromise = mongoose
    .connect(mongoUri, {
      dbName: process.env.MONGO_DB_NAME || 'tablepulse_crm',
      serverSelectionTimeoutMS: 10000,
    })
    .then((conn) => {
      const isAtlas = mongoUri.startsWith('mongodb+srv://') || conn.connection.host.includes('mongodb.net');
      const targetLabel = isAtlas ? 'MongoDB Atlas' : 'MongoDB';
      console.log(
        `[DB] Connected to ${targetLabel} (host: ${conn.connection.host}, db: ${conn.connection.name})`
      );
      return conn;
    })
    .catch((err) => {
      connectPromise = null;
      console.error(`[DB] Failed to connect to MongoDB Atlas: ${err.message}`);
      throw err;
    });

  return connectPromise;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };

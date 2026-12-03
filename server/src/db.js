import mongoose from 'mongoose';
import { config } from './config.js';

const RETRY_MS = 3000;

export async function connectDb(url = config.mongoUrl) {
  mongoose.set('strictQuery', true);
  // Fail fast instead of buffering queries for 10s when the database is down.
  mongoose.set('bufferCommands', false);
  await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

// Keeps trying until MongoDB is up (it may still be starting when the API starts).
export async function connectDbWithRetry(url = config.mongoUrl) {
  for (let attempt = 1; ; attempt++) {
    try {
      await connectDb(url);
      return;
    } catch (err) {
      if (attempt === 1 || attempt % 10 === 0) {
        console.error(`MongoDB not reachable at ${url} (${err.message}). Retrying every ${RETRY_MS / 1000}s...`);
      }
      await new Promise((r) => setTimeout(r, RETRY_MS));
    }
  }
}

export const isDbConnected = () => mongoose.connection.readyState === 1;

export async function disconnectDb() {
  await mongoose.disconnect();
}

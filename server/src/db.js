import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDb(url = config.mongoUrl) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(url);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

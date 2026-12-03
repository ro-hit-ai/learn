import { connectDb, disconnectDb } from '../db.js';
import { seedContent } from './seedContent.js';

try {
  await connectDb();
  await seedContent();
} catch (err) {
  console.error(`\nSeed failed:\n${err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}

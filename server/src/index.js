import { createApp } from './app.js';
import { connectDb } from './db.js';
import { config } from './config.js';

try {
  await connectDb();
} catch (err) {
  console.error('Could not connect to MongoDB. Is it running? Check MONGO_URL in server/.env');
  console.error(err.message);
  process.exit(1);
}

createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

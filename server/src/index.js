import { createApp } from './app.js';
import { connectDbWithRetry } from './db.js';
import { config } from './config.js';
import { Module } from './models/index.js';
import { seedContent } from './seed/seedContent.js';

// Start listening right away, so the app can show "database is down" instead of "server is down".
createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

await connectDbWithRetry();

// First run on an empty database: import /content automatically.
if ((await Module.estimatedDocumentCount()) === 0) {
  console.log('Database is empty, importing /content...');
  try {
    await seedContent();
  } catch (err) {
    console.error(`Seeding failed:\n${err.message}`);
  }
}

// Checks the development database that `npm run dev` needs.
//
// By default the app uses the MongoDB already running on port 27017 (on Windows, the "MongoDB" service),
// and this script starts nothing. Set MONGO_URL to another local port, for example 27018, to have it run
// a separate MongoDB with its own data folder (.mongo-data), independent of that service.
//
// - If MONGO_URL (server/.env) is not a local address, or uses port 27017, this does nothing and stays alive.
// - If something already answers on MONGO_URL's port, it's assumed to be ours from a previous run.
// - Otherwise it finds your installed mongod and starts it, and restarts it if it ever exits.
//
// Override the binary with MONGOD_PATH=/path/to/mongod if it isn't found automatically.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_URL = 'mongodb://127.0.0.1:27017/mern-sprint';
const log = (msg) => console.log(`[db] ${msg}`);

function readMongoUrl() {
  if (process.env.MONGO_URL) return process.env.MONGO_URL;
  const envFile = path.join(root, 'server', '.env');
  if (fs.existsSync(envFile)) {
    const line = fs.readFileSync(envFile, 'utf8').split(/\r?\n/).find((l) => l.startsWith('MONGO_URL='));
    if (line) return line.slice('MONGO_URL='.length).trim();
  }
  return DEFAULT_URL;
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    socket.setTimeout(1000);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(false));
  });
}

async function waitForPort(port, ms) {
  for (let waited = 0; waited < ms; waited += 500) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  if (process.platform === 'win32') {
    const base = 'C:\\Program Files\\MongoDB\\Server';
    if (fs.existsSync(base)) {
      const versions = fs.readdirSync(base).sort((a, b) => parseFloat(b) - parseFloat(a));
      for (const v of versions) {
        const exe = path.join(base, v, 'bin', 'mongod.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
    return 'mongod.exe'; // hope it's on PATH
  }
  return 'mongod';
}

const keepAlive = () => setInterval(() => {}, 1 << 30); // stay running so `concurrently` is happy

const url = new URL(readMongoUrl());
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(url.hostname) && url.protocol === 'mongodb:';
const port = Number(url.port) || 27017;

if (!isLocal) {
  log(`MONGO_URL points to ${url.hostname}, not starting a local database.`);
  keepAlive();
} else if (port === 27017) {
  log('Using the MongoDB on port 27017 (shared with other projects). This script does not start it.');
  keepAlive();
} else if (await isPortOpen(port)) {
  log(`MongoDB is already running on port ${port} (from a previous run), using it.`);
  keepAlive();
} else {
  const dbPath = path.join(root, '.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  const bin = findMongod();
  let child = null;
  let stopping = false;
  let restarts = 0;

  const start = () => {
    log(`Starting MongoDB on port ${port} (data in .mongo-data/)`);
    child = spawn(bin, [
      '--dbpath', dbPath,
      '--port', String(port),
      '--bind_ip', '127.0.0.1',
      // Full-time diagnostic capture is what crashes the Windows service on this machine; we don't need it.
      '--setParameter', 'diagnosticDataCollectionEnabled=false',
      '--quiet',
    ], { stdio: ['ignore', 'ignore', 'inherit'] });

    child.on('error', (err) => {
      log(`Could not start mongod (${err.message}).`);
      log('Install MongoDB Community Server, set MONGOD_PATH, or put an Atlas URL in server/.env as MONGO_URL.');
    });
    child.on('exit', (code) => {
      if (stopping) return;
      restarts += 1;
      if (restarts > 5) {
        log(`mongod keeps exiting (code ${code}). Giving up; check that nothing else uses .mongo-data or port ${port}.`);
        return;
      }
      log(`mongod exited (code ${code}). Restarting in 2s (attempt ${restarts}/5)...`);
      setTimeout(start, 2000);
    });
  };

  start();
  if (await waitForPort(port, 15000)) {
    log('MongoDB is ready.');
    restarts = 0;
  }
  keepAlive();

  const stop = () => { stopping = true; child?.kill(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('exit', () => { stopping = true; child?.kill(); });
}

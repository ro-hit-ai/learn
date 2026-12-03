// Usage (from the project folder, while MongoDB is running):  npm run reset-password
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { connectDb, disconnectDb } from '../db.js';
import { resetPassword } from '../services/password.js';

let hidden = false;
// While `hidden` is true, nothing you type is echoed to the screen.
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const rl = readline.createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const lines = rl[Symbol.asyncIterator]();

async function ask(question, { secret = false } = {}) {
  process.stdout.write(question);
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  if (done) throw new Error('Cancelled, nothing was changed.');
  return value;
}

try {
  const email = await ask('Email of the account: ');
  const password = await ask('New password (8+ characters, hidden): ', { secret: true });
  const again = await ask('Type it again: ', { secret: true });
  if (password !== again) throw new Error('The two passwords do not match, nothing was changed.');
  await connectDb();
  const user = await resetPassword(email, password);
  console.log(`Password updated for ${user.email}. You can log in now.`);
} catch (err) {
  console.error(`\n${err.message}`);
  if (/ECONNREFUSED|Server selection/i.test(err.message)) console.error('Is MongoDB running? Start the app with: npm run dev');
  process.exitCode = 1;
} finally {
  rl.close();
  await disconnectDb();
}

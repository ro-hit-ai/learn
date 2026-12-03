import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/index.js';
import { AppError } from '../errors.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../middleware/auth.js';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

function startSession(res, user) {
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Log in instead?', {
      fields: { email: 'This email is already registered' },
    });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  startSession(res, user);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  // Same message for "no user" and "wrong password", so attackers can't probe emails.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'BAD_CREDENTIALS', 'Email or password is incorrect');
  }
  startSession(res, user);
  res.json({ user });
}

export function logout(req, res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ ok: true });
}

export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
  res.json({ user });
}

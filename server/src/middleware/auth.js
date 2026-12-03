import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../errors.js';

export const COOKIE_NAME = 'token';

export function cookieOptions() {
  return {
    httpOnly: true,
    // In production the client (Vercel) and API (Render) are on different sites,
    // so the cookie must be SameSite=None and Secure.
    sameSite: config.isProd ? 'none' : 'lax',
    secure: config.isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: '7d' });
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = payload.sub;
    next();
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Your session has expired, please log in again');
  }
}

import { isDbConnected } from '../db.js';
import { AppError } from '../errors.js';

// Answer straight away with a clear error when MongoDB is down,
// instead of letting the request hang and fail with a vague 500.
export function requireDb(req, res, next) {
  if (!isDbConnected()) {
    throw new AppError(
      503,
      'DB_UNAVAILABLE',
      'The database is not connected. Start MongoDB (npm run dev does it for you) or check MONGO_URL in server/.env.',
    );
  }
  next();
}

import { ZodError } from 'zod';
import { AppError } from '../errors.js';

const send = (res, status, code, message, details) =>
  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });

export function notFoundHandler(req, res) {
  send(res, 404, 'NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`);
}

// Every error ends up here, so the API always answers with the same shape.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
    // details.fields lets a form show each message next to its input: { email: 'Enter a valid email' }
    const fields = {};
    for (const i of err.issues) fields[i.path.join('.') || 'body'] ??= i.message;
    return send(res, 400, 'VALIDATION_ERROR', message, { fields });
  }
  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.details);
  if (/^Mongo(NotConnected|ServerSelection|Network)Error$/.test(err.name)) {
    return send(res, 503, 'DB_UNAVAILABLE', 'The database is not reachable right now. Is MongoDB running?');
  }
  if (err.name === 'CastError') return send(res, 400, 'INVALID_ID', `Invalid ${err.path}`);
  if (err.type === 'entity.parse.failed') return send(res, 400, 'BAD_JSON', 'Request body is not valid JSON');
  if (err.code === 11000) return send(res, 409, 'DUPLICATE', 'That record already exists');

  console.error(err);
  return send(res, 500, 'INTERNAL', 'Something went wrong');
}

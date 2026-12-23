import { verifyToken } from '../services/authService.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    const err = new Error('Missing or malformed Authorization header');
    err.status = 401;
    return next(err);
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    const err = new Error('Missing token');
    err.status = 401;
    return next(err);
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub };
    next();
  } catch (err) {
    next(err);
  }
}

import { AppError } from '../utils/AppError.js';

// For router.param('id', checkId): a malformed id is a normal 404, not a crash.
export function checkId(_req, _res, next, id) {
  next(/^[0-9a-f]{24}$/.test(id) ? undefined : new AppError(404, 'Not found'));
}

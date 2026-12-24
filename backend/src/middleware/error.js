import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'Not found'));
}

// Express recognises an error handler by its four arguments.
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { message: err.message, fields: err.fields } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request is too large' } });
  }

  if (err.status === 404) return res.status(404).json({ error: { message: 'Not found' } });

  console.error(err); // full details stay in the server log
  return res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
}

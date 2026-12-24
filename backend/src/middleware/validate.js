import { AppError } from '../utils/AppError.js';

// Checks req.body against a Zod schema and replaces it with the clean result.
// Unknown fields are dropped, so nobody can send { role: "admin" }.
export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      // An error inside a list (teaches.0) is reported on the whole field (teaches).
      const key = String(issue.path[0] ?? 'form');
      fields[key] ??= issue.message; // keep the first message for each field
    }
    throw new AppError(400, 'Please check the highlighted fields', fields);
  }
  req.body = result.data;
  next();
};

// The checks that need no server, with the same words as backend/src/validators/auth.js.
// The server checks everything again.
const bytes = (text) => new TextEncoder().encode(text).length;

// field: { name, label, type, autoComplete }. Returns what is wrong, or ''.
export function checkField({ label, type, autoComplete }, value) {
  const text = type === 'password' ? value : value.trim();
  if (!text) return `Enter your ${label.toLowerCase()}`;
  if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) return 'Enter a valid email';
  // An old password is only right or wrong, and the server knows that.
  if (type === 'password' && autoComplete === 'new-password') {
    if (text.length < 8) return 'Password needs at least 8 characters';
    if (bytes(text) > 72) return 'Password is too long';
  }
  return '';
}

// { name: message } for every field with a problem.
export const checkFields = (fields, form) =>
  Object.fromEntries(fields.map((field) => [field.name, checkField(field, form[field.name] ?? '')]).filter(([, message]) => message));

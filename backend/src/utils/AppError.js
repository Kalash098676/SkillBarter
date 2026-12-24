// An error that is safe to show to the user. Anything else becomes a generic 500.
export class AppError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

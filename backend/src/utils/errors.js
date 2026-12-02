/**
 * Application error carrying an HTTP status, machine-readable code,
 * user-facing message, and optional per-field validation errors.
 */
export class AppError extends Error {
  constructor(status, code, message, fields = undefined, reason = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    if (fields !== undefined) {
      this.fields = fields;
    }
    if (reason !== undefined) {
      this.reason = reason;
    }
  }
}

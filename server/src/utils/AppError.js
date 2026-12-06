class AppError extends Error {
  /**
   * Operational HTTP error carrying a status code and optional form field name.
   */
  constructor(message, statusCode = 400, field = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.field = field;
  }
}

module.exports = AppError;


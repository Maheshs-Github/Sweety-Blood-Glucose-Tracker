const AppError = require('../utils/AppError');

/**
 * Validates input against a Zod schema and throws the first issue as an AppError.
 */
function validate(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const field = firstIssue.path.length > 0 ? String(firstIssue.path[0]) : null;
    throw new AppError(firstIssue.message, 400, field);
  }
  return result.data;
}

module.exports = validate;


const AppError = require('../utils/AppError');

function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { error: { message: err.message } };
    if (err.field) {
      body.error.field = err.field;
    }
    return res.status(err.statusCode).json(body);
  }

  // Handle malformed JSON request bodies from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: { message: 'Invalid JSON request body.' },
    });
  }

  // Fallback for Prisma unique constraint violations
  if (err && err.code === 'P2002') {
    return res.status(409).json({
      error: { message: 'A record with this value already exists.' },
    });
  }

  console.error(err);
  return res.status(500).json({
    error: { message: 'Internal server error.' },
  });
}

module.exports = errorHandler;


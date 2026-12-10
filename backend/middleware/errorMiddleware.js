// Handles requests to routes that do not exist (404)
function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

// Central error handler: catches all errors and returns clean JSON
function errorHandler(err, req, res, _next) {
  // Catch invalid JSON syntax sent by a client
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON format in request body.',
    });
  }

  const statusCode = err.statusCode || 500;

  console.error(`[ERROR ${statusCode}] ${err.message}`);

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
}

module.exports = { notFound, errorHandler };
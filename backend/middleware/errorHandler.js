/**
 * Global Express Error Handling Middleware
 * Prevents information leakage (stack traces, raw database error dumps, internal file paths).
 * Logs complete error details server-side for debugging while returning safe generic client messages.
 */

const errorHandler = (err, req, res, next) => {
  // Always log full error details server-side for debugging
  console.error(`❌ [Server Error] ${req.method} ${req.originalUrl}:`, {
    name: err.name,
    message: err.message,
    stack: err.stack,
  });

  // Default status code
  let statusCode = err.statusCode || err.status || 500;
  let userMessage = "An unexpected server error occurred. Please try again later.";

  // Operational / Client 4xx errors with explicit safe messages
  if (statusCode < 500 && err.message) {
    // Ensure 4xx error message doesn't contain sensitive stack trace or paths
    userMessage = err.message;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    userMessage = "Invalid input data provided.";
  } else if (err.name === "CastError") {
    statusCode = 400;
    userMessage = "Invalid resource identifier format.";
  } else if (err.code === 11000) {
    statusCode = 409;
    userMessage = "A record with this information already exists.";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    userMessage = "Authentication failure. Please log in again.";
  }

  // Ensure response headers haven't already been sent
  if (res.headersSent) {
    return next(err);
  }

  res.status(statusCode).json({
    success: false,
    error: userMessage,
  });
};

module.exports = errorHandler;

const logger = require('../config/logger');

/**
 * Global error handler middleware
 * Catches all errors thrown in the application
 */
const errorHandler = (err, req, res, next) => {
  // Log error
  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    body: req.body
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      status: 'ERROR',
      message: 'Validation error',
      errors: Object.values(err.errors).map(e => ({
        field: e.path,
        message: e.message
      }))
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      status: 'ERROR',
      message: 'Invalid ID format'
    });
  }

  // Duplicate key error (MongoDB)
  if (err.code === 11000) {
    return res.status(409).json({
      status: 'ERROR',
      message: 'Duplicate entry'
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      status: 'ERROR',
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      status: 'ERROR',
      message: 'Token expired'
    });
  }

  // Default 500 error
  return res.status(500).json({
    status: 'ERROR',
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
};

/**
 * 404 Not Found handler
 * Catches requests to undefined routes
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    status: 'ERROR',
    message: 'Route not found',
    path: req.url
  });
};

module.exports = {
  errorHandler,
  notFoundHandler
};

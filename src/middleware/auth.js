const logger = require('../config/logger');

/**
 * JWT Authentication Middleware
 * Validates JWT token from Authorization header
 * 
 * NOTE: In production, use a proper JWT library (jsonwebtoken)
 * and validate against the actual secret from Auth Service
 */
const authenticate = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        status: 'ERROR',
        message: 'No authorization token provided'
      });
    }

    // Check Bearer format
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Invalid authorization format. Use: Bearer <token>'
      });
    }

    const token = parts[1];

    // TODO: In production, validate JWT token here
    // const jwt = require('jsonwebtoken');
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // req.user = decoded;

    // For development, just check token exists
    if (!token || token.length < 10) {
      return res.status(401).json({
        status: 'ERROR',
        message: 'Invalid token'
      });
    }

    // Mock user data for development
    req.user = {
      userId: '3b87d93f-80aa-4ba7-a7f7-7e4e9314cb6e', // Mock UUID
      email: 'user@biostock.com'
    };

    next();

  } catch (error) {
    logger.error('Authentication error:', error);
    
    return res.status(401).json({
      status: 'ERROR',
      message: 'Authentication failed'
    });
  }
};

/**
 * Optional authentication - doesn't fail if no token
 * Useful for endpoints that have different behavior for authenticated users
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      req.user = null;
      return next();
    }

    const parts = authHeader.split(' ');
    
    if (parts.length === 2 && parts[0] === 'Bearer') {
      const token = parts[1];
      // TODO: Validate token
      req.user = {
        userId: 'mock-user-id',
        email: 'user@biostock.com'
      };
    }

    next();

  } catch (error) {
    logger.warn('Optional auth failed, continuing without user:', error.message);
    req.user = null;
    next();
  }
};

module.exports = {
  authenticate,
  optionalAuth
};

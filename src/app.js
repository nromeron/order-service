const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const logger = require('./config/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim())
    }
  }));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: 'order-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API info endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'BioStock Order Service',
    version: '1.0.0',
    description: 'Microservicio de gestión de órdenes',
    endpoints: {
      'POST /order': 'Create new order',
      'GET /order/:id': 'Get order by ID',
      'GET /order/user/:userId': 'Get orders by user ID',
      'PUT /order/:id/cancel': 'Cancel order',
      'GET /health': 'Health check'
    }
  });
});

// API routes
app.use('/', orderRoutes);

// 404 handler (must be before error handler)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;

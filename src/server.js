require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/database');
const { connectProducer, connectConsumer, disconnectKafka } = require('./config/kafka');
const kafkaConsumer = require('./services/kafkaConsumer');
const logger = require('./config/logger');

const PORT = process.env.PORT || 3001;

// Track initialization state
let isReady = false;

/**
 * Initialize all services
 */
async function initialize() {
  try {
    logger.info('Starting Order Service...');

    // 1. Connect to MongoDB
    logger.info('Connecting to MongoDB...');
    await connectDB();
    
    // 2. Connect Kafka Producer
    logger.info('Connecting Kafka Producer...');
    await connectProducer();
    
    // 3. Connect Kafka Consumer
    logger.info('Connecting Kafka Consumer...');
    await connectConsumer();
    
    // 4. Start consuming payment events
    logger.info('Starting Kafka Consumer...');
    await kafkaConsumer.start();
    
    isReady = true;
    logger.info('✅ All services initialized successfully');

  } catch (error) {
    logger.error('Failed to initialize services:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
async function shutdown(signal) {
  logger.info(`${signal} received, shutting down gracefully...`);
  
  // Stop accepting new requests
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      // Stop Kafka consumer
      await kafkaConsumer.stop();
      
      // Disconnect Kafka
      await disconnectKafka();
      
      // MongoDB will disconnect via its own shutdown handler
      logger.info('All services shut down successfully');
      process.exit(0);
      
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
}

// Initialize services
initialize();

// Start HTTP server
const server = app.listen(PORT, () => {
  logger.info(`🚀 Order Service listening on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`MongoDB URI: ${process.env.MONGODB_URI}`);
  logger.info(`Kafka Brokers: ${process.env.KAFKA_BROKERS}`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

module.exports = server;

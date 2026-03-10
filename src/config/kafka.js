const { Kafka, logLevel } = require('kafkajs');
const logger = require('./logger');

// Parse Kafka brokers from environment
const brokers = process.env.KAFKA_BROKERS 
  ? process.env.KAFKA_BROKERS.split(',')
  : ['localhost:9092'];

// Create Kafka instance
const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'order-service',
  brokers: brokers,
  logLevel: logLevel.ERROR,
  retry: {
    initialRetryTime: 300,
    retries: 8
  }
});

// Create producer
const producer = kafka.producer({
  allowAutoTopicCreation: false,
  transactionTimeout: 30000
});

// Create consumer
const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || 'order-service-group',
  sessionTimeout: 30000,
  heartbeatInterval: 3000
});

// Producer connection
const connectProducer = async () => {
  try {
    await producer.connect();
    logger.info('Kafka Producer connected successfully');
  } catch (error) {
    logger.error('Error connecting Kafka Producer:', error);
    throw error;
  }
};

// Consumer connection
const connectConsumer = async () => {
  try {
    await consumer.connect();
    logger.info('Kafka Consumer connected successfully');
  } catch (error) {
    logger.error('Error connecting Kafka Consumer:', error);
    throw error;
  }
};

// Graceful shutdown
const disconnectKafka = async () => {
  try {
    await producer.disconnect();
    await consumer.disconnect();
    logger.info('Kafka connections closed');
  } catch (error) {
    logger.error('Error disconnecting Kafka:', error);
  }
};

module.exports = {
  kafka,
  producer,
  consumer,
  connectProducer,
  connectConsumer,
  disconnectKafka
};

const { consumer } = require('../config/kafka');
const logger = require('../config/logger');
const Order = require('../models/Order');
const kafkaProducer = require('./kafkaProducer');

class KafkaConsumerService {
  async start() {
    try {
      // Subscribe to payment.events topic
      await consumer.subscribe({
        topic: process.env.KAFKA_PAYMENT_TOPIC || 'payment.events',
        fromBeginning: false
      });

      logger.info('Subscribed to payment.events topic');

      // Start consuming messages
      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            const event = JSON.parse(message.value.toString());
            
            logger.info('Received event from Kafka', {
              topic,
              partition,
              offset: message.offset,
              eventType: event.eventType,
              eventId: event.eventId
            });

            // Handle different event types
            switch (event.eventType) {
              case 'PaymentProcessed':
                await this.handlePaymentProcessed(event);
                break;
              
              case 'PaymentFailed':
                await this.handlePaymentFailed(event);
                break;
              
              default:
                logger.warn('Unknown event type received', { eventType: event.eventType });
            }

          } catch (error) {
            logger.error('Error processing Kafka message:', {
              error: error.message,
              topic,
              partition,
              offset: message.offset
            });
            
            // Don't throw - let Kafka continue processing other messages
            // In production, send to DLQ (Dead Letter Queue)
          }
        }
      });

    } catch (error) {
      logger.error('Error starting Kafka consumer:', error);
      throw error;
    }
  }

  /**
   * Handle PaymentProcessed event
   * Updates order status and payment info
   */
  async handlePaymentProcessed(event) {
    const { orderId, paymentId, paymentStatus, amount, transactionId } = event.payload;
    
    try {
      // Find order by ID
      const order = await Order.findById(orderId);
      
      if (!order) {
        logger.warn('Order not found for PaymentProcessed event', { orderId });
        return;
      }

      // Update payment info
      order.paymentInfo = {
        paymentId: paymentId,
        isPaid: true,
        paymentStatus: 'COMPLETED'
      };

      // Update order status
      order.status = 'CONFIRMED';

      // Save changes
      await order.save();

      logger.info('Order updated after payment processed', {
        orderId,
        paymentId,
        transactionId,
        newStatus: order.status
      });

      // Publish OrderUpdated event
      await kafkaProducer.publishOrderUpdated(order, event.correlationId);

    } catch (error) {
      logger.error('Error handling PaymentProcessed event:', {
        error: error.message,
        orderId,
        paymentId
      });
      throw error;
    }
  }

  /**
   * Handle PaymentFailed event
   * Marks order as payment failed
   */
  async handlePaymentFailed(event) {
    const { orderId, paymentId, failureCode, failureReason } = event.payload;
    
    try {
      const order = await Order.findById(orderId);
      
      if (!order) {
        logger.warn('Order not found for PaymentFailed event', { orderId });
        return;
      }

      // Update payment info
      order.paymentInfo = {
        paymentId: paymentId,
        isPaid: false,
        paymentStatus: 'FAILED'
      };

      // Update order status
      order.status = 'PAYMENT_FAILED';

      await order.save();

      logger.warn('Order marked as payment failed', {
        orderId,
        paymentId,
        failureCode,
        failureReason
      });

      // Publish OrderUpdated event
      await kafkaProducer.publishOrderUpdated(order, event.correlationId);

    } catch (error) {
      logger.error('Error handling PaymentFailed event:', {
        error: error.message,
        orderId,
        paymentId
      });
      throw error;
    }
  }

  /**
   * Stop the consumer gracefully
   */
  async stop() {
    try {
      await consumer.stop();
      logger.info('Kafka consumer stopped');
    } catch (error) {
      logger.error('Error stopping Kafka consumer:', error);
    }
  }
}

module.exports = new KafkaConsumerService();

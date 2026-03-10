const { v4: uuidv4 } = require('uuid');
const { producer } = require('../config/kafka');
const logger = require('../config/logger');

class KafkaProducerService {
  /**
   * Publish OrderCreated event to order.events topic
   * @param {Object} order - Order document from MongoDB
   * @param {string} correlationId - Correlation ID for tracking
   */
  async publishOrderCreated(order, correlationId = null) {
    try {
      const eventId = uuidv4();
      const now = new Date().toISOString();
      
      // Build event payload according to specification
      const event = {
        eventId: eventId,
        eventType: 'OrderCreated',
        eventVersion: '1.0',
        occurredAt: now,
        source: 'order-service',
        correlationId: correlationId || uuidv4(),
        partitionKey: order._id.toString(),
        payload: {
          orderId: order._id.toString(),
          userId: order.userId,
          status: order.status,
          totalAmount: order.totalAmount,
          currency: 'USD',
          orderItems: order.orderItems.map(item => ({
            productId: item.productId,
            productTitle: item.productTitle,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal
          })),
          orderDate: order.orderDate.toISOString(),
          createdAt: order.createdAt.toISOString()
        },
        metadata: {
          schema: 'com.biostock.order.OrderCreated.v1',
          contentType: 'application/json'
        }
      };

      // Publish to Kafka
      const result = await producer.send({
        topic: process.env.KAFKA_ORDER_TOPIC || 'order.events',
        messages: [
          {
            key: order._id.toString(), // Partition by order ID
            value: JSON.stringify(event),
            headers: {
              'event-type': 'OrderCreated',
              'event-version': '1.0',
              'correlation-id': event.correlationId
            }
          }
        ]
      });

      logger.info('OrderCreated event published successfully', {
        eventId,
        orderId: order._id.toString(),
        topic: process.env.KAFKA_ORDER_TOPIC,
        partition: result[0].partition,
        offset: result[0].offset
      });

      return {
        success: true,
        eventId,
        correlationId: event.correlationId
      };

    } catch (error) {
      logger.error('Error publishing OrderCreated event:', {
        error: error.message,
        orderId: order._id.toString()
      });
      throw error;
    }
  }

  /**
   * Publish OrderUpdated event (when payment status changes)
   * @param {Object} order - Updated order document
   * @param {string} correlationId - Correlation ID from PaymentProcessed event
   */
  async publishOrderUpdated(order, correlationId) {
    try {
      const eventId = uuidv4();
      const now = new Date().toISOString();

      const event = {
        eventId: eventId,
        eventType: 'OrderUpdated',
        eventVersion: '1.0',
        occurredAt: now,
        source: 'order-service',
        correlationId: correlationId,
        partitionKey: order._id.toString(),
        payload: {
          orderId: order._id.toString(),
          userId: order.userId,
          status: order.status,
          paymentInfo: order.paymentInfo,
          updatedAt: now
        },
        metadata: {
          schema: 'com.biostock.order.OrderUpdated.v1',
          contentType: 'application/json'
        }
      };

      await producer.send({
        topic: process.env.KAFKA_ORDER_TOPIC || 'order.events',
        messages: [
          {
            key: order._id.toString(),
            value: JSON.stringify(event),
            headers: {
              'event-type': 'OrderUpdated',
              'event-version': '1.0',
              'correlation-id': correlationId
            }
          }
        ]
      });

      logger.info('OrderUpdated event published successfully', {
        eventId,
        orderId: order._id.toString()
      });

      return { success: true, eventId };

    } catch (error) {
      logger.error('Error publishing OrderUpdated event:', error);
      throw error;
    }
  }
}

module.exports = new KafkaProducerService();

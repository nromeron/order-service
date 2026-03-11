const { PublishCommand } = require('@aws-sdk/client-sns');
const { v4: uuidv4 } = require('uuid');
const snsClient = require('../config/sns');
const logger = require('../config/logger');

class SNSPublisherService {
    /**
     * Publish OrderCreated event to SNS topic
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

            // Publish to SNS
            const command = new PublishCommand({
                TopicArn: process.env.SNS_ORDER_TOPIC_ARN,
                Message: JSON.stringify(event),
                MessageAttributes: {
                    eventType: {
                        DataType: 'String',
                        StringValue: 'OrderCreated'
                    },
                    eventVersion: {
                        DataType: 'String',
                        StringValue: '1.0'
                    },
                    correlationId: {
                        DataType: 'String',
                        StringValue: event.correlationId
                    },
                    orderId: {
                        DataType: 'String',
                        StringValue: order._id.toString()
                    }
                }
            });

            const result = await snsClient.send(command);

            logger.info('OrderCreated event published to SNS successfully', {
                eventId,
                orderId: order._id.toString(),
                messageId: result.MessageId,
                topicArn: process.env.SNS_ORDER_TOPIC_ARN
            });

            return {
                success: true,
                eventId,
                correlationId: event.correlationId,
                messageId: result.MessageId
            };

        } catch (error) {
            logger.error('Error publishing OrderCreated event to SNS:', {
                error: error.message,
                orderId: order._id.toString(),
                stack: error.stack
            });

            // Don't throw - let order creation succeed even if event fails
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = new SNSPublisherService();

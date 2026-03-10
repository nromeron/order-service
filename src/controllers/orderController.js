const Order = require('../models/Order');
const kafkaProducer = require('../services/kafkaProducer');
const logger = require('../config/logger');
const { createOrderSchema, getOrdersQuerySchema, mongoIdSchema } = require('../utils/validators');

class OrderController {
  /**
   * POST /order - Create new order
   */
  async createOrder(req, res) {
    try {
      // Validate request body
      const { error, value } = createOrderSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Validation failed',
          errors: error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message
          }))
        });
      }

      // Create order in database
      const order = new Order(value);
      await order.save();

      logger.info('Order created successfully', {
        orderId: order._id.toString(),
        userId: order.userId,
        totalAmount: order.totalAmount
      });

      // Publish OrderCreated event to Kafka
      try {
        await kafkaProducer.publishOrderCreated(order);
      } catch (kafkaError) {
        // Log error but don't fail the request
        // Order is already saved in DB
        logger.error('Failed to publish OrderCreated event', {
          orderId: order._id.toString(),
          error: kafkaError.message
        });
      }

      // Return success response
      return res.status(201).json({
        status: 'SUCCESS',
        message: 'Order created',
        data: order.toJSON()
      });

    } catch (error) {
      logger.error('Error creating order:', {
        error: error.message,
        stack: error.stack
      });

      return res.status(500).json({
        status: 'ERROR',
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /order/:id - Get order by ID
   */
  async getOrderById(req, res) {
    try {
      // Validate order ID
      const { error } = mongoIdSchema.validate(req.params.id);
      
      if (error) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Invalid order ID format'
        });
      }

      // Find order
      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Order not found'
        });
      }

      // Return order
      return res.status(200).json({
        status: 'SUCCESS',
        message: 'Order retrieved',
        data: order.toJSON()
      });

    } catch (error) {
      logger.error('Error retrieving order:', {
        orderId: req.params.id,
        error: error.message
      });

      return res.status(500).json({
        status: 'ERROR',
        message: 'Internal server error'
      });
    }
  }

  /**
   * GET /order/user/:userId - Get orders by user ID
   */
  async getOrdersByUserId(req, res) {
    try {
      const { userId } = req.params;

      // Validate query params
      const { error, value } = getOrdersQuerySchema.validate(req.query);
      
      if (error) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Invalid query parameters',
          errors: error.details.map(d => d.message)
        });
      }

      const { status, limit, page } = value;
      const skip = (page - 1) * limit;

      // Find orders
      const orders = await Order.findByUserId(userId, {
        status,
        limit,
        skip
      });

      // Count total for pagination
      const query = { userId };
      if (status) query.status = status;
      const total = await Order.countDocuments(query);

      return res.status(200).json({
        status: 'SUCCESS',
        message: 'Orders retrieved',
        data: orders.map(order => order.toJSON()),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      logger.error('Error retrieving user orders:', {
        userId: req.params.userId,
        error: error.message
      });

      return res.status(500).json({
        status: 'ERROR',
        message: 'Internal server error'
      });
    }
  }

  /**
   * PUT /order/:id/cancel - Cancel order
   */
  async cancelOrder(req, res) {
    try {
      const { id } = req.params;

      // Validate order ID
      const { error } = mongoIdSchema.validate(id);
      if (error) {
        return res.status(400).json({
          status: 'ERROR',
          message: 'Invalid order ID format'
        });
      }

      // Find order
      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({
          status: 'ERROR',
          message: 'Order not found'
        });
      }

      // Check if order can be cancelled
      if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.status)) {
        return res.status(400).json({
          status: 'ERROR',
          message: `Cannot cancel order with status: ${order.status}`
        });
      }

      // Update status
      order.status = 'CANCELLED';
      await order.save();

      logger.info('Order cancelled', {
        orderId: id,
        userId: order.userId
      });

      return res.status(200).json({
        status: 'SUCCESS',
        message: 'Order cancelled',
        data: order.toJSON()
      });

    } catch (error) {
      logger.error('Error cancelling order:', {
        orderId: req.params.id,
        error: error.message
      });

      return res.status(500).json({
        status: 'ERROR',
        message: 'Internal server error'
      });
    }
  }
}

module.exports = new OrderController();

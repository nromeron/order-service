const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

/**
 * @route   POST /order
 * @desc    Create new order
 * @access  Private (requires JWT)
 */
router.post('/order', orderController.createOrder);

/**
 * @route   GET /order/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get('/order/:id', orderController.getOrderById);

/**
 * @route   GET /order/user/:userId
 * @desc    Get all orders for a specific user
 * @access  Private
 */
router.get('/order/user/:userId', orderController.getOrdersByUserId);

/**
 * @route   PUT /order/:id/cancel
 * @desc    Cancel an order
 * @access  Private
 */
router.put('/order/:id/cancel', orderController.cancelOrder);

module.exports = router;

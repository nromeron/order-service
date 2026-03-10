const Joi = require('joi');

// UUID v4 pattern
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// OrderItem schema
const orderItemSchema = Joi.object({
  productId: Joi.string()
    .pattern(uuidPattern)
    .required()
    .messages({
      'string.pattern.base': 'productId must be a valid UUID',
      'any.required': 'productId is required'
    }),
  
  productTitle: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.min': 'productTitle cannot be empty',
      'string.max': 'productTitle cannot exceed 200 characters',
      'any.required': 'productTitle is required'
    }),
  
  quantity: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      'number.min': 'quantity must be at least 1',
      'any.required': 'quantity is required'
    }),
  
  unitPrice: Joi.number()
    .positive()
    .precision(2)
    .required()
    .messages({
      'number.positive': 'unitPrice must be positive',
      'any.required': 'unitPrice is required'
    }),
  
  subtotal: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'subtotal must be positive'
    })
});

// PaymentInfo schema
const paymentInfoSchema = Joi.object({
  paymentId: Joi.string()
    .pattern(uuidPattern)
    .optional()
    .messages({
      'string.pattern.base': 'paymentId must be a valid UUID'
    }),
  
  isPaid: Joi.boolean()
    .optional()
    .default(false),
  
  paymentStatus: Joi.string()
    .valid('NOT_STARTED', 'PENDING', 'COMPLETED', 'FAILED')
    .optional()
    .default('NOT_STARTED')
});

// Create Order schema
const createOrderSchema = Joi.object({
  userId: Joi.string()
    .pattern(uuidPattern)
    .required()
    .messages({
      'string.pattern.base': 'userId must be a valid UUID',
      'any.required': 'userId is required'
    }),
  
  status: Joi.string()
    .valid('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED')
    .optional()
    .default('PENDING'),
  
  orderDate: Joi.date()
    .iso()
    .optional()
    .default(() => new Date())
    .messages({
      'date.format': 'orderDate must be in ISO 8601 format'
    }),
  
  orderFee: Joi.number()
    .min(0)
    .precision(2)
    .required()
    .messages({
      'number.min': 'orderFee cannot be negative',
      'any.required': 'orderFee is required'
    }),
  
  totalAmount: Joi.number()
    .positive()
    .precision(2)
    .optional()
    .messages({
      'number.positive': 'totalAmount must be positive'
    }),
  
  orderItems: Joi.array()
    .items(orderItemSchema)
    .min(1)
    .required()
    .messages({
      'array.min': 'Order must have at least one item',
      'any.required': 'orderItems is required'
    }),
  
  paymentInfo: paymentInfoSchema.optional()
});

// Query params validation for GET /order
const getOrdersQuerySchema = Joi.object({
  status: Joi.string()
    .valid('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED')
    .optional(),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(20),
  
  page: Joi.number()
    .integer()
    .min(1)
    .optional()
    .default(1)
});

// MongoDB ObjectId validation
const mongoIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .required()
  .messages({
    'string.pattern.base': 'Invalid order ID format'
  });

module.exports = {
  createOrderSchema,
  getOrdersQuerySchema,
  mongoIdSchema
};

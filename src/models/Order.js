const mongoose = require('mongoose');

// OrderItem subdocument schema
const orderItemSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: true,
    match: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i // UUID format
  },
  productTitle: {
    type: String,
    required: true,
    trim: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false });

// PaymentInfo subdocument schema
const paymentInfoSchema = new mongoose.Schema({
  paymentId: {
    type: String,
    match: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  },
  isPaid: {
    type: Boolean,
    default: false
  },
  paymentStatus: {
    type: String,
    enum: ['NOT_STARTED', 'PENDING', 'COMPLETED', 'FAILED'],
    default: 'NOT_STARTED'
  }
}, { _id: false });

// Main Order schema
const orderSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
    match: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  },
  status: {
    type: String,
    required: true,
    enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED'],
    default: 'PENDING',
    index: true
  },
  orderDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  orderFee: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  orderItems: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator: function(items) {
        return items && items.length > 0;
      },
      message: 'Order must have at least one item'
    }
  },
  paymentInfo: {
    type: paymentInfoSchema,
    default: () => ({
      isPaid: false,
      paymentStatus: 'NOT_STARTED'
    })
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt automatically
  collection: 'orders'
});

// Indexes for performance
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

// Virtual for order ID as string (MongoDB ObjectId)
orderSchema.virtual('orderId').get(function() {
  return this._id.toString();
});

// Ensure virtuals are included when converting to JSON
orderSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

// Instance method to calculate total
orderSchema.methods.calculateTotal = function() {
  const itemsTotal = this.orderItems.reduce((sum, item) => sum + item.subtotal, 0);
  this.totalAmount = itemsTotal + this.orderFee;
  return this.totalAmount;
};

// Static method to find orders by user
orderSchema.statics.findByUserId = function(userId, options = {}) {
  const { status, limit = 20, skip = 0 } = options;
  const query = { userId };
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

// Pre-save hook to validate and calculate total
orderSchema.pre('save', function(next) {
  // Auto-calculate subtotals if not provided
  this.orderItems.forEach(item => {
    if (!item.subtotal || item.subtotal === 0) {
      item.subtotal = item.quantity * item.unitPrice;
    }
  });
  
  // Calculate total amount
  this.calculateTotal();
  
  next();
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;

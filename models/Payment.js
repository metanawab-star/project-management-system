const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  amount: {
    type: Number,
    required: [true, 'Please provide payment amount'],
    min: [0, 'Amount cannot be negative']
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'check', 'bank-transfer', 'other'],
    required: true
  },
  paymentDate: {
    type: Date,
    required: true
  },
  receivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  payerName: {
    type: String,
    required: [true, 'Please provide payer name'],
    trim: true
  },
  payerContact: {
    type: String,
    trim: true
  },
  referenceNumber: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  receiptUrl: String,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verificationDate: Date,
  isVerified: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for better performance
paymentSchema.index({ project: 1, paymentDate: -1 });
paymentSchema.index({ receivedBy: 1, isVerified: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
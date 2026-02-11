const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const paymentValidation = [
  body('projectId').notEmpty().withMessage('Project is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Valid amount is required'),
  body('paymentMethod').notEmpty().withMessage('Payment method is required'),
  body('payerName').notEmpty().withMessage('Payer name is required'),
  body('paymentDate').isISO8601().withMessage('Valid payment date is required')
];

// Payment routes
router.route('/')
  .get(protect, paymentController.getPayments)
  .post(protect, authorize('admin', 'manager'), paymentValidation, validateRequest, paymentController.createPayment);

router.route('/:id/verify')
  .put(protect, authorize('admin'), paymentController.verifyPayment);

module.exports = router;
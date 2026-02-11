const Payment = require('../models/Payment');
const Project = require('../models/Project');

// @desc    Get all payments
// @route   GET /api/payments
// @access  Private
exports.getPayments = async (req, res) => {
  try {
    const { projectId, isVerified, startDate, endDate } = req.query;
    
    const query = {};
    
    // Filter by project
    if (projectId) {
      query.project = projectId;
    }
    
    // Filter by verification status
    if (isVerified !== undefined) {
      query.isVerified = isVerified === 'true';
    }
    
    // Filter by date range
    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }
    
    // For non-admin users, show only payments they received
    if (req.user.role !== 'admin') {
      query.receivedBy = req.user.id;
    }
    
    const payments = await Payment.find(query)
      .populate('project', 'title budget spentAmount')
      .populate('receivedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ paymentDate: -1 });
    
    // Calculate statistics
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const verifiedAmount = payments
      .filter(p => p.isVerified)
      .reduce((sum, payment) => sum + payment.amount, 0);
    
    res.json({
      success: true,
      count: payments.length,
      statistics: {
        totalAmount,
        verifiedAmount,
        pendingAmount: totalAmount - verifiedAmount
      },
      data: payments
    });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Create payment
// @route   POST /api/payments
// @access  Private
exports.createPayment = async (req, res) => {
  try {
    const { projectId, amount, paymentMethod, paymentDate, payerName } = req.body;
    
    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project || !project.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }
    
    // Check authorization - only admin or project creator can add payments
    if (req.user.role !== 'admin' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to add payments for this project'
      });
    }
    
    const paymentData = {
      ...req.body,
      project: projectId,
      receivedBy: req.user.id,
      paymentDate: paymentDate || new Date()
    };
    
    const payment = await Payment.create(paymentData);
    
    // Update project's spent amount
    project.spentAmount = (project.spentAmount || 0) + amount;
    await project.save();
    
    const populatedPayment = await Payment.findById(payment._id)
      .populate('project', 'title')
      .populate('receivedBy', 'name email');
    
    res.status(201).json({
      success: true,
      data: populatedPayment
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error creating payment'
    });
  }
};

// @desc    Verify payment
// @route   PUT /api/payments/:id/verify
// @access  Private (Admin only)
exports.verifyPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        error: 'Payment not found'
      });
    }
    
    // Only admin can verify payments
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Only admin can verify payments'
      });
    }
    
    payment.isVerified = true;
    payment.verifiedBy = req.user.id;
    payment.verificationDate = new Date();
    
    await payment.save();
    
    const populatedPayment = await Payment.findById(payment._id)
      .populate('verifiedBy', 'name email');
    
    res.json({
      success: true,
      data: populatedPayment
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error verifying payment'
    });
  }
};
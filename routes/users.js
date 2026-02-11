const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const userValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('role').optional().isIn(['admin', 'manager', 'member']).withMessage('Invalid role'),
  body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const passwordValidation = [
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
];

// User routes (Admin only for listing and creating)
router.route('/')
  .get(protect, authorize('admin'), userController.getUsers)
  .post(protect, authorize('admin'), userValidation, validateRequest, userController.createUser);

// User statistics
router.route('/:id/stats')
  .get(protect, userController.getUserStats);

// Individual user routes
router.route('/:id')
  .get(protect, userController.getUser)
  .put(protect, userValidation, validateRequest, userController.updateUser)
  .delete(protect, authorize('admin'), userController.deleteUser);

// Password change route
router.route('/:id/password')
  .put(protect, passwordValidation, validateRequest, userController.changePassword);

module.exports = router;
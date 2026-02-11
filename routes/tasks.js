const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const commentValidation = [
  body('content').notEmpty().withMessage('Comment content is required')
];

// Task routes
router.route('/:id')
  .put(protect, taskController.updateTask);

router.route('/:id/comments')
  .post(protect, commentValidation, validateRequest, taskController.addComment);

module.exports = router;
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

// Validation rules
const projectValidation = [
  body('title').notEmpty().withMessage('Project title is required'),
  body('description').notEmpty().withMessage('Project description is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('deadline').isISO8601().withMessage('Valid deadline is required')
];

const taskValidation = [
  body('title').notEmpty().withMessage('Task title is required'),
  body('assignedTo').notEmpty().withMessage('Assignee is required'),
  body('dueDate').isISO8601().withMessage('Valid due date is required')
];

// Project routes
router.route('/')
  .get(protect, projectController.getProjects)
  .post(protect, authorize('admin', 'manager'), projectValidation, validateRequest, projectController.createProject);

router.route('/stats/overview')
  .get(protect, projectController.getProjectStats);

router.route('/:id')
  .get(protect, projectController.getProject)
  .put(protect, authorize('admin', 'manager'), projectValidation, validateRequest, projectController.updateProject)
  .delete(protect, authorize('admin', 'manager'), projectController.deleteProject);

// Task routes for a project
router.route('/:projectId/tasks')
  .get(protect, taskController.getTasks)
  .post(protect, authorize('admin', 'manager'), taskValidation, validateRequest, taskController.createTask);

module.exports = router;
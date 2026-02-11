const Task = require('../models/Task');
const Project = require('../models/Project');

// @desc    Get all tasks for a project
// @route   GET /api/projects/:projectId/tasks
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { status, priority, assignedTo } = req.query;
    
    // Check if user has access to project
    const project = await Project.findById(projectId);
    if (!project || !project.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }
    
    // Check authorization
    if (req.user.role !== 'admin' && 
        project.createdBy.toString() !== req.user.id &&
        !project.teamMembers.some(member => member.user.toString() === req.user.id)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access tasks for this project'
      });
    }
    
    const query = { 
      project: projectId,
      isActive: true 
    };
    
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    if (assignedTo && assignedTo !== 'all') query.assignedTo = assignedTo;
    
    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email profileImage')
      .populate('comments.user', 'name email profileImage')
      .sort({ priority: -1, dueDate: 1 });
    
    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Create task
// @route   POST /api/projects/:projectId/tasks
// @access  Private
exports.createTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    
    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project || !project.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }
    
    // Check authorization
    if (req.user.role !== 'admin' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to create tasks for this project'
      });
    }
    
    const taskData = {
      ...req.body,
      project: projectId
    };
    
    const task = await Task.create(taskData);
    
    res.status(201).json({
      success: true,
      data: task
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error creating task'
    });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task || !task.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }
    
    // Get project to check authorization
    const project = await Project.findById(task.project);
    
    // Check authorization - only admin, project creator, or assigned user can update
    const canUpdate = req.user.role === 'admin' ||
                     project.createdBy.toString() === req.user.id ||
                     task.assignedTo.toString() === req.user.id;
    
    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task'
      });
    }
    
    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('assignedTo', 'name email profileImage');
    
    res.json({
      success: true,
      data: updatedTask
    });
  } catch (error) {
    console.error('Update task error:', error);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }
    res.status(500).json({
      success: false,
      error: 'Server error updating task'
    });
  }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task || !task.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }
    
    // Get project to check authorization
    const project = await Project.findById(task.project);
    
    // Check if user has access to project
    const hasAccess = req.user.role === 'admin' ||
                     project.createdBy.toString() === req.user.id ||
                     project.teamMembers.some(member => member.user.toString() === req.user.id) ||
                     task.assignedTo.toString() === req.user.id;
    
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to comment on this task'
      });
    }
    
    const comment = {
      user: req.user.id,
      content: req.body.content
    };
    
    task.comments.push(comment);
    await task.save();
    
    const updatedTask = await Task.findById(req.params.id)
      .populate('comments.user', 'name email profileImage');
    
    res.json({
      success: true,
      data: updatedTask.comments
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error adding comment'
    });
  }
};
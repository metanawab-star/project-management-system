const User = require('../models/User');
const bcrypt = require('bcryptjs');

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin only)
exports.getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20, isActive } = req.query;
    
    const query = {};
    
    // Filter by role
    if (role && role !== 'all') {
      query.role = role;
    }
    
    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Exclude current user from list if not admin
    if (req.user.role !== 'admin') {
      query._id = { $ne: req.user.id };
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await User.countDocuments(query);
    
    // Get user statistics
    const userStats = await User.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      success: true,
      count: users.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      stats: userStats,
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error fetching users'
    });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin only)
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check authorization
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this user'
      });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Create user (Admin only)
// @route   POST /api/users
// @access  Private (Admin only)
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, themePreference } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }
    
    // Create user
    const user = await User.create({
      name,
      email,
      password: password || 'defaultPassword123', // In production, generate random password
      role: role || 'member',
      themePreference: themePreference || 'light'
    });
    
    // Don't send password in response
    const userResponse = await User.findById(user._id).select('-password');
    
    res.status(201).json({
      success: true,
      data: userResponse
    });
  } catch (error) {
    console.error('Create user error:', error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error creating user'
    });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin only for other users, self for profile)
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, themePreference, isActive } = req.body;
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check authorization
    // Users can update their own profile, admins can update any
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this user'
      });
    }
    
    // Build update object
    const updateFields = {};
    if (name) updateFields.name = name;
    if (email && email !== user.email) updateFields.email = email;
    if (themePreference) updateFields.themePreference = themePreference;
    
    // Only admin can update role and isActive
    if (req.user.role === 'admin') {
      if (role) updateFields.role = role;
      if (isActive !== undefined) updateFields.isActive = isActive;
    }
    
    // Check email uniqueness if changing email
    if (updateFields.email) {
      const existingUser = await User.findOne({ 
        email: updateFields.email,
        _id: { $ne: req.params.id }
      });
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'Email already in use'
        });
      }
    }
    
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).select('-password');
    
    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    console.error('Update user error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Email already in use'
      });
    }
    
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error updating user'
    });
  }
};

// @desc    Delete user (soft delete)
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res) => {
  try {
    // Prevent deleting own account
    if (req.user.id === req.params.id) {
      return res.status(400).json({
        success: false,
        error: 'You cannot delete your own account'
      });
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Soft delete (deactivate)
    user.isActive = false;
    await user.save();
    
    res.json({
      success: true,
      message: 'User deactivated successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error deleting user'
    });
  }
};

// @desc    Change user password
// @route   PUT /api/users/:id/password
// @access  Private (Self or Admin)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.params.id).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check authorization
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to change this password'
      });
    }
    
    // If admin is changing password for another user, skip current password check
    if (req.user.role !== 'admin' || req.user.id === req.params.id) {
      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect'
        });
      }
    }
    
    // Update password
    user.password = newPassword;
    await user.save();
    
    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error changing password'
    });
  }
};

// @desc    Get user dashboard statistics
// @route   GET /api/users/:id/stats
// @access  Private
exports.getUserStats = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check authorization
    if (req.user.id !== id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access these stats'
      });
    }
    
    // Get user projects statistics
    const Project = require('../models/Project');
    const Task = require('../models/Task');
    
    const [
      totalProjects,
      activeProjects,
      completedTasks,
      pendingTasks,
      overdueTasks
    ] = await Promise.all([
      // Total projects created by user
      Project.countDocuments({ 
        createdBy: id,
        isActive: true 
      }),
      
      // Active projects where user is team member
      Project.countDocuments({
        'teamMembers.user': id,
        isActive: true,
        status: { $nin: ['completed', 'on-hold'] }
      }),
      
      // Completed tasks assigned to user
      Task.countDocuments({
        assignedTo: id,
        isActive: true,
        status: 'completed'
      }),
      
      // Pending tasks assigned to user
      Task.countDocuments({
        assignedTo: id,
        isActive: true,
        status: { $in: ['todo', 'in-progress'] }
      }),
      
      // Overdue tasks assigned to user
      Task.countDocuments({
        assignedTo: id,
        isActive: true,
        dueDate: { $lt: new Date() },
        status: { $nin: ['completed'] }
      })
    ]);
    
    res.json({
      success: true,
      data: {
        totalProjects,
        activeProjects,
        completedTasks,
        pendingTasks,
        overdueTasks,
        taskCompletionRate: totalProjects > 0 
          ? Math.round((completedTasks / (completedTasks + pendingTasks + overdueTasks)) * 100) 
          : 0
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error getting user statistics'
    });
  }
};
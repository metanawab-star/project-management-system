// models/User.js - FINAL WORKING VERSION
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'member'
  },
  themePreference: {
    type: String,
    default: 'light'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// NO pre-save hook - remove it completely
// NO comparePassword method - remove it

module.exports = mongoose.model('User', userSchema);
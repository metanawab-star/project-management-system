const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const seedDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/project_manager');
    console.log('✅ MongoDB Connected');

    // Clear existing users
    await User.deleteMany();
    console.log('🗑️  Cleared existing users');

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // Create test users
    const users = [
      {
        name: 'Admin User',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'admin',
        themePreference: 'dark'
      },
      {
        name: 'Manager User',
        email: 'manager@example.com',
        password: hashedPassword,
        role: 'manager',
        themePreference: 'light'
      },
      {
        name: 'Team Member',
        email: 'member@example.com',
        password: hashedPassword,
        role: 'member',
        themePreference: 'light'
      }
    ];

    // Insert users
    await User.insertMany(users);
    console.log('✅ Test users created successfully!');
    console.log('==============================');
    console.log('Test Credentials:');
    console.log('1. Admin: admin@example.com / password123');
    console.log('2. Manager: manager@example.com / password123');
    console.log('3. Member: member@example.com / password123');
    console.log('==============================');

    // Show created users
    const createdUsers = await User.find().select('-password');
    console.log('Created Users:', createdUsers);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    mongoose.disconnect();
    console.log('🔌 MongoDB Disconnected');
  }
};

seedDatabase();
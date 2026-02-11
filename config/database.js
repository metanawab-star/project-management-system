const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    console.log('🔗 Attempting to connect to MongoDB...');
    
    // Use environment variable or fallback
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/project_manager';
    
    console.log('Using connection string:', mongoURI);
    
    // REMOVE the options or update for Mongoose 6+
    const conn = await mongoose.connect(mongoURI/*, {
      useNewUrlParser: true,      // Remove this line
      useUnifiedTopology: true,   // Remove this line
    }*/);

    console.log(`✅ MongoDB Connected Successfully!`);
    console.log(`   Host: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    
  } catch (error) {
    console.error(`❌ MongoDB Connection Failed: ${error.message}`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 MongoDB is not running. Please start it:');
      console.log('   Windows: Open Services (services.msc) and start MongoDB');
      console.log('   Or run: mongod --dbpath "C:\\data\\db"');
    }
    
    console.log('\n⚠️ Server running without database. API endpoints may not work.');
  }
};

module.exports = connectDB;
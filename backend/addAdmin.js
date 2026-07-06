require("dotenv").config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // using bcryptjs for consistency
const Admin = require('./models/Admin');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/oscpets';
mongoose.connect(MONGO_URI);

const addAdmin = async () => {
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = new Admin({
    name: 'Super Admin',
    email: 'admin@oscpets.com',
    password: hashedPassword,
  });

  await admin.save();
  console.log('Admin added');
  mongoose.disconnect();
};

addAdmin();

require("dotenv").config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/oscpets';
mongoose.connect(MONGO_URI);

const addAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@oscpets.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@OSCPETS2026!';

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const admin = new Admin({
    name: 'Super Admin',
    email: adminEmail,
    password: hashedPassword,
  });

  await admin.save();
  console.log('Admin added successfully');
  mongoose.disconnect();
};

addAdmin();

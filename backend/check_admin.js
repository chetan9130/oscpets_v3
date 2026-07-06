// check_admin.js
require("dotenv").config();
const mongoose = require("mongoose");
const Admin = require("./models/Admin");

async function run() {
  const MONGO_URI = process.env.MONGO_URI;
  await mongoose.connect(MONGO_URI);
  const admins = await Admin.find({});
  console.log("Admins in DB:", admins);
  mongoose.disconnect();
}

run();

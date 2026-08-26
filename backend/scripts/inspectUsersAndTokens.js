const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const User = require("../models/User");
const PushToken = require("../models/PushToken");
const Order = require("../models/Order");

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB.");

  const targetIds = ["6a8da1b920153db5c7033471", "6a4613e8944e6cd32c1ced5d"];
  
  console.log("\n--- Users Check ---");
  const users = await User.find({
    $or: [
      { _id: { $in: targetIds.map(id => new mongoose.Types.ObjectId(id)) } },
      { email: /chetansonaw/i }
    ]
  }).lean();

  console.log(`Found ${users.length} matching user(s):`);
  users.forEach(u => {
    console.log(`- ID: ${u._id} | Email: ${u.email} | Name: ${u.firstName} ${u.lastName} | Role: ${u.role}`);
  });

  console.log("\n--- PushToken Check ---");
  for (const id of targetIds) {
    const tokens = await PushToken.find({ userId: new mongoose.Types.ObjectId(id) }).lean();
    console.log(`User ${id}: total tokens = ${tokens.length}, active tokens = ${tokens.filter(t => t.isActive).length}`);
    tokens.forEach(t => console.log(`   [${t.platform}] active=${t.isActive} token=${t.token.slice(0, 16)}... updated=${t.lastUsedAt}`));
  }

  const allTokens = await PushToken.find().lean();
  console.log(`\nTotal PushTokens in entire database: ${allTokens.length}`);
  allTokens.forEach(t => {
    console.log(`- Token for User ${t.userId} | active: ${t.isActive} | platform: ${t.platform} | token: ${t.token.slice(0, 16)}...`);
  });

  console.log("\n--- Recent Orders Check ---");
  const orders = await Order.find({ "customer.email": /chetansonaw/i }).sort({ createdAt: -1 }).limit(3).lean();
  orders.forEach(o => {
    console.log(`- Order #${o.trackingNumber} | customer.userId: ${o.customer?.userId} | customer.email: ${o.customer?.email} | status: ${o.orderStatus}`);
  });

  await mongoose.disconnect();
}

check().catch(console.error);

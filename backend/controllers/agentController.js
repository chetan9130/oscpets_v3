const Agent = require("../models/Agent");
const Vendor = require("../models/Vendor");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.loginAgent = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;
    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: "Email/Phone and Password are required" });
    }

    // Find agent by email or phone
    const agent = await Agent.findOne({
      $or: [{ email: emailOrPhone }, { phone: emailOrPhone }]
    });

    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    if (agent.status !== "active") {
      return res.status(403).json({ error: "Agent account is inactive" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, agent.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: agent._id }, process.env.JWT_SECRET || "agentsecret");

    res.json({
      success: true,
      token,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        status: agent.status
      }
    });
  } catch (err) {
    console.error("Agent login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
};

exports.getAgentVendors = async (req, res) => {
  try {
    const { agentId } = req.params;
    const vendors = await Vendor.find({ agentId });
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

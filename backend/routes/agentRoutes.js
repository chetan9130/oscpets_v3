const express = require("express");
const router = express.Router();
const agentController = require("../controllers/agentController");
const Agent = require("../models/Agent");
const upload = require("../middleware/upload");
const bcrypt = require("bcryptjs");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Agent Login
router.post("/agent-login", authLimiter, validate(schemas.roleLogin.agentLogin), agentController.loginAgent);

// Get agent's vendors
router.get("/agents/:agentId/vendors", agentController.getAgentVendors);

// Get all agents (with search and pagination)
router.get("/agents", async (req, res) => {
  try {
    const { page = 1, limit = 100, search = "" } = req.query;

    const query = {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ],
    };

    const agents = await Agent.find(query)
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json(agents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create agent (with idProof upload)
router.post("/agents", upload.fields([{ name: "idProof", maxCount: 1 }]), async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const hashPassword = password ? await bcrypt.hash(password, 10) : "";

    const agent = new Agent({
      name,
      email,
      phone: phone || "",
      password: hashPassword,
      idProof: req.files?.idProof?.[0]?.path || "",
    });

    await agent.save();
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "agent:created", data: agent });
    }
    res.json(agent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update agent
router.put("/agents/:id", upload.fields([{ name: "idProof", maxCount: 1 }]), async (req, res) => {
  try {
    const updateData = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      status: req.body.status
    };

    if (req.body.password) {
      updateData.password = await bcrypt.hash(req.body.password, 10);
    }

    // remove undefined
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    if (req.files?.idProof) updateData.idProof = req.files.idProof[0].path;

    const agent = await Agent.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "agent:updated", data: agent });
    }
    res.json(agent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete agent
router.delete("/agents/:id", async (req, res) => {
  try {
    await Agent.findByIdAndDelete(req.params.id);
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "agent:deleted", data: { _id: req.params.id } });
    }
    res.json({ message: "Agent deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Vet = require("../models/Vet");
const Appointment = require("../models/Appointment");
const VetSlot = require("../models/VetSlot");
const upload = require("../middleware/upload");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Get all vets
router.get("/vets", async (req, res) => {
  try {
    const vets = await Vet.find().sort({ createdAt: -1 });
    res.json(vets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a vet
router.post("/vets", upload.fields([
  { name: "idProof", maxCount: 1 },
  { name: "license", maxCount: 1 },
  { name: "photo", maxCount: 1 },
]), async (req, res) => {
  try {
    const { name, email, mobile, experience } = req.body;

    const vet = new Vet({
      name,
      email,
      mobile,
      experience: Number(experience || 0),
      fee: req.body.fee ? Number(req.body.fee) : 500,
      idProof: req.files?.idProof?.[0] ? upload.getBase64(req.files.idProof[0]) : "",
      license: req.files?.license?.[0] ? upload.getBase64(req.files.license[0]) : "",
      photo: req.files?.photo?.[0] ? upload.getBase64(req.files.photo[0]) : "",
      agentId: req.body.agentId || null,
      status: req.body.status || "inactive",
    });

    await vet.save();
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vet:created", data: vet });
    }
    res.json(vet);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get agent's registered vets
router.get("/agents/:agentId/vets", async (req, res) => {
  try {
    const vets = await Vet.find({ agentId: req.params.agentId }).sort({ createdAt: -1 });
    res.json(vets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a vet
router.put("/vets/:id", upload.fields([
  { name: "idProof", maxCount: 1 },
  { name: "license", maxCount: 1 },
  { name: "photo", maxCount: 1 },
]), async (req, res) => {
  try {
    const updateData = {
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      experience: req.body.experience ? Number(req.body.experience) : undefined,
      fee: req.body.fee !== undefined ? Number(req.body.fee) : undefined,
    };

    if (req.files?.idProof?.[0]) updateData.idProof = upload.getBase64(req.files.idProof[0]);
    if (req.files?.license?.[0]) updateData.license = upload.getBase64(req.files.license[0]);
    if (req.files?.photo?.[0]) updateData.photo = upload.getBase64(req.files.photo[0]);

    const vet = await Vet.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vet:updated", data: vet });
    }
    res.json(vet);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a vet
router.delete("/vets/:id", async (req, res) => {
  try {
    await Vet.findByIdAndDelete(req.params.id);
    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "vet:deleted", data: { _id: req.params.id } });
    }
    res.json({ message: "Vet deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vet Login
router.post("/auth/vet/login", authLimiter, validate(schemas.roleLogin.vetLogin), async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Mobile number required" });
    }

    const vet = await Vet.findOne({ mobile: phone });

    if (!vet) {
      return res.status(404).json({
        message: "Mobile number not registered as Vet",
      });
    }

    res.json({
      success: true,
      vet: {
        _id: vet._id,
        name: vet.name,
        mobile: vet.mobile,
        role: "vet",
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Vet Stats
router.get("/stats/vet/:vetId", async (req, res) => {
  try {
    const { vetId } = req.params;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const stats = await Appointment.aggregate([
      { $match: { vetId: new mongoose.Types.ObjectId(vetId) } },
      {
        $facet: {
          total: [{ $count: "count" }],
          scheduled: [
            { $match: { status: "scheduled" } },
            { $count: "count" },
          ],
          completed: [
            { $match: { status: "completed" } },
            { $count: "count" },
          ],
          today: [
            {
              $match: {
                date: { $gte: todayStart, $lte: todayEnd },
              },
            },
            { $count: "count" },
          ],
          revenue: [
            { $match: { status: "completed" } },
            {
              $group: {
                _id: null,
                total: { $sum: "$amount" },
              },
            },
          ],
        },
      },
    ]);

    res.json({
      totalAppointments: stats[0].total[0]?.count || 0,
      scheduled: stats[0].scheduled[0]?.count || 0,
      completed: stats[0].completed[0]?.count || 0,
      todayAppointments: stats[0].today[0]?.count || 0,
      totalRevenue: stats[0].revenue[0]?.total || 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load stats" });
  }
});

// Appointments by Vet
router.get("/appointments/vet/:vetId", async (req, res) => {
  try {
    const { vetId } = req.params;

    const appointments = await Appointment.find({
      vetId: new mongoose.Types.ObjectId(vetId),
    })
      .sort({ createdAt: -1 })
      .populate("vetId", "name");

    res.json(appointments);
  } catch (err) {
    console.error("Fetch Vet Appointments Error:", err);
    res.status(500).json({ error: "Failed to load appointments" });
  }
});

// Get single vet
router.get("/vets/:id", async (req, res) => {
  try {
    const vet = await Vet.findById(req.params.id);
    if (!vet) return res.status(404).json({ error: "Vet not found" });
    res.json(vet);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create or update slots for a date
router.post("/vets/:vetId/slots", async (req, res) => {
  try {
    const { vetId } = req.params;
    const { date, slots } = req.body;

    if (!date || !slots) {
      return res.status(400).json({ error: "Date and slots are required" });
    }

    const vetSlot = await VetSlot.findOneAndUpdate(
      { vetId, date },
      { slots },
      { new: true, upsert: true }
    );

    res.json(vetSlot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get slots for a vet and date
router.get("/vets/:vetId/slots/:date", async (req, res) => {
  try {
    const { vetId, date } = req.params;
    const vetSlot = await VetSlot.findOne({ vetId, date });
    if (!vetSlot) {
      return res.status(404).json({ message: "No slots found for this date" });
    }
    res.json(vetSlot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Book a slot
router.put("/vets/:vetId/slots/:date/book", async (req, res) => {
  try {
    const { vetId, date } = req.params;
    const { time } = req.body;

    if (!time) {
      return res.status(400).json({ error: "Time is required" });
    }

    const vetSlot = await VetSlot.findOneAndUpdate(
      { vetId, date },
      { $set: { [`slots.${time}`]: true } },
      { new: true }
    );

    res.json(vetSlot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

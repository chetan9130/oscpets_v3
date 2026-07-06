const express = require("express");
const router = express.Router();
const Appointment = require("../models/Appointment");
const VetSlot = require("../models/VetSlot");
const mongoose = require("mongoose");

// Create Appointment
router.post("/appointments", async (req, res) => {
  try {
    const appointment = new Appointment(req.body);
    await appointment.save();

    // Automatically mark the slot as booked in MongoDB VetSlot availability
    if (appointment.vetId && appointment.date && appointment.time) {
      const dateStr = new Date(appointment.date).toISOString().split("T")[0];
      await VetSlot.findOneAndUpdate(
        { vetId: appointment.vetId, date: dateStr },
        { $set: { [`slots.${appointment.time}`]: true } }
      );
    }

    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "appointment:created", data: appointment });
      req.app.get("io").emit("vet:update", { vetId: appointment.vetId.toString() });
    }

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (err) {
    console.error("Appointment Error:", err);
    res.status(500).json({ error: "Booking failed" });
  }
});

// Get all appointments
router.get("/appointments", async (req, res) => {
  try {
    const appointments = await Appointment.find().populate("vetId", "name");
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user appointments
router.get("/appointments/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const appointments = await Appointment.find({ userId })
      .populate("vetId", "name")
      .sort({ createdAt: -1 });

    res.json(appointments);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch appointments" });
  }
});

// Update appointment status
router.put("/appointments/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updatedAppointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "appointment:updated", data: updatedAppointment });
      req.app.get("io").emit("vet:update", { vetId: updatedAppointment.vetId.toString() });
    }

    res.json({
      success: true,
      appointment: updatedAppointment,
    });
  } catch (err) {
    console.error("Update Appointment Error:", err);
    res.status(500).json({ message: "Failed to update appointment" });
  }
});

module.exports = router;

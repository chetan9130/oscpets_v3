const express = require("express");
const router = express.Router();
const Appointment = require("../models/Appointment");
const VetSlot = require("../models/VetSlot");
const mongoose = require("mongoose");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Create Appointment
router.post("/appointments", validate(schemas.appointment.create), async (req, res) => {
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

// Update appointment status (and optionally prescription / notes)
router.put("/appointments/:id", validate(schemas.appointment.updateStatus), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, prescription, notes } = req.body;

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const oldStatus = appointment.status;

    if (status) appointment.status = status;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (notes !== undefined) appointment.notes = notes;

    const updatedAppointment = await appointment.save();

    // If cancelled, release slot
    if (status === "cancelled" && oldStatus !== "cancelled") {
      if (updatedAppointment.vetId && updatedAppointment.date && updatedAppointment.time) {
        const dateStr = new Date(updatedAppointment.date).toISOString().split("T")[0];
        await VetSlot.findOneAndUpdate(
          { vetId: updatedAppointment.vetId, date: dateStr },
          { $set: { [`slots.${updatedAppointment.time}`]: false } }
        );
      }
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

// Reschedule Appointment
router.post("/appointments/:id/reschedule", async (req, res) => {
  try {
    const { id } = req.params;
    const { newDate, newTime } = req.body;

    if (!newDate || !newTime) {
      return res.status(400).json({ message: "newDate and newTime are required" });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // 1. Release old slot
    if (appointment.vetId && appointment.date && appointment.time) {
      const oldDateStr = new Date(appointment.date).toISOString().split("T")[0];
      await VetSlot.findOneAndUpdate(
        { vetId: appointment.vetId, date: oldDateStr },
        { $set: { [`slots.${appointment.time}`]: false } }
      );
    }

    // 2. Book new slot
    const newDateStr = new Date(newDate).toISOString().split("T")[0];
    await VetSlot.findOneAndUpdate(
      { vetId: appointment.vetId, date: newDateStr },
      { $set: { [`slots.${newTime}`]: true } },
      { upsert: true }
    );

    // 3. Update appointment
    appointment.date = new Date(newDate);
    appointment.time = newTime;
    appointment.rescheduled = true;
    if (appointment.status === "cancelled") {
      appointment.status = "scheduled";
    }
    const updated = await appointment.save();

    if (req.app.get("io")) {
      req.app.get("io").emit("dashboard:update", { event: "appointment:updated", data: updated });
      req.app.get("io").emit("vet:update", { vetId: appointment.vetId.toString() });
    }

    res.json({
      success: true,
      message: "Appointment rescheduled successfully",
      appointment: updated,
    });
  } catch (err) {
    console.error("Reschedule Error:", err);
    res.status(500).json({ message: "Failed to reschedule appointment" });
  }
});

module.exports = router;

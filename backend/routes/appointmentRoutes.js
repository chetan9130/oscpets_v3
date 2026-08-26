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

    // Trigger Appointment Notifications safely
    try {
      const notificationService = require("../services/notificationService");
      const Vet = require("../models/Vet");
      const User = require("../models/User");
      const vet = await Vet.findById(appointment.vetId).lean();
      const vetName = vet?.name ? `Dr. ${vet.name}` : "your vet";

      // 1. Notify Pet Owner / Patient
      if (appointment.userId) {
        await notificationService.sendToUser({
          userId: appointment.userId,
          type: "APPOINTMENT_BOOKED",
          category: "appointment",
          title: "🩺 Appointment Confirmed",
          message: `Your appointment with ${vetName} for ${appointment.petName || "your pet"} is booked for ${new Date(appointment.date).toLocaleDateString()} at ${appointment.time}.`,
          referenceId: appointment._id,
          referenceType: "Appointment",
          metadata: {
            appointmentId: appointment._id,
            vetId: appointment.vetId,
            vetName: vet?.name || "Veterinarian",
            vetSpecialty: vet?.specialty || vet?.specialization || "Veterinary Physician & Surgeon",
            vetClinic: vet?.clinicName || "OSCPETS Telehealth Clinic",
            petName: appointment.petName || "Your Pet",
            petBreed: appointment.petBreed || appointment.breed || "Pet",
            date: new Date(appointment.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
            time: appointment.time,
            type: appointment.type || "Online Video Consultation",
            route: `/vet/video-consultation/${appointment._id}`,
          },
          channels: ["in-app", "socket", "push", "email"],
        });
      }

      // 2. Notify Veterinarian if registered User exists
      if (vet?.email) {
        const vetUser = await User.findOne({ email: vet.email.toLowerCase() }).select("_id").lean();
        if (vetUser?._id) {
          await notificationService.sendNotification({
            recipient: vetUser._id,
            recipientRole: "vet",
            type: "APPOINTMENT_BOOKED",
            category: "appointment",
            title: "🩺 New Consultation Booked",
            message: `New appointment booked by ${appointment.ownerName || "a patient"} for ${appointment.petName || "pet"} on ${new Date(appointment.date).toLocaleDateString()} at ${appointment.time}.`,
            referenceId: appointment._id,
            referenceType: "Appointment",
            metadata: { appointmentId: appointment._id },
            channels: ["in-app", "socket", "push"],
          });
        }
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal appointment notification error:", notifErr.message);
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

    const appointment = await Appointment.findById(id).populate("vetId", "name");
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const oldStatus = appointment.status;
    const oldPrescription = appointment.prescription;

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

    // Trigger Notification for Status Change / Prescription safely
    try {
      const notificationService = require("../services/notificationService");
      const vetName = updatedAppointment.vetId?.name ? `Dr. ${updatedAppointment.vetId.name}` : "your vet";

      // 1. Cancellation Notification
      if (status === "cancelled" && oldStatus !== "cancelled" && updatedAppointment.userId) {
        await notificationService.sendToUser({
          userId: updatedAppointment.userId,
          type: "APPOINTMENT_CANCELLED",
          category: "appointment",
          title: "❌ Appointment Cancelled",
          message: `Your appointment with ${vetName} has been cancelled.`,
          referenceId: updatedAppointment._id,
          referenceType: "Appointment",
          priority: "high",
          metadata: { appointmentId: updatedAppointment._id },
          channels: ["in-app", "socket", "push", "email"],
        });
      }

      // 2. Prescription Ready Notification
      if (prescription && prescription !== oldPrescription && updatedAppointment.userId) {
        await notificationService.sendToUser({
          userId: updatedAppointment.userId,
          type: "PRESCRIPTION_READY",
          category: "prescription",
          title: "🩺 Prescription Ready",
          message: `Your medical prescription from ${vetName} is now available.`,
          referenceId: updatedAppointment._id,
          referenceType: "Appointment",
          priority: "high",
          metadata: { appointmentId: updatedAppointment._id, prescription },
          channels: ["in-app", "socket", "push", "email"],
        });
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal appointment update notification error:", notifErr.message);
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

    const appointment = await Appointment.findById(id).populate("vetId", "name");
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

    // Trigger Reschedule Notification safely
    try {
      const notificationService = require("../services/notificationService");
      const vetName = appointment.vetId?.name ? `Dr. ${appointment.vetId.name}` : "your vet";

      if (appointment.userId) {
        await notificationService.sendToUser({
          userId: appointment.userId,
          type: "APPOINTMENT_RESCHEDULED",
          category: "appointment",
          title: "🗓️ Appointment Rescheduled",
          message: `Your consultation with ${vetName} is rescheduled to ${new Date(newDate).toLocaleDateString()} at ${newTime}.`,
          referenceId: appointment._id,
          referenceType: "Appointment",
          metadata: { appointmentId: appointment._id, newDate, newTime },
          channels: ["in-app", "socket", "push", "email"],
        });
      }
    } catch (notifErr) {
      console.warn("⚠️ Non-fatal reschedule notification error:", notifErr.message);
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

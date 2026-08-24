const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");
const notificationService = require("../services/notificationService");

/**
 * Checks for upcoming appointments and sends 24h, 1h, and 15m meeting reminders
 */
const checkUpcomingAppointments = async () => {
  try {
    const now = new Date();
    // Look ahead 25 hours
    const maxWindow = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    const upcomingAppointments = await Appointment.find({
      status: "scheduled",
      date: { $gte: new Date(now.getTime() - 2 * 60 * 60 * 1000), $lte: maxWindow },
    })
      .populate("vetId", "name phone")
      .populate("userId", "firstName lastName email phone")
      .lean();

    for (const appt of upcomingAppointments) {
      if (!appt.date || !appt.userId) continue;

      // Construct actual appointment date-time
      let apptTime = new Date(appt.date);
      if (appt.time) {
        const timeMatch = appt.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (timeMatch) {
          let hours = parseInt(timeMatch[1], 10);
          const minutes = parseInt(timeMatch[2], 10);
          const modifier = timeMatch[3] ? timeMatch[3].toUpperCase() : null;

          if (modifier === "PM" && hours < 12) hours += 12;
          if (modifier === "AM" && hours === 12) hours = 0;

          apptTime.setHours(hours, minutes, 0, 0);
        }
      }

      const diffMs = apptTime.getTime() - now.getTime();
      const diffMinutes = Math.round(diffMs / (60 * 1000));

      // Threshold definitions:
      // 24 Hours: 1400 - 1460 min
      // 1 Hour: 50 - 70 min
      // 15 Minutes: 10 - 20 min
      let reminderStage = null;
      let label = "";

      if (diffMinutes >= 1400 && diffMinutes <= 1460) {
        reminderStage = "24h";
        label = "in 24 hours";
      } else if (diffMinutes >= 50 && diffMinutes <= 70) {
        reminderStage = "1h";
        label = "in 1 hour";
      } else if (diffMinutes >= 10 && diffMinutes <= 20) {
        reminderStage = "15m";
        label = "in 15 minutes";
      }

      if (!reminderStage) continue;

      // Check if this specific reminder was already sent for this appointment and stage
      const existingReminder = await Notification.findOne({
        recipient: appt.userId._id || appt.userId,
        type: "MEETING_REMINDER",
        referenceId: appt._id,
        "metadata.reminderStage": reminderStage,
      }).lean();

      if (!existingReminder) {
        const vetName = appt.vetId?.name ? `Dr. ${appt.vetId.name}` : "your veterinarian";
        const petName = appt.petName ? `for ${appt.petName}` : "";

        // Send to Pet Owner / User
        await notificationService.sendToUser({
          userId: appt.userId._id || appt.userId,
          type: "MEETING_REMINDER",
          category: "consultation",
          title: "🩺 Consultation Reminder",
          message: `Your video consultation with ${vetName} ${petName} is scheduled ${label} (${appt.time || ""}).`,
          referenceId: appt._id,
          referenceType: "Appointment",
          priority: reminderStage === "15m" ? "urgent" : "high",
          metadata: {
            reminderStage,
            appointmentId: appt._id.toString(),
            appointmentTime: appt.time,
            appointmentDate: appt.date,
          },
          channels: ["in-app", "socket", "push", "email"],
        });

        // Also send to Veterinarian if applicable
        if (appt.vetId && (appt.vetId._id || appt.vetId)) {
          const clientName = appt.ownerName || appt.userId?.firstName || "Patient";
          await notificationService.sendNotification({
            recipient: appt.vetId._id || appt.vetId,
            recipientRole: "vet",
            type: "MEETING_REMINDER",
            category: "consultation",
            title: "🩺 Upcoming Consultation",
            message: `Consultation with ${clientName} ${petName} starts ${label} (${appt.time || ""}).`,
            referenceId: appt._id,
            referenceType: "Appointment",
            priority: reminderStage === "15m" ? "urgent" : "high",
            metadata: {
              reminderStage,
              appointmentId: appt._id.toString(),
            },
            channels: ["in-app", "socket", "push"],
          });
        }
      }
    }
  } catch (error) {
    console.error("⚠️ Error running appointment reminder job:", error.message);
  }
};

/**
 * Initializes recurring cron/interval job
 */
const startNotificationJobs = () => {
  // Run every 2 minutes
  const intervalMs = 2 * 60 * 1000;
  setInterval(checkUpcomingAppointments, intervalMs);
  // Run once immediately on startup
  setTimeout(checkUpcomingAppointments, 5000);
};

module.exports = {
  checkUpcomingAppointments,
  startNotificationJobs,
};

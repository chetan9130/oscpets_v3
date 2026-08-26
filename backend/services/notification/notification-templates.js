/**
 * OSCPETS V2 — Centralized Notification Templates Formatter
 */

const { NOTIFICATION_EVENTS, NOTIFICATION_CATEGORIES } = require("./notification-events");

const TEMPLATES = {
  [NOTIFICATION_EVENTS.ORDER_PLACED]: (data = {}) => ({
    title: "🛒 Order Placed Successfully",
    message: `Your order #${data.orderNumber || (data.orderId ? String(data.orderId).slice(-6) : "")} has been placed successfully.`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_CONFIRMED]: (data = {}) => ({
    title: "✅ Order Confirmed",
    message: `Your order #${data.orderNumber || (data.orderId ? String(data.orderId).slice(-6) : "")} has been confirmed by the vendor.`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_PACKED]: (data = {}) => ({
    title: "📦 Order Packed",
    message: `Your pet care items have been packed and are ready for dispatch.`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_SHIPPED]: (data = {}) => ({
    title: "🚚 Order Shipped",
    message: `Your order has been handed over to the delivery partner.`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_OUT_FOR_DELIVERY]: (data = {}) => ({
    title: "🛵 Out for Delivery",
    message: `Your order is on the way! Delivery partner: ${data.agentName || "Courier Partner"}.`,
    category: NOTIFICATION_CATEGORIES.DELIVERY,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_DELIVERED]: (data = {}) => ({
    title: "🎉 Order Delivered",
    message: `Your order has been delivered successfully. Thank you for choosing OSCPETS!`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  [NOTIFICATION_EVENTS.ORDER_CANCELLED]: (data = {}) => ({
    title: "❌ Order Cancelled",
    message: `Order #${data.orderNumber || (data.orderId ? String(data.orderId).slice(-6) : "")} has been cancelled.`,
    category: NOTIFICATION_CATEGORIES.ORDER,
    route: `/myorders`,
  }),

  // Payment
  [NOTIFICATION_EVENTS.PAYMENT_SUCCESS]: (data = {}) => ({
    title: "💳 Payment Successful",
    message: `Your payment of ₹${data.amount || 0} was verified and processed securely.`,
    category: NOTIFICATION_CATEGORIES.PAYMENT,
    route: `/user/profile`,
  }),

  [NOTIFICATION_EVENTS.PAYMENT_FAILED]: (data = {}) => ({
    title: "⚠️ Payment Failed",
    message: `Payment of ₹${data.amount || 0} could not be completed. Please try again.`,
    category: NOTIFICATION_CATEGORIES.PAYMENT,
    route: `/checkout`,
  }),

  [NOTIFICATION_EVENTS.REFUND_INITIATED]: (data = {}) => ({
    title: "🔄 Refund Initiated",
    message: `A refund of ₹${data.amount || 0} has been initiated for your transaction.`,
    category: NOTIFICATION_CATEGORIES.PAYMENT,
    route: `/user/profile`,
  }),

  [NOTIFICATION_EVENTS.REFUND_COMPLETED]: (data = {}) => ({
    title: "✅ Refund Processed",
    message: `Refund of ₹${data.amount || 0} has been credited back to your original payment method.`,
    category: NOTIFICATION_CATEGORIES.PAYMENT,
    route: `/user/profile`,
  }),

  // Appointments & Telehealth
  [NOTIFICATION_EVENTS.APPOINTMENT_BOOKED]: (data = {}) => ({
    title: "🩺 Appointment Requested",
    message: `Appointment request submitted for ${data.petName || "your pet"} on ${data.date || ""} at ${data.time || ""}.`,
    category: NOTIFICATION_CATEGORIES.APPOINTMENT,
    route: `/myappointments`,
  }),

  [NOTIFICATION_EVENTS.APPOINTMENT_CONFIRMED]: (data = {}) => ({
    title: "🩺 Appointment Confirmed",
    message: `Your appointment with Dr. ${data.vetName || "Veterinarian"} is confirmed for ${data.date || ""} at ${data.time || ""}.`,
    category: NOTIFICATION_CATEGORIES.APPOINTMENT,
    route: `/myappointments`,
  }),

  [NOTIFICATION_EVENTS.APPOINTMENT_CANCELLED]: (data = {}) => ({
    title: "📅 Appointment Cancelled",
    message: `Your appointment with Dr. ${data.vetName || "Veterinarian"} has been cancelled.`,
    category: NOTIFICATION_CATEGORIES.APPOINTMENT,
    route: `/myappointments`,
  }),

  [NOTIFICATION_EVENTS.APPOINTMENT_REMINDER]: (data = {}) => ({
    title: "⏰ Appointment Reminder",
    message: `Reminder: Consultation with Dr. ${data.vetName || "Veterinarian"} starts in 15 minutes!`,
    category: NOTIFICATION_CATEGORIES.APPOINTMENT,
    route: `/myappointments`,
  }),

  [NOTIFICATION_EVENTS.CONSULTATION_READY]: (data = {}) => ({
    title: "📹 Video Consultation Ready",
    message: `Doctor ${data.vetName || ""} has prepared your consultation room. Tap to join!`,
    category: NOTIFICATION_CATEGORIES.CONSULTATION,
    route: `/vet/video-call/${data.appointmentId || ""}`,
  }),

  [NOTIFICATION_EVENTS.PRESCRIPTION_AVAILABLE]: (data = {}) => ({
    title: "💊 Prescription Available",
    message: `Dr. ${data.vetName || "your Veterinarian"} has uploaded a new medical prescription for ${data.petName || "your pet"}.`,
    category: NOTIFICATION_CATEGORIES.PRESCRIPTION,
    route: `/myappointments`,
  }),

  // Adoption & Breeding
  [NOTIFICATION_EVENTS.ADOPTION_REQUEST_RECEIVED]: (data = {}) => ({
    title: "🐾 Adoption Request Received",
    message: `Someone is interested in adopting ${data.petName || "your pet"}! Check details now.`,
    category: NOTIFICATION_CATEGORIES.ADOPTION,
    route: `/user/profile`,
  }),

  [NOTIFICATION_EVENTS.ADOPTION_REQUEST_ACCEPTED]: (data = {}) => ({
    title: "🎉 Adoption Request Accepted!",
    message: `Your adoption application for ${data.petName || "the pet"} has been accepted by the owner!`,
    category: NOTIFICATION_CATEGORIES.ADOPTION,
    route: `/adoption`,
  }),

  [NOTIFICATION_EVENTS.BREEDING_MATCH_FOUND]: (data = {}) => ({
    title: "🧬 Breeding Match Found",
    message: `A compatible breeding match was found for ${data.petName || "your pet"}!`,
    category: NOTIFICATION_CATEGORIES.BREEDING,
    route: `/breeding`,
  }),

  [NOTIFICATION_EVENTS.BREEDING_REQUEST_RECEIVED]: (data = {}) => ({
    title: "🧬 Breeding Proposal Received",
    message: `A new matchmaking proposal was submitted for ${data.petName || "your pet"}.`,
    category: NOTIFICATION_CATEGORIES.BREEDING,
    route: `/breeding`,
  }),

  // Delivery Partner
  [NOTIFICATION_EVENTS.DELIVERY_ASSIGNED]: (data = {}) => ({
    title: "🚚 New Delivery Assigned",
    message: `Order #${data.orderNumber || (data.orderId ? String(data.orderId).slice(-6) : "")} assigned for pickup at ${data.pickupAddress || "vendor location"}.`,
    category: NOTIFICATION_CATEGORIES.DELIVERY,
    route: `/delivery`,
  }),

  // Financial / Settlements
  [NOTIFICATION_EVENTS.EARNINGS_ADDED]: (data = {}) => ({
    title: "💰 Earnings Credited",
    message: `Net credit of ₹${data.amount || 0} has been added to your provider ledger balance.`,
    category: NOTIFICATION_CATEGORIES.FINANCIAL,
    route: `/vendor/dashboard`,
  }),

  [NOTIFICATION_EVENTS.SETTLEMENT_ELIGIBLE]: (data = {}) => ({
    title: "🏦 Settlement Eligible",
    message: `Settlement of ₹${data.amount || 0} has cleared the hold period and is ready for payout.`,
    category: NOTIFICATION_CATEGORIES.FINANCIAL,
    route: `/vendor/dashboard`,
  }),

  [NOTIFICATION_EVENTS.SETTLEMENT_COMPLETED]: (data = {}) => ({
    title: "✅ Settlement Disbursed",
    message: `Payout of ₹${data.amount || 0} has been processed to your registered bank account.`,
    category: NOTIFICATION_CATEGORIES.FINANCIAL,
    route: `/vendor/dashboard`,
  }),
};

/**
 * Formats notification content from event type and payload data
 */
const formatNotification = (eventType, data = {}) => {
  const formatter = TEMPLATES[eventType];
  if (formatter) {
    return formatter(data);
  }

  // Fallback generic formatter
  return {
    title: data.title || "OSCPETS Notification",
    message: data.message || "You have a new update in OSCPETS.",
    category: data.category || NOTIFICATION_CATEGORIES.SYSTEM,
    route: data.route || "/",
  };
};

module.exports = {
  TEMPLATES,
  formatNotification,
};

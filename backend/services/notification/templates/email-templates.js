/**
 * OSCPETS V2 — Centralized Responsive HTML Email Templates
 * Renders rich order items with images, vet appointment cards, telehealth links, and payment receipts.
 */

const { NOTIFICATION_EVENTS } = require("../notification-events");

const BASE_URL = process.env.FRONTEND_URL || "https://oscpets.com";

/**
 * Base email layout wrapper
 */
const renderBaseLayout = ({ title, preheader, content, ctaText, ctaUrl, recipientName }) => {
  const greeting = recipientName ? `Hello ${recipientName},` : "Hello,";
  const buttonHtml = ctaText && ctaUrl ? `
    <table border="0" cellpadding="0" cellspacing="0" style="margin: 28px 0 16px 0;">
      <tr>
        <td align="center" style="border-radius: 12px; background: linear-gradient(135deg, #0C2340 0%, #1D4ED8 100%);">
          <a href="${ctaUrl}" target="_blank" style="font-size: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 12px; display: inline-block; font-weight: 700; letter-spacing: 0.3px;">
            ${ctaText} &rarr;
          </a>
        </td>
      </tr>
    </table>
  ` : "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; }
    @media only screen and (max-width: 600px) {
      .container { width: 100% !important; border-radius: 0 !important; }
      .content { padding: 24px 18px !important; }
      .item-img { width: 48px !important; height: 48px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 24px 8px; background-color: #F8FAFC;">
  <div style="display: none; max-height: 0px; overflow: hidden;">${preheader || title}</div>
  <center>
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px;" class="container">
      <!-- HEADER -->
      <tr>
        <td align="center" style="padding: 20px 0 16px 0;">
          <table border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center">
                <span style="font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #0C2340;">
                  🐾 <span style="color: #2563EB;">OSCPETS</span>
                </span>
                <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 1.2px; margin-top: 2px;">
                  Smart Pet Healthcare & Marketplace
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- CARD BODY -->
      <tr>
        <td style="background-color: #FFFFFF; border-radius: 24px; border: 1px solid #E2E8F0; box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.05); overflow: hidden;">
          <div style="height: 4px; background: linear-gradient(90deg, #2563EB 0%, #38BDF8 100%);"></div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td class="content" style="padding: 32px 32px 24px 32px;">
                <h1 style="font-size: 20px; font-weight: 800; color: #0F172A; margin: 0 0 14px 0; line-height: 1.3;">
                  ${title}
                </h1>
                <p style="font-size: 14px; font-weight: 600; color: #475569; margin: 0 0 16px 0;">
                  ${greeting}
                </p>
                <div style="font-size: 14px; line-height: 1.6; color: #334155;">
                  ${content}
                </div>
                ${buttonHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- FOOTER -->
      <tr>
        <td style="padding: 24px 16px; text-align: center; font-size: 12px; color: #94A3B8; line-height: 1.5;">
          <p style="margin: 0 0 8px 0;">
            This email was sent to notify you about your OSCPETS account activity.
          </p>
          <p style="margin: 0; font-size: 11px;">
            &copy; ${new Date().getFullYear()} OSCPETS Inc. All rights reserved. &bull; <a href="${BASE_URL}" style="color: #2563EB; text-decoration: none;">Visit OSCPETS Platform</a>
          </p>
        </td>
      </tr>
    </table>
  </center>
</body>
</html>
  `.trim();
};

/**
 * Render structured Order Items table with images, quantity, and pricing
 */
const renderOrderItemsHtml = (items = [], totalAmount = 0, paymentMethod = "Online", shippingAddress = null) => {
  if (!items || !items.length) {
    return `
      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; padding: 16px; margin: 16px 0;">
        <table width="100%" style="font-size: 13px;">
          <tr>
            <td style="color: #64748B; padding: 4px 0;">Total Amount:</td>
            <td align="right" style="font-weight: 800; color: #16A34A; font-size: 16px;">₹${(totalAmount || 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td style="color: #64748B; padding: 4px 0;">Payment Method:</td>
            <td align="right" style="font-weight: 600; color: #0F172A; text-transform: uppercase;">${paymentMethod}</td>
          </tr>
        </table>
      </div>
    `;
  }

  const itemsListHtml = items.map((item) => {
    const imgUrl = item.image || item.img || "https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=150";
    const name = item.name || item.title || "Pet Care Product";
    const qty = item.quantity || item.qty || 1;
    const price = item.price || 0;
    const lineTotal = price * qty;

    return `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #F1F5F9; vertical-align: middle; width: 64px;">
          <img src="${imgUrl}" alt="${name}" width="54" height="54" style="border-radius: 10px; object-fit: cover; border: 1px solid #E2E8F0; display: block;" class="item-img" />
        </td>
        <td style="padding: 12px 12px; border-bottom: 1px solid #F1F5F9; vertical-align: middle;">
          <div style="font-size: 13px; font-weight: 700; color: #0F172A; line-height: 1.3;">${name}</div>
          <div style="font-size: 12px; color: #64748B; margin-top: 4px;">Qty: <strong>${qty}</strong> &times; ₹${price.toLocaleString()}</div>
        </td>
        <td align="right" style="padding: 12px 0; border-bottom: 1px solid #F1F5F9; vertical-align: middle; font-weight: 700; color: #0F172A; font-size: 14px; white-space: nowrap;">
          ₹${lineTotal.toLocaleString()}
        </td>
      </tr>
    `;
  }).join("");

  const addressHtml = shippingAddress ? `
    <div style="margin-top: 16px; padding-top: 14px; border-top: 1px dashed #E2E8F0; font-size: 12px; color: #64748B;">
      <div style="font-weight: 700; color: #334155; margin-bottom: 3px;">📍 Delivery Address:</div>
      <div>${typeof shippingAddress === "string" ? shippingAddress : `${shippingAddress.street || shippingAddress.address || ""}, ${shippingAddress.city || ""}, ${shippingAddress.state || ""} ${shippingAddress.pincode || shippingAddress.zip || ""}`}</div>
    </div>
  ` : "";

  return `
    <div style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 18px; padding: 18px; margin: 18px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
      <div style="font-size: 12px; font-weight: 800; color: #64748B; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">
        Order Items (${items.length})
      </div>
      <table width="100%" border="0" cellpadding="0" cellspacing="0">
        ${itemsListHtml}
      </table>
      
      <!-- Summary Table -->
      <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-top: 14px; font-size: 13px;">
        <tr>
          <td style="color: #64748B; padding: 3px 0;">Delivery:</td>
          <td align="right" style="font-weight: 700; color: #16A34A;">FREE Express Delivery</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 3px 0;">Payment:</td>
          <td align="right" style="font-weight: 600; color: #0F172A; text-transform: uppercase;">${paymentMethod}</td>
        </tr>
        <tr>
          <td style="color: #0F172A; font-weight: 800; font-size: 15px; padding: 8px 0 0 0;">Total Amount:</td>
          <td align="right" style="font-weight: 900; color: #16A34A; font-size: 17px; padding: 8px 0 0 0;">₹${(totalAmount || 0).toLocaleString()}</td>
        </tr>
      </table>
      ${addressHtml}
    </div>
  `;
};

/**
 * Render structured Vet Appointment Card
 */
const renderAppointmentDetailsHtml = (data = {}) => {
  const isVideo = (data.type || "").toLowerCase().includes("video") || (data.mode || "").toLowerCase().includes("video");
  const modeBadge = isVideo
    ? `<span style="background-color: #EFF6FF; color: #2563EB; font-weight: 800; font-size: 11px; padding: 4px 10px; border-radius: 20px; border: 1px solid #BFDBFE;">🎥 Online Video Consultation</span>`
    : `<span style="background-color: #F0FDF4; color: #16A34A; font-weight: 800; font-size: 11px; padding: 4px 10px; border-radius: 20px; border: 1px solid #BBF7D0;">🏥 In-Clinic Visit</span>`;

  return `
    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 20px; padding: 20px; margin: 18px 0;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        ${modeBadge}
      </div>

      <!-- Doctor & Pet Cards -->
      <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-top: 10px; font-size: 13px;">
        <tr>
          <td style="padding: 6px 0; color: #64748B; width: 40%;">Veterinarian:</td>
          <td style="padding: 6px 0; font-weight: 800; color: #0F172A;">Dr. ${data.vetName || "Veterinarian"}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748B;">Specialty:</td>
          <td style="padding: 6px 0; font-weight: 600; color: #334155;">${data.vetSpecialty || "Veterinary Physician & Surgeon"}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748B;">Pet Name:</td>
          <td style="padding: 6px 0; font-weight: 800; color: #2563EB;">🐾 ${data.petName || "Registered Pet"} (${data.petBreed || "Pet"})</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748B;">Appointment Date:</td>
          <td style="padding: 6px 0; font-weight: 800; color: #0F172A;">📅 ${data.date || "Scheduled Date"}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748B;">Time Slot:</td>
          <td style="padding: 6px 0; font-weight: 800; color: #0F172A;">⏰ ${data.time || "Scheduled Time"}</td>
        </tr>
      </table>

      <!-- Pre-Consultation Instructions -->
      <div style="background-color: #FFFFFF; border-radius: 12px; padding: 12px; margin-top: 14px; border: 1px solid #E2E8F0; font-size: 12px; color: #475569;">
        <div style="font-weight: 700; color: #0F172A; margin-bottom: 4px;">💡 Tips for your consultation:</div>
        <ul style="margin: 0; padding-left: 18px; line-height: 1.5;">
          <li>Join 5 minutes before your scheduled slot.</li>
          <li>Ensure a stable internet connection and quiet room for your pet.</li>
          <li>Keep vaccination cards or previous prescriptions handy.</li>
        </ul>
      </div>
    </div>
  `;
};

/**
 * Format specialized HTML & plain text for event types
 */
const formatEmailTemplate = (eventType, data = {}, recipientName = "") => {
  let subject = "OSCPETS Notification";
  let title = "OSCPETS Alert";
  let content = "<p>You have a new notification on OSCPETS.</p>";
  let text = "You have a new notification on OSCPETS.";
  let ctaText = "Open OSCPETS";
  let ctaUrl = `${BASE_URL}/myorders`;

  const orderNum = data.orderNumber || data.trackingNumber || (data.orderId ? String(data.orderId).slice(-6) : "N/A");
  const totalAmt = data.amount || data.totalAmount || 0;
  const payMethod = data.paymentMethod || "Online / COD";

  switch (eventType) {
    case NOTIFICATION_EVENTS.ORDER_PLACED:
      subject = `🛒 OSCPETS — Order #${orderNum} Placed Successfully`;
      title = `Order #${orderNum} Confirmed!`;
      content = `
        <p>Thank you for your order! We have received your order <strong>#${orderNum}</strong> and sent it to our verified pet partner for packing.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
        <p style="font-size: 13px; color: #64748B; margin-top: 14px;">You can track real-time delivery status, vendor packing, and live courier tracking anytime in your OSCPETS account.</p>
      `;
      text = `Order #${orderNum} placed successfully for ₹${totalAmt}. Track at ${BASE_URL}/myorders`;
      ctaText = "Track Order Status";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.ORDER_CONFIRMED:
      subject = `✅ OSCPETS — Order #${orderNum} Confirmed by Vendor`;
      title = `Order #${orderNum} is Confirmed`;
      content = `
        <p>Great news! The vendor has accepted and confirmed your order <strong>#${orderNum}</strong>. Your pet supplies are being carefully packed and prepared for pickup.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
      `;
      text = `Order #${orderNum} has been confirmed by the vendor. Track at ${BASE_URL}/myorders`;
      ctaText = "View Order Details";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.ORDER_SHIPPED:
      subject = `🚚 OSCPETS — Order #${orderNum} Has Shipped`;
      title = `Your Pet Package is on the Way!`;
      content = `
        <p>Your package for order <strong>#${orderNum}</strong> has been handed over to our delivery specialist and is heading to your address.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
      `;
      text = `Order #${orderNum} has shipped. Track live at ${BASE_URL}/myorders`;
      ctaText = "Track Live Shipment";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.ORDER_DELIVERED:
      subject = `🎉 OSCPETS — Order #${orderNum} Delivered`;
      title = `Your Order Has Arrived! 🐾`;
      content = `
        <p>Your package for order <strong>#${orderNum}</strong> was delivered successfully! We hope your pet loves their new treats and supplies.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
        <p style="font-size: 13px; color: #64748B;">How did we do? Leave a quick review to help other pet parents!</p>
      `;
      text = `Order #${orderNum} was delivered successfully. View at ${BASE_URL}/myorders`;
      ctaText = "View Order & Leave Review";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.ORDER_CANCELLED:
      subject = `❌ OSCPETS — Order #${orderNum} Cancelled`;
      title = `Order #${orderNum} Cancelled`;
      content = `
        <p>Your order <strong>#${orderNum}</strong> has been cancelled. If payment was already collected online, a 100% full refund has been automatically initiated to your original payment source.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
      `;
      text = `Order #${orderNum} was cancelled. View refund status at ${BASE_URL}/myorders`;
      ctaText = "View Order Status";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.PAYMENT_SUCCESS:
      subject = `💳 OSCPETS — Payment Receipt (₹${(totalAmt || 0).toLocaleString()})`;
      title = `Payment Received & Verified`;
      content = `
        <p>Your payment of <strong>₹${(totalAmt || 0).toLocaleString()}</strong> was verified and processed securely via Razorpay.</p>
        <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; padding: 18px; margin: 16px 0;">
          <table width="100%" style="font-size: 13px;">
            <tr>
              <td style="color: #64748B; padding: 5px 0;">Transaction ID:</td>
              <td align="right" style="font-weight: 700; color: #0F172A;">${data.paymentId || data.razorpayPaymentId || "TXN_" + Date.now()}</td>
            </tr>
            <tr>
              <td style="color: #64748B; padding: 5px 0;">Paid Amount:</td>
              <td align="right" style="font-weight: 800; color: #16A34A; font-size: 16px;">₹${(totalAmt || 0).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="color: #64748B; padding: 5px 0;">Module / Service:</td>
              <td align="right" style="font-weight: 600; color: #0F172A;">${data.module || "Store / Consultation"}</td>
            </tr>
          </table>
        </div>
      `;
      text = `Payment of ₹${totalAmt || 0} received successfully. Transaction: ${data.paymentId || ""}`;
      ctaText = "View Payment Receipts";
      ctaUrl = `${BASE_URL}/userprofile`;
      break;

    case NOTIFICATION_EVENTS.APPOINTMENT_BOOKED:
    case NOTIFICATION_EVENTS.APPOINTMENT_CONFIRMED:
      subject = `🩺 OSCPETS — Vet Appointment Confirmed with Dr. ${data.vetName || "Veterinarian"}`;
      title = `Vet Consultation Confirmed`;
      content = `
        <p>Your veterinary consultation for <strong>${data.petName || "your pet"}</strong> has been confirmed and scheduled with Dr. ${data.vetName || "our verified veterinary specialist"}.</p>
        ${renderAppointmentDetailsHtml(data)}
      `;
      text = `Appointment confirmed with Dr. ${data.vetName || "Veterinarian"} for ${data.petName} on ${data.date} at ${data.time}. Room: ${BASE_URL}${data.route || "/myappointments"}`;
      ctaText = "Join Video Consultation Room";
      ctaUrl = `${BASE_URL}${data.route || "/myappointments"}`;
      break;

    case NOTIFICATION_EVENTS.PRESCRIPTION_AVAILABLE:
    case "PRESCRIPTION_READY":
      subject = `💊 OSCPETS — Medical Prescription from Dr. ${data.vetName || "Veterinarian"}`;
      title = `Medical Prescription is Ready`;
      content = `
        <p>Dr. ${data.vetName || "your veterinarian"} has completed the clinical review and uploaded the official medical prescription for <strong>${data.petName || "your pet"}</strong>.</p>
        <div style="background-color: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 16px; padding: 18px; margin: 16px 0;">
          <table width="100%" style="font-size: 13px;">
            <tr>
              <td style="color: #166534; padding: 4px 0;">Veterinarian:</td>
              <td align="right" style="font-weight: 700; color: #166534;">Dr. ${data.vetName || "Veterinarian"}</td>
            </tr>
            <tr>
              <td style="color: #166534; padding: 4px 0;">Pet Name:</td>
              <td align="right" style="font-weight: 700; color: #166534;">${data.petName || "Your Pet"}</td>
            </tr>
            <tr>
              <td style="color: #166534; padding: 4px 0;">Prescription Status:</td>
              <td align="right" style="font-weight: 800; color: #16A34A;">Available Online</td>
            </tr>
          </table>
        </div>
        <p style="font-size: 13px; color: #64748B;">You can view medication dosages, timing instructions, and print or download the official prescription PDF directly in your account.</p>
      `;
      text = `Prescription available from Dr. ${data.vetName} for ${data.petName}. View at ${BASE_URL}/myappointments`;
      ctaText = "View & Download Prescription";
      ctaUrl = `${BASE_URL}/myappointments`;
      break;

    case NOTIFICATION_EVENTS.DELIVERY_ASSIGNED:
      subject = `🛵 OSCPETS — Delivery Assigned for Order #${orderNum}`;
      title = `Delivery Partner Assigned`;
      content = `
        <p>Delivery partner <strong>${data.agentName || "Courier Specialist"}</strong> has been assigned to pick up and deliver your order <strong>#${orderNum}</strong>.</p>
        ${renderOrderItemsHtml(data.items, totalAmt, payMethod, data.shippingAddress)}
      `;
      text = `Delivery partner assigned for order #${orderNum}. Track at ${BASE_URL}/myorders`;
      ctaText = "Track Delivery";
      ctaUrl = `${BASE_URL}/myorders`;
      break;

    case NOTIFICATION_EVENTS.EARNINGS_ADDED:
    case NOTIFICATION_EVENTS.SETTLEMENT_COMPLETED:
      subject = `💰 OSCPETS — Provider Payout / Settlement (₹${(totalAmt || 0).toLocaleString()})`;
      title = `Provider Settlement Update`;
      content = `
        <p>A payout credit of <strong>₹${(totalAmt || 0).toLocaleString()}</strong> has been credited to your provider ledger balance.</p>
      `;
      text = `Provider payout update of ₹${totalAmt || 0}. Check ledger at ${BASE_URL}/vendor/dashboard`;
      ctaText = "View Provider Ledger";
      ctaUrl = `${BASE_URL}/vendor/dashboard`;
      break;

    default:
      subject = `🐾 OSCPETS — ${data.title || "New Notification"}`;
      title = data.title || "OSCPETS Update";
      content = `<p>${data.message || "You have a new update in your OSCPETS account."}</p>`;
      text = `${data.title || "Notification"}: ${data.message || ""}`;
      ctaText = "Open OSCPETS";
      ctaUrl = data.route ? `${BASE_URL}${data.route}` : `${BASE_URL}/myorders`;
      break;
  }

  const html = renderBaseLayout({
    title,
    preheader: subject,
    content,
    ctaText,
    ctaUrl,
    recipientName,
  });

  return {
    subject,
    html,
    text,
  };
};

module.exports = {
  renderBaseLayout,
  renderOrderItemsHtml,
  renderAppointmentDetailsHtml,
  formatEmailTemplate,
};

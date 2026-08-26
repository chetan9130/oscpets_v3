/**
 * OSCPETS V2 — Dedicated Nodemailer Email Service
 * Supports Amazon SES, SendGrid, Mailgun, Postmark, and any transactional SMTP provider.
 */

const { createTransporter } = require("../../config/mail");
const { formatEmailTemplate } = require("./templates/email-templates");

let transporterInstance = null;

const getTransporter = () => {
  if (!transporterInstance) {
    transporterInstance = createTransporter();
  }
  return transporterInstance;
};

/**
 * Validate email address format
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * Send raw email with Nodemailer
 */
const sendEmail = async ({
  to,
  subject,
  html,
  text,
  replyTo = process.env.MAIL_REPLY_TO || undefined,
  attachments = [],
}) => {
  if (!to || !isValidEmail(to)) {
    console.warn(`⚠️ Invalid or missing recipient email address: '${to}'`);
    return { success: false, reason: "INVALID_EMAIL" };
  }

  const enabled = process.env.EMAIL_NOTIFICATIONS_ENABLED !== "false";
  if (!enabled) {
    console.log(`ℹ️ Email notifications globally disabled via EMAIL_NOTIFICATIONS_ENABLED=false.`);
    return { success: true, skipped: true };
  }

  const from = process.env.MAIL_FROM || "OSCPETS <noreply@oscpets.com>";
  const transporter = getTransporter();

  if (!transporter) {
    console.log(`📧 [Simulated Email Dispatch] (SMTP not configured in environment):`);
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${subject}`);
    return {
      success: true,
      simulated: true,
      to,
      subject,
    };
  }

  const mailOptions = {
    from,
    to: to.trim().toLowerCase(),
    subject,
    html,
    text: text || html.replace(/<[^>]*>?/gm, " ").trim(),
    replyTo,
    attachments,
  };

  // Safe execution with 1 retry for transient network hiccups
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const info = await transporter.sendMail(mailOptions);
      console.log(`📧 Email sent successfully to ${to} (MessageId: ${info.messageId || "sent"})`);
      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error) {
      console.warn(`⚠️ SMTP error (attempt ${attempt}/2) sending to ${to}:`, error.message);
      if (attempt === 2) {
        return {
          success: false,
          error: error.message,
        };
      }
      // Wait 1 second before retry
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return { success: false, error: "SMTP_FAILURE" };
};

/**
 * Send templated transactional email by event type
 */
const sendTemplateEmail = async ({
  to,
  eventType,
  data = {},
  recipientName = "",
}) => {
  try {
    const { subject, html, text } = formatEmailTemplate(eventType, data, recipientName);
    return await sendEmail({
      to,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error("⚠️ Error rendering/sending template email:", err.message);
    return { success: false, error: err.message };
  }
};

module.exports = {
  sendEmail,
  sendTemplateEmail,
  isValidEmail,
};

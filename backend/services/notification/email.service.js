/**
 * OSCPETS V2 — Unified Transactional Email Service
 * 
 * Delegates to pluggable transport architecture (HTTPS API for Render / SMTP for local development)
 */

const emailTransport = require("./transports/email-transport.service");
const { formatEmailTemplate } = require("./templates/email-templates");

const emailService = {
  /**
   * Universal email sending interface
   */
  async send({
    to,
    subject,
    html,
    text,
    from,
    replyTo,
    attachments = [],
  }) {
    return await emailTransport.send({
      to,
      subject,
      html,
      text,
      from,
      replyTo,
      attachments,
    });
  },

  /**
   * Backwards-compatible sendEmail alias
   */
  async sendEmail(params) {
    return await this.send(params);
  },

  /**
   * Send templated transactional email by event type
   */
  async sendTemplateEmail({
    to,
    eventType,
    data = {},
    recipientName = "",
  }) {
    try {
      const { subject, html, text } = formatEmailTemplate(eventType, data, recipientName);
      return await this.send({
        to,
        subject,
        html,
        text,
      });
    } catch (err) {
      console.error("⚠️ Error rendering/sending template email:", err.message);
      return { success: false, emailStatus: "FAILED", error: err.message };
    }
  },

  /**
   * Validate email format helper
   */
  isValidEmail(email) {
    if (!email || typeof email !== "string") return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  },
};

module.exports = emailService;

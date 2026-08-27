/**
 * OSCPETS V2 — Pluggable Email Transport Architecture
 * 
 * Supports:
 * 1. HTTP/API Transport (Resend, Brevo REST API, SendGrid, Generic HTTPS API) — Render Free compatible (Ports 25/465/587 bypassed)
 * 2. SMTP Transport (Nodemailer) — For local development / dedicated VPS where SMTP is open
 * 3. Simulated Transport — Safe fallback for offline development & unit tests
 */

const axios = require("axios");
const { createTransporter } = require("../../../config/mail");

/**
 * Validate email address format
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * Mask email for privacy in logs
 */
const maskEmail = (email) => {
  if (!email || typeof email !== "string") return "[invalid]";
  const parts = email.split("@");
  if (parts.length !== 2) return email.slice(0, 3) + "...";
  const name = parts[0];
  const domain = parts[1];
  const maskedName = name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : name[0] + "*";
  return `${maskedName}@${domain}`;
};

/**
 * Normalizes and validates sender address into standard RFC 5322 format:
 * `Name <email@domain.com>` or `email@domain.com`
 */
const formatSenderAddress = (rawFrom, defaultName = "OSCPETS") => {
  let sender = (rawFrom || process.env.MAIL_FROM || process.env.RESEND_FROM || process.env.EMAIL_FROM || "").trim();

  // Strip enclosing quotes if present (e.g. '"OSCPETS <noreply@oscpets.com>"' -> 'OSCPETS <noreply@oscpets.com>')
  if ((sender.startsWith('"') && sender.endsWith('"')) || (sender.startsWith("'") && sender.endsWith("'"))) {
    sender = sender.slice(1, -1).trim();
  }

  // If no sender configured, default to safe Resend development sender or fallback
  if (!sender) {
    sender = "onboarding@resend.dev";
  }

  // Check if format is `Name <email@domain.com>`
  const bracketMatch = sender.match(/^([^<]*?)<([^>]+)>$/);
  if (bracketMatch) {
    const name = bracketMatch[1].trim().replace(/^["']|["']$/g, "").trim() || defaultName;
    const email = bracketMatch[2].trim().toLowerCase();

    if (!isValidEmail(email)) {
      throw new Error(`Invalid MAIL_FROM configuration: '${email}' is not a valid email address`);
    }

    return name ? `${name} <${email}>` : email;
  }

  // Plain email format `email@domain.com`
  const cleanEmail = sender.replace(/^["']|["']$/g, "").trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    throw new Error(`Invalid MAIL_FROM configuration: '${sender}' is not a valid email address`);
  }

  const name = (process.env.EMAIL_FROM_NAME || defaultName || "OSCPETS").trim();
  return name ? `${name} <${cleanEmail}>` : cleanEmail;
};

/**
 * 1. HTTPS / REST API Email Transport
 * Uses outbound HTTPS (port 443) which works reliably on Render Free, Vercel, AWS Lambda, etc.
 */
class HttpApiEmailTransport {
  constructor(config = {}) {
    this.provider = (config.provider || process.env.EMAIL_API_PROVIDER || process.env.EMAIL_PROVIDER || "api").toLowerCase();
    this.apiKey = config.apiKey || process.env.EMAIL_API_KEY || process.env.RESEND_API_KEY || process.env.BREVO_API_KEY || process.env.SENDGRID_API_KEY || "";
    this.fromEmail = config.fromEmail || process.env.EMAIL_FROM || process.env.MAIL_FROM || "";
    this.fromName = config.fromName || process.env.EMAIL_FROM_NAME || "OSCPETS";
    this.apiUrl = config.apiUrl || process.env.EMAIL_API_URL || "";
  }

  isConfigured() {
    return Boolean(this.apiKey || this.apiUrl);
  }

  async send({ to, subject, html, text, from, replyTo }) {
    const fromFormatted = formatSenderAddress(from || this.fromEmail, this.fromName);
    const plainText = text || (html ? html.replace(/<[^>]*>?/gm, " ").trim() : "");

    // 1. Resend API (https://api.resend.com/emails)
    if (this.provider === "resend" || (!this.apiUrl && this.apiKey && this.apiKey.startsWith("re_"))) {
      return this._sendWithResend({ to, subject, html, text: plainText, from: fromFormatted, replyTo });
    }

    // 2. Brevo / Sendinblue REST API (https://api.brevo.com/v3/smtp/email)
    if (this.provider === "brevo" || this.provider === "sendinblue" || (!this.apiUrl && this.apiKey && this.apiKey.startsWith("xkeysib-"))) {
      const senderMatch = fromFormatted.match(/^(.*?)\s*<([^>]+)>$/) || [null, this.fromName, fromFormatted];
      const senderName = senderMatch[1] || this.fromName;
      const senderEmail = senderMatch[2] || fromFormatted;
      return this._sendWithBrevo({ to, subject, html, text: plainText, senderEmail, senderName, replyTo });
    }

    // 3. SendGrid REST API (https://api.sendgrid.com/v3/mail/send)
    if (this.provider === "sendgrid" || (!this.apiUrl && this.apiKey && this.apiKey.startsWith("SG."))) {
      const senderMatch = fromFormatted.match(/^(.*?)\s*<([^>]+)>$/) || [null, this.fromName, fromFormatted];
      const senderName = senderMatch[1] || this.fromName;
      const senderEmail = senderMatch[2] || fromFormatted;
      return this._sendWithSendGrid({ to, subject, html, text: plainText, senderEmail, senderName, replyTo });
    }

    // 4. Generic / Custom HTTP Email API Endpoint
    if (this.apiUrl) {
      return this._sendWithGenericApi({ to, subject, html, text: plainText, from: fromFormatted, replyTo });
    }

    // 5. Default Fallback HTTP dispatch if API key is provided
    if (this.apiKey) {
      return this._sendWithResend({ to, subject, html, text: plainText, from: fromFormatted, replyTo });
    }

    throw new Error("HTTP Email API key or endpoint not configured (set EMAIL_API_KEY or RESEND_API_KEY or BREVO_API_KEY)");
  }

  async _sendWithResend({ to, subject, html, text, from, replyTo }) {
    try {
      const validFrom = formatSenderAddress(from || process.env.MAIL_FROM || process.env.RESEND_FROM, this.fromName);

      if (!validFrom || !validFrom.includes("@")) {
        throw new Error("Invalid MAIL_FROM configuration");
      }

      const recipient = Array.isArray(to) ? to.map((e) => e.trim().toLowerCase()) : [to.trim().toLowerCase()];

      const payload = {
        from: validFrom,
        to: recipient,
        subject: subject ? subject.trim() : "OSCPETS Notification",
        html: html || `<p>${text || "Notification from OSCPETS"}</p>`,
      };

      if (text) {
        payload.text = text.trim();
      }
      if (replyTo) {
        payload.reply_to = replyTo.trim();
      }

      const response = await axios.post(
        "https://api.resend.com/emails",
        payload,
        {
          headers: {
            Authorization: `Bearer ${this.apiKey.trim()}`,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      return {
        success: true,
        provider: "resend",
        messageId: response.data?.id || `resend_${Date.now()}`,
      };
    } catch (error) {
      const resendError = {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        name: error.response?.data?.name || error.name,
      };

      console.error("❌ Resend email failed:", resendError);
      throw new Error(resendError.message);
    }
  }

  async _sendWithBrevo({ to, subject, html, text, senderEmail, senderName, replyTo }) {
    const response = await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
        replyTo: replyTo ? { email: replyTo } : undefined,
      },
      {
        headers: {
          "api-key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 10000,
      }
    );

    return {
      success: true,
      provider: "brevo",
      messageId: response.data?.messageId || `brevo_${Date.now()}`,
    };
  }

  async _sendWithSendGrid({ to, subject, html, text, senderEmail, senderName, replyTo }) {
    const response = await axios.post(
      "https://api.sendgrid.com/v3/mail/send",
      {
        personalizations: [{ to: [{ email: to }] }],
        from: { email: senderEmail, name: senderName },
        reply_to: replyTo ? { email: replyTo } : undefined,
        subject,
        content: [
          { type: "text/plain", value: text || " " },
          { type: "text/html", value: html },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    return {
      success: true,
      provider: "sendgrid",
      messageId: response.headers["x-message-id"] || `sendgrid_${Date.now()}`,
    };
  }

  async _sendWithGenericApi({ to, subject, html, text, from, replyTo }) {
    const headers = { "Content-Type": "application/json" };
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
      headers["x-api-key"] = this.apiKey;
    }

    const response = await axios.post(
      this.apiUrl,
      {
        to,
        from,
        subject,
        html,
        text,
        replyTo,
      },
      { headers, timeout: 10000 }
    );

    return {
      success: true,
      provider: "http_api",
      messageId: response.data?.id || response.data?.messageId || `api_${Date.now()}`,
    };
  }
}

/**
 * 2. SMTP Transport (Nodemailer)
 * Used in local development or hosting with open SMTP ports
 */
class SmtpEmailTransport {
  constructor() {
    this.transporter = null;
  }

  getTransporter() {
    if (!this.transporter) {
      this.transporter = createTransporter();
    }
    return this.transporter;
  }

  isConfigured() {
    return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  }

  async send({ to, subject, html, text, from, replyTo, attachments }) {
    const transporter = this.getTransporter();
    if (!transporter) {
      throw new Error("SMTP credentials (SMTP_USER / SMTP_PASS) not configured");
    }

    const fromFormatted = formatSenderAddress(from || process.env.MAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@oscpets.com");
    const mailOptions = {
      from: fromFormatted,
      to: to.trim().toLowerCase(),
      subject,
      html,
      text: text || (html ? html.replace(/<[^>]*>?/gm, " ").trim() : ""),
      replyTo,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);
    return {
      success: true,
      provider: "smtp",
      messageId: info.messageId || `smtp_${Date.now()}`,
    };
  }
}

/**
 * 3. Simulated Transport
 * Safe development fallback when no API key or SMTP is configured
 */
class SimulatedEmailTransport {
  async send({ to, subject }) {
    return {
      success: true,
      provider: "simulated",
      simulated: true,
      messageId: `sim_${Date.now()}`,
      to: maskEmail(to),
      subject,
    };
  }
}

/**
 * Main Email Transport Manager
 */
class EmailTransportManager {
  constructor() {
    this.httpTransport = new HttpApiEmailTransport();
    this.smtpTransport = new SmtpEmailTransport();
    this.simulatedTransport = new SimulatedEmailTransport();
  }

  /**
   * Determine the active provider strategy based on environment
   */
  resolveActiveTransport() {
    const providerConfig = (process.env.EMAIL_PROVIDER || "").toLowerCase().trim();
    const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

    // 1. Explicit API / HTTPS configuration
    if (["api", "resend", "brevo", "sendgrid", "mailgun", "http"].includes(providerConfig)) {
      if (this.httpTransport.isConfigured()) {
        return { transport: this.httpTransport, name: `HTTP_API (${this.httpTransport.provider})` };
      }
      return { transport: this.simulatedTransport, name: "SIMULATED (API key missing)" };
    }

    // 2. Explicit SMTP configuration
    if (providerConfig === "smtp") {
      // In Render production, warn if attempting SMTP since Render Free blocks outbound SMTP
      if (isProduction && !process.env.ALLOW_PRODUCTION_SMTP) {
        console.warn("⚠️ Warning: EMAIL_PROVIDER=smtp detected in production. If hosted on Render Free, ports 25/465/587 are blocked. Set EMAIL_PROVIDER=api with EMAIL_API_KEY instead.");
      }
      if (this.smtpTransport.isConfigured()) {
        return { transport: this.smtpTransport, name: "SMTP" };
      }
      return { transport: this.simulatedTransport, name: "SIMULATED (SMTP credentials missing)" };
    }

    // 3. Auto-detection:
    // If HTTP API key is present -> use HTTP API
    if (this.httpTransport.isConfigured()) {
      return { transport: this.httpTransport, name: `HTTP_API (${this.httpTransport.provider})` };
    }

    // If in development and SMTP credentials present -> use SMTP
    if (!isProduction && this.smtpTransport.isConfigured()) {
      return { transport: this.smtpTransport, name: "SMTP" };
    }

    // Default fallback -> Simulated
    return { transport: this.simulatedTransport, name: "SIMULATED" };
  }

  /**
   * Send transactional email through active transport
   */
  async send({ to, subject, html, text, from, replyTo, attachments = [] }) {
    if (!to || !isValidEmail(to)) {
      console.warn(`⚠️ Invalid recipient email address: '${maskEmail(to)}'`);
      return { success: false, reason: "INVALID_EMAIL", emailStatus: "FAILED" };
    }

    const enabled = process.env.EMAIL_NOTIFICATIONS_ENABLED !== "false";
    if (!enabled) {
      console.log(`ℹ️ Email notifications disabled via EMAIL_NOTIFICATIONS_ENABLED=false.`);
      return { success: true, skipped: true, emailStatus: "SKIPPED" };
    }

    const { transport, name } = this.resolveActiveTransport();

    try {
      const result = await transport.send({ to, subject, html, text, from, replyTo, attachments });
      
      if (result.simulated) {
        console.log(`📧 [Simulated Email Dispatch] (${name})`);
        console.log(`   To: ${maskEmail(to)}`);
        console.log(`   Subject: ${subject}`);
      } else {
        console.log(`📧 Email sent successfully (${name}) to ${maskEmail(to)} [ID: ${result.messageId}]`);
      }

      return {
        success: true,
        emailStatus: result.simulated ? "SKIPPED" : "SENT",
        messageId: result.messageId,
        provider: result.provider,
      };
    } catch (error) {
      console.warn(`⚠️ Email dispatch failed (${name}) for ${maskEmail(to)}:`, error.message);
      return {
        success: false,
        emailStatus: "FAILED",
        error: error.message,
      };
    }
  }
}

module.exports = new EmailTransportManager();

const nodemailer = require("nodemailer");

let hasLoggedSmtpWarning = false;

const createTransporter = () => {
  const host = process.env.SMTP_HOST || "smtp-relay.brevo.com";
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    if (!hasLoggedSmtpWarning) {
      console.log("ℹ️ SMTP_USER / SMTP_PASS not set in .env. Email dispatch running in development fallback mode.");
      hasLoggedSmtpWarning = true;
    }
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

module.exports = { createTransporter };

const { createTransporter } = require("../config/mail");
const { getOTPEmailTemplate } = require("./emailTemplates");

/**
 * Sends an HTML email via Brevo SMTP or logs gracefully to console in development.
 * @param {string} to Recipient email address
 * @param {string} subject Email subject
 * @param {string} html HTML content
 * @returns {Promise<boolean>}
 */
const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = createTransporter();

    if (!transporter) {
      console.log("==========================================");
      console.log(`✉️ [EMAIL FALLBACK / DEV MODE]`);
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`HTML Body Content Sent`);
      console.log("==========================================");
      return true;
    }

    const from = process.env.EMAIL_FROM || "OSCPETS Verification <no-reply@oscpets.com>";

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.log(`✅ Email sent successfully to ${to}. MessageId: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send email to ${to}:`, error.message);
    // Print OTP fallback to console if email sending fails so user/developer is never blocked
    return false;
  }
};

/**
 * Sends OTP Email specifically
 */
const sendOTPEmail = async (to, name, otp, purpose = "verification") => {
  const subject = purpose === "reset" ? "Reset Your Password - OSCPETS" : "Verify Your Email - OSCPETS";
  const html = getOTPEmailTemplate(name, otp, purpose);

  // Always log OTP to backend console for developer visibility
  console.log(`🔑 [SECURITY LOG] OTP generated for ${to} (${purpose}): ${otp}`);

  return await sendEmail({ to, subject, html });
};

module.exports = { sendEmail, sendOTPEmail };

/**
 * Generates responsive HTML email templates for OSCPETS.
 */

const getOTPEmailTemplate = (name, otp, purpose = "verification") => {
  const title = purpose === "reset" ? "Reset Your Password" : "Verify Your Email Address";
  const actionText = purpose === "reset"
    ? "Use the verification code below to reset your OSCPETS account password."
    : "Thank you for joining OSCPETS! Use the verification code below to complete your email verification.";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | OSCPETS</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f4f7fb;
      margin: 0;
      padding: 0;
      color: #1e293b;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background: #ffffff;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(59, 130, 246, 0.08);
      border: 1px solid #e2e8f0;
    }
    .header {
      background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%);
      padding: 36px 20px;
      text-align: center;
    }
    .header img {
      max-height: 48px;
      margin-bottom: 8px;
    }
    .header h1 {
      color: #ffffff;
      margin: 0;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }
    .content {
      padding: 40px 32px;
    }
    .greeting {
      font-size: 18px;
      font-weight: 600;
      color: #0f172a;
      margin-bottom: 16px;
    }
    .message {
      font-size: 15px;
      line-height: 1.6;
      color: #475569;
      margin-bottom: 28px;
    }
    .otp-box {
      background: #eff6ff;
      border: 2px dashed #3b82f6;
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      margin-bottom: 28px;
    }
    .otp-code {
      font-size: 38px;
      font-weight: 800;
      letter-spacing: 10px;
      color: #1d4ed8;
      margin: 0;
      font-family: monospace;
    }
    .expiry {
      font-size: 13px;
      color: #64748b;
      margin-top: 8px;
      font-weight: 500;
    }
    .security-note {
      background: #fffbeb;
      border-left: 4px solid #f59e0b;
      padding: 14px 16px;
      border-radius: 8px;
      font-size: 13px;
      color: #92400e;
      line-height: 1.5;
      margin-bottom: 28px;
    }
    .footer {
      background-color: #f8fafc;
      padding: 24px 32px;
      text-align: center;
      border-top: 1px solid #f1f5f9;
      font-size: 12px;
      color: #94a3b8;
    }
    .footer a {
      color: #2563eb;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>OSCPETS 🐾</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello, ${name || "Pet Lover"}! 👋</div>
      <div class="message">${actionText}</div>

      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱️ This code will expire in <strong>5 minutes</strong>.</div>
      </div>

      <div class="security-note">
        <strong>🔒 Security Notice:</strong> Never share this OTP code with anyone, including OSCPETS staff. We will never ask for your verification code.
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} OSCPETS Platform. All rights reserved.</p>
      <p>Care and love for your pets, all in one place 🐶🐱</p>
    </div>
  </div>
</body>
</html>
  `;
};

module.exports = { getOTPEmailTemplate };

# OSCPETS V2 — Fix Render Notification Delivery

The deployed OSCPETS backend on Render currently shows:

```text
📱 Registered active push tokens: 0

⚠️ Email Notification dispatch failed:
connect ENETUNREACH 2607:f8b0:4004:c17::6c:587
```

The application is deployed on a Render Free web service.

Fix the notification architecture without breaking existing functionality.

---

# ISSUE 1 — SMTP ON RENDER FREE

The current Nodemailer configuration attempts:

```text
smtp.gmail.com:587
```

Render Free blocks outbound SMTP traffic on ports:

```text
25
465
587
```

Do NOT attempt to solve this by repeatedly changing Gmail SMTP settings.

Do NOT disable TLS.

Do NOT disable certificate validation.

Do NOT hard-code an IPv4 address.

Instead, make the email system support an HTTPS-based transactional email provider.

---

# 1. EMAIL PROVIDER ABSTRACTION

Refactor the existing email notification service so that the notification system has an abstraction such as:

```text
email.service
    │
    ├── SMTP transport
    │
    └── HTTP/API transport
```

The notification service should not care which provider is being used.

Example:

```js
await emailService.send({
  to,
  subject,
  html,
  text,
});
```

---

# 2. USE EMAIL API ON RENDER

Add support for a transactional email provider that uses HTTPS instead of SMTP.

Prefer a provider with an HTTP API suitable for development/testing.

Make the provider configurable:

```env
EMAIL_PROVIDER=api
```

Do not hard-code provider-specific credentials.

Use environment variables.

Example:

```env
EMAIL_PROVIDER=api
EMAIL_API_KEY=
EMAIL_FROM=
EMAIL_FROM_NAME=OSCPETS
```

If the chosen provider requires a different variable name, follow its official API requirements.

---

# 3. KEEP SMTP FOR LOCAL DEVELOPMENT

Preserve the existing Nodemailer implementation for local development if useful.

Example:

```env
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

But when deployed to Render:

```env
EMAIL_PROVIDER=api
```

The production Render service must not attempt Gmail SMTP.

---

# 4. ENVIRONMENT-AWARE CONFIGURATION

Local:

```text
NODE_ENV=development
EMAIL_PROVIDER=smtp
```

Render:

```text
NODE_ENV=production
EMAIL_PROVIDER=api
```

Do not automatically assume that every production environment supports SMTP.

---

# 5. EMAIL DELIVERY STATUS

The notification system should track:

```text
emailStatus
```

with states such as:

```text
PENDING
SENT
FAILED
SKIPPED
```

Example:

```json
{
  "emailStatus": "SENT"
}
```

If email fails:

```json
{
  "emailStatus": "FAILED"
}
```

Store an appropriate error message without exposing credentials.

---

# 6. EMAIL MUST NOT BREAK BUSINESS OPERATIONS

If:

```text
Order created
```

and email fails:

```text
Order = SUCCESS
Email = FAILED
```

Do NOT roll back the order.

Same for:

```text
Payment
Appointment
Delivery
Adoption
Breeding
Settlement
```

Notification failures must remain non-fatal.

---

# ISSUE 2 — ZERO PUSH TOKENS

Current log:

```text
📱 Registered active push tokens: 0
```

for:

```text
userId:
6a4613e8944e6cd32c1ced5d
```

This means the backend has no active device/browser token for this user.

Do not insert a fake token.

Trace and fix the actual token registration flow.

---

# 7. MOBILE TOKEN REGISTRATION

Inspect the existing Expo notification implementation.

After login:

```text
User Login
 ↓
Request Notification Permission
 ↓
Get Expo/FCM Push Token
 ↓
POST /api/notifications/register-device
 ↓
Backend identifies authenticated user
 ↓
Store DeviceToken
```

Verify that the mobile application actually calls the registration endpoint.

---

# 8. WEB TOKEN REGISTRATION

Inspect the existing Firebase Web Messaging implementation.

After web login:

```text
User Login
 ↓
Notification Permission
 ↓
Firebase getToken()
 ↓
POST /api/notifications/register-device
 ↓
Backend stores token
```

Verify:

* Firebase web app is configured.
* VAPID key is configured.
* Messaging service worker exists.
* Browser notification permission is granted.
* Token registration succeeds.

---

# 9. DEVICE TOKEN MODEL

Inspect the existing DeviceToken model.

It should support:

```text
userId
token
platform
provider
deviceId
isActive
lastUsedAt
createdAt
updatedAt
```

A user may have multiple active devices.

Do not overwrite an existing device token unnecessarily.

---

# 10. REGISTER DEVICE API

Inspect the existing:

```text
POST /api/notifications/register-device
```

If missing, implement it.

The user ID must come from authentication.

Never trust:

```json
{
  "userId": "some-other-user"
}
```

sent by the client.

The backend should use the authenticated user ID.

---

# 11. TOKEN REGISTRATION LOGGING

Add safe logs:

```text
🔔 Device registration
👤 User: USER_ID
📱 Platform: android
🔑 Provider: expo
✅ Token registered
```

Do not print the complete push token.

---

# 12. ORDER / APPOINTMENT NOTIFICATION

After fixing token registration, test:

```text
APPOINTMENT_BOOKED
```

Expected:

```text
🔔 Notification request
👤 Recipient: USER_ID
📋 Type: APPOINTMENT_BOOKED
📱 Registered active push tokens: 1
```

Then:

```text
📱 Push notification sent
```

and the user's device should receive:

```text
🩺 Appointment Confirmed

Your appointment with Dr. Ashish Anand for Moti is booked for 8/28/2026 at 13:00.
```

---

# 13. EMAIL TEST

After switching Render to the HTTP email API:

Create an appointment and verify:

```text
📧 Email sent successfully
```

Then verify the recipient inbox.

Do not use SMTP port 587 from the Render Free service.

---

# 14. FINAL ARCHITECTURE

The final notification architecture should be:

```text
                    OSCPETS EVENT
                         │
                         ▼
                Notification Service
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
     Firebase         Firebase         Email API
        │                │                │
        ▼                ▼                ▼
     Mobile            Web              Email
       📱               🌐                📧
                         │
                         ▼
                    MongoDB History
```

Keep WebSocket support for real-time in-app notifications.

---

# 15. TEST ALL CHANNELS

Test:

```text
✓ ORDER_PLACED
✓ PAYMENT_SUCCESS
✓ APPOINTMENT_BOOKED
✓ APPOINTMENT_CONFIRMED
✓ DELIVERY_ASSIGNED
✓ ORDER_DELIVERED
✓ REFUND_COMPLETED
```

For every event verify:

```text
✓ MongoDB notification created
✓ Mobile push where token exists
✓ Web push where token exists
✓ Email sent where enabled
✓ WebSocket update where applicable
```

---

# 16. FINAL REPORT

Report:

1. Root cause of Render email failure.
2. Email API provider selected.
3. Files changed.
4. New environment variables.
5. How local SMTP still works, if retained.
6. Why push token count was zero.
7. How mobile token registration was fixed.
8. How web token registration was fixed.
9. Tests performed.
10. Exact Render environment variables that need to be configured.

Never expose API keys, SMTP passwords, Firebase private keys, or push tokens.

Do not claim email or push is working until an actual delivery test succeeds.

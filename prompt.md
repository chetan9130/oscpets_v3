Fix these two issues in the deployed OSCPETS backend.

## Issue 1 — Render Express Proxy

Render is sending `X-Forwarded-For`, and `express-rate-limit` is throwing:

```text
ERR_ERL_UNEXPECTED_X_FORWARDED_FOR
```

Configure Express correctly for Render.

Find the main Express application entry point and add:

```js
app.set("trust proxy", 1);
```

This must be configured before `express-rate-limit` middleware is initialized/used.

Do not use:

```js
app.set("trust proxy", true);
```

unless the existing architecture specifically requires it.

Preserve the existing rate-limit configuration.

After the change, verify that requests through Render no longer produce:

```text
ERR_ERL_UNEXPECTED_X_FORWARDED_FOR
```

---

# Issue 2 — Push Tokens = 0

The current production log says:

```text
📱 Registered active push tokens: 0
```

for:

```text
userId:
6a4613e8944e6cd32c1ced5d
```

Inspect the existing OSCPETS notification implementation.

Find:

```text
DeviceToken model
push notification service
register-device API
mobile notification initialization
web Firebase messaging initialization
authentication flow
```

Determine why the authenticated user's device/browser token is not being registered.

Do NOT manually insert a fake token into MongoDB.

Fix the actual registration flow:

```text
Login
 ↓
Request notification permission
 ↓
Get Expo/FCM token
 ↓
POST /api/notifications/register-device
 ↓
Backend identifies authenticated user
 ↓
Save/update DeviceToken
 ↓
isActive = true
 ↓
Notification service can find token
```

Support:

```text
Android
iOS
Web
```

where supported by the current Expo/Firebase architecture.

---

# DeviceToken requirements

Inspect the existing model before modifying it.

It should support fields similar to:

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

Do not overwrite one user's token when another device logs in.

Allow one user to have multiple active devices.

---

# Registration API

Inspect the existing endpoint.

If one does not exist, create:

```text
POST /api/notifications/register-device
```

Require authentication.

The `userId` must come from the authenticated user/session.

Never trust a client-provided userId.

Example request:

```json
{
  "token": "DEVICE_TOKEN",
  "platform": "android",
  "provider": "expo"
}
```

Adapt the payload to the existing notification architecture.

---

# Add useful production logging

After successful registration:

```text
🔔 Device token registered
   👤 User: USER_ID
   📱 Platform: android
   🔑 Provider: expo
```

Do not print the complete token.

When the notification service sends an order notification, it should eventually show:

```text
📱 Registered active push tokens: 1
```

or more if the user has multiple devices.

---

# Order notification test

After fixing the registration flow:

1. Log into OSCPETS mobile.
2. Grant notification permission.
3. Verify the device token is registered.
4. Create an order.
5. Verify backend logs show an active token.
6. Verify the phone receives:

```text
🛒 Order Placed Successfully

Your order #OSC... has been placed.
```

Also test web notification registration separately.

---

# Do not break existing systems

Preserve:

* Authentication
* JWT/session
* Firebase
* Expo
* Web notifications
* Nodemailer
* Razorpay
* Orders
* Rate limiting
* WebSockets

Do not rewrite the notification architecture unnecessarily.

---

# Final verification

Confirm both issues are fixed:

```text
✓ Render X-Forwarded-For error fixed
✓ Rate limiting works
✓ Device token registration works
✓ Mobile token stored
✓ Web token stored where applicable
✓ Notification service finds active tokens
✓ ORDER_PLACED push notification works
✓ Payment notifications continue working
✓ Email notifications continue working
```

Report the exact files changed and explain why the previous push-token count was `0`.

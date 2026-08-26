# OSCPETS V2 — Firebase Push Notifications for Web + Expo Mobile

Implement a complete, centralized **Firebase push notification system** for the existing OSCPETS v2 monorepo.

The system must send notifications to:

1. 🌐 React/Vite Web App
2. 📱 Expo React Native Mobile App

Use **Firebase Cloud Messaging (FCM)** as the push notification infrastructure and **Firebase Admin SDK** on the Node.js backend.

Do not create separate notification logic for every module.

---

# 1. FIRST — INSPECT THE EXISTING PROJECT

Before modifying anything, inspect the existing:

```text
backend/
frontend/
mobile/
```

Search for:

```text
notification
notifications
firebase
firebase-admin
expo-notifications
push
FCM
device token
socket
websocket
email
Nodemailer
```

Also inspect:

* User model
* Authentication
* Role system
* Existing notification model
* Existing notification controller
* Existing notification routes
* Existing Firebase configuration
* Existing Expo notification implementation
* Existing WebSocket/Socket.IO implementation
* Existing order events
* Existing appointment events
* Existing payment events
* Existing delivery events

If notification functionality already exists, **extend/refactor it instead of creating duplicate systems**.

---

# 2. TARGET ARCHITECTURE

Implement this architecture:

```text
                         OSCPETS BACKEND
                               │
                      Notification Service
                               │
                       Firebase Admin SDK
                               │
                 ┌─────────────┴─────────────┐
                 ▼                           ▼
          📱 Expo Mobile                🌐 Web App
          FCM / Push                   Firebase FCM
                 │                           │
                 └─────────────┬─────────────┘
                               ▼
                       User Device/Browser
```

The backend should be the source of truth for notification generation.

Business controllers should emit notification events rather than implementing Firebase logic directly.

---

# 3. CENTRAL NOTIFICATION SERVICE

Create or refactor the notification system into something similar to:

```text
backend/services/notification/
├── notification.service.js
├── firebase.service.js
├── notification-events.js
└── notification-templates.js
```

Adapt this to the existing project structure if necessary.

The central service should expose functions similar to:

```text
sendNotification()
sendToUser()
sendToDevices()
sendToRole()
sendMultichannelNotification()
```

Example:

```js
await notificationService.sendToUser({
  userId,
  type: "ORDER_PLACED",
  title: "🛒 Order Placed Successfully",
  message: `Your order #${orderNumber} has been placed.`,
  data: {
    orderId: String(orderId),
  },
});
```

Controllers should NOT directly call Firebase Admin SDK.

---

# 4. FIREBASE ADMIN SDK — BACKEND

Use the existing Firebase Admin configuration if already present.

If not, install/configure:

```bash
npm install firebase-admin
```

Create a secure Firebase Admin configuration.

Use environment variables.

Example:

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Handle the private key correctly when loaded from environment variables, including escaped newlines.

Never expose Firebase Admin credentials to:

```text
frontend
mobile
public Git repository
client-side JavaScript
```

---

# 5. FIREBASE WEB APP

Configure Firebase Cloud Messaging for the React/Vite frontend.

Use the Firebase client SDK.

Install the required Firebase package:

```bash
npm install firebase
```

Create something similar to:

```text
frontend/src/firebase/
├── config.ts
├── messaging.ts
└── firebase-messaging-sw.js
```

Adapt to the existing frontend structure.

The browser should:

1. Initialize Firebase.
2. Request notification permission.
3. Register the Firebase messaging service worker.
4. Obtain the FCM registration token.
5. Send the token to the OSCPETS backend.
6. Listen for foreground messages.
7. Display notifications.
8. Handle notification clicks.
9. Navigate to the relevant OSCPETS page.

Example navigation:

```text
ORDER_PLACED
→ /orders/:orderId

PAYMENT_SUCCESS
→ /payments/:paymentId

APPOINTMENT_CONFIRMED
→ /appointments/:appointmentId

PRESCRIPTION_AVAILABLE
→ /prescriptions/:prescriptionId
```

Do not hard-code routes if equivalent existing routes already exist.

---

# 6. WEB SERVICE WORKER

Create/configure the Firebase Messaging service worker required for background web push.

It must handle:

```text
Background notification
Notification click
Notification data
```

When the user clicks a notification:

```text
Notification
     ↓
Service Worker
     ↓
Open existing OSCPETS tab
     ↓
Navigate to relevant page
```

Avoid opening duplicate tabs unnecessarily.

---

# 7. WEB FCM TOKEN REGISTRATION

After successful authentication on the web:

```text
User Login
   ↓
Request Notification Permission
   ↓
Get FCM Token
   ↓
POST token to backend
```

Create/reuse an API such as:

```text
POST /api/notifications/register-device
```

Payload:

```json
{
  "token": "FCM_TOKEN",
  "platform": "web"
}
```

Do not send Firebase Admin credentials.

---

# 8. EXPO MOBILE NOTIFICATIONS

Inspect the existing Expo setup before modifying it.

Determine whether the project currently uses:

```text
Expo Go
Development Build
EAS Build
Bare React Native
```

Do not add native Firebase packages blindly.

Use the notification approach compatible with the existing Expo architecture.

If the project already uses `expo-notifications`, preserve and extend it.

The mobile app must:

1. Request notification permission.
2. Register for push notifications.
3. Obtain the appropriate device push token.
4. Register the token with the backend.
5. Receive foreground notifications.
6. Receive background notifications.
7. Handle notification taps.
8. Navigate to the correct screen.

---

# 9. MOBILE TOKEN REGISTRATION

After login:

```text
Mobile Login
    ↓
Request Push Permission
    ↓
Get Push/FCM Token
    ↓
Send Token to Backend
```

API:

```text
POST /api/notifications/register-device
```

Payload:

```json
{
  "token": "DEVICE_TOKEN",
  "platform": "android",
  "deviceId": "DEVICE_IDENTIFIER"
}
```

Also support:

```text
ios
android
```

Do not assume one user has only one device.

---

# 10. DEVICE TOKEN MODEL

Create or improve a centralized `DeviceToken` model.

Recommended fields:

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

Example:

```text
userId: USER123
platform: web
provider: firebase
token: FCM_TOKEN
isActive: true
```

A user can have:

```text
Android token
iOS token
Chrome token
Edge token
```

Do not overwrite one token when another device logs in.

Use unique indexes where appropriate.

---

# 11. REMOVE INVALID TOKENS

When Firebase returns token errors such as:

```text
registration-token-not-registered
invalid-registration-token
```

mark the token:

```text
isActive = false
```

Do not repeatedly attempt to send to invalid tokens.

---

# 12. NOTIFICATION MODEL

Create or reuse a `Notification` model.

Recommended fields:

```text
recipientId
recipientRole

type
category

title
message

data

channels

read
readAt

createdAt
updatedAt
```

Example:

```json
{
  "recipientId": "USER123",
  "type": "ORDER_PLACED",
  "category": "ORDER",
  "title": "🛒 Order Placed Successfully",
  "message": "Your order #OSCP-1024 has been placed successfully.",
  "data": {
    "orderId": "ORDER123"
  },
  "channels": {
    "push": true,
    "web": true,
    "email": false
  },
  "read": false
}
```

Every notification must be stored in MongoDB so users can see notification history even if they were offline.

---

# 13. NOTIFICATION EVENT SYSTEM

Create centralized notification event constants.

Examples:

```text
ORDER_PLACED
ORDER_CONFIRMED
ORDER_PACKED
ORDER_SHIPPED
ORDER_OUT_FOR_DELIVERY
ORDER_DELIVERED
ORDER_CANCELLED

PAYMENT_INITIATED
PAYMENT_SUCCESS
PAYMENT_FAILED
REFUND_INITIATED
REFUND_COMPLETED

APPOINTMENT_BOOKED
APPOINTMENT_CONFIRMED
APPOINTMENT_CANCELLED
APPOINTMENT_REMINDER
APPOINTMENT_STARTING

CONSULTATION_READY
CONSULTATION_STARTED
CONSULTATION_COMPLETED
PRESCRIPTION_AVAILABLE

ADOPTION_REQUEST_RECEIVED
ADOPTION_REQUEST_ACCEPTED
ADOPTION_REQUEST_REJECTED

BREEDING_REQUEST_RECEIVED
BREEDING_REQUEST_ACCEPTED

DELIVERY_ASSIGNED
DELIVERY_PICKUP
DELIVERY_OUT_FOR_DELIVERY
DELIVERY_COMPLETED

SETTLEMENT_ELIGIBLE
SETTLEMENT_COMPLETED
SETTLEMENT_FAILED
```

Use constants/enums rather than arbitrary strings throughout controllers.

---

# 14. NOTIFICATION TEMPLATES

Create centralized templates.

Example:

```text
ORDER_PLACED

Title:
🛒 Order Placed Successfully

Message:
Your order #{orderNumber} has been placed successfully.
```

Payment:

```text
PAYMENT_SUCCESS

Title:
💳 Payment Successful

Message:
Your payment of ₹{amount} was successful.
```

Appointment:

```text
APPOINTMENT_CONFIRMED

Title:
🩺 Appointment Confirmed

Message:
Your appointment with Dr. {vetName} is confirmed for {date}.
```

Prescription:

```text
PRESCRIPTION_AVAILABLE

Title:
💊 Prescription Available

Message:
Your prescription from Dr. {vetName} is now available.
```

Delivery:

```text
DELIVERY_ASSIGNED

Title:
🚚 Delivery Assigned

Message:
Your delivery has been assigned to {agentName}.
```

Keep templates in one place.

---

# 15. STORE NOTIFICATIONS

Integrate notifications into the existing store/order flow.

When:

```text
Order created
```

send:

```text
ORDER_PLACED
```

When payment succeeds:

```text
PAYMENT_SUCCESS
```

When vendor accepts/processes:

```text
ORDER_CONFIRMED
```

When packed:

```text
ORDER_PACKED
```

When shipped:

```text
ORDER_SHIPPED
```

When delivery begins:

```text
ORDER_OUT_FOR_DELIVERY
```

When delivered:

```text
ORDER_DELIVERED
```

When cancelled:

```text
ORDER_CANCELLED
```

Notify the appropriate party for each event.

---

# 16. VET NOTIFICATIONS

Integrate into the existing appointment system.

Customer receives:

```text
APPOINTMENT_BOOKED
APPOINTMENT_CONFIRMED
APPOINTMENT_REMINDER
APPOINTMENT_CANCELLED
CONSULTATION_READY
PRESCRIPTION_AVAILABLE
```

Vet receives:

```text
NEW_APPOINTMENT
APPOINTMENT_CANCELLED
APPOINTMENT_REMINDER
```

Do not create duplicate notifications if an event is retried.

---

# 17. VIDEO CONSULTATION

Integrate notifications with the existing WebRTC/Socket system.

Before consultation:

```text
CONSULTATION_READY
```

When consultation starts:

```text
CONSULTATION_STARTED
```

After completion:

```text
CONSULTATION_COMPLETED
```

When prescription is generated:

```text
PRESCRIPTION_AVAILABLE
```

Use push notification as a backup to WebSocket communication.

Do not replace existing real-time WebRTC signaling.

---

# 18. ADOPTION

Implement:

```text
ADOPTION_REQUEST_RECEIVED
ADOPTION_REQUEST_ACCEPTED
ADOPTION_REQUEST_REJECTED
ADOPTION_MEETING_SCHEDULED
ADOPTION_COMPLETED
```

Notify the correct user/provider.

---

# 19. BREEDING

Implement:

```text
BREEDING_MATCH_FOUND
BREEDING_REQUEST_RECEIVED
BREEDING_REQUEST_ACCEPTED
BREEDING_REQUEST_REJECTED
BREEDING_APPOINTMENT_SCHEDULED
```

---

# 20. DELIVERY

Implement:

```text
DELIVERY_ASSIGNED
DELIVERY_PICKUP
DELIVERY_OUT_FOR_DELIVERY
DELIVERY_COMPLETED
DELIVERY_CANCELLED
```

Customer receives delivery status notifications.

Delivery partner receives assignment notifications.

---

# 21. PAYMENT NOTIFICATIONS

Integrate with the centralized Razorpay/payment service.

Events:

```text
PAYMENT_INITIATED
PAYMENT_SUCCESS
PAYMENT_FAILED
REFUND_INITIATED
REFUND_COMPLETED
```

Provider notifications:

```text
EARNINGS_ADDED
SETTLEMENT_ELIGIBLE
SETTLEMENT_COMPLETED
SETTLEMENT_FAILED
```

Never send a `PAYMENT_SUCCESS` notification until the backend has securely verified the payment.

---

# 22. WEB NOTIFICATION UI

Add a notification bell to the existing web header/navbar.

Display:

```text
🔔
```

with unread count.

Clicking it opens:

```text
Notification dropdown
```

with:

```text
Unread
Read
Mark all as read
```

Each notification should be clickable.

Example:

```text
🛒 Order Placed
Your order #OSCP-1024 was placed successfully.
2 min ago
```

Click:

```text
→ /orders/ORDER_ID
```

Use the existing OSCPETS design system.

Do not create a completely unrelated UI.

---

# 23. MOBILE NOTIFICATION UI

Use native push notifications for OS-level alerts.

Also create an in-app notification screen:

```text
Notifications
────────────────

🛒 Order Placed
Order #OSCP-1024 placed successfully.

🩺 Appointment Confirmed
Your appointment is confirmed.

💳 Payment Successful
Payment completed successfully.
```

Unread notifications should be visually distinguishable.

---

# 24. NOTIFICATION PREFERENCES

Add notification preferences.

Example:

```text
Order Updates
Payment Updates
Appointment Updates
Delivery Updates
Prescription Updates
Marketing
```

Channels:

```text
Push
Web
Email
```

Users should be able to disable non-critical notifications.

Critical security/payment notifications may remain mandatory according to the application's business rules.

---

# 25. REAL-TIME WEB + FIREBASE

Keep the existing WebSocket functionality.

Use:

```text
WebSocket
```

for:

```text
instant in-app updates
chat
live status
```

Use:

```text
Firebase FCM
```

for:

```text
browser push
mobile push
background notifications
```

Use MongoDB for:

```text
notification history
read/unread state
```

Architecture:

```text
                    EVENT
                      │
                      ▼
             Notification Service
                      │
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
     MongoDB       WebSocket       FCM
        │             │             │
        ▼             ▼             ▼
   Notification    Web App      Mobile/Web
     History       Realtime       Push
```

---

# 26. NOTIFICATION API

Implement/reuse:

```text
POST   /api/notifications/register-device

DELETE /api/notifications/unregister-device

GET    /api/notifications

GET    /api/notifications/unread-count

PATCH  /api/notifications/:id/read

PATCH  /api/notifications/read-all

GET    /api/notifications/preferences

PUT    /api/notifications/preferences
```

Use existing authentication middleware.

Users must only access their own notifications.

---

# 27. ROLE-BASED NOTIFICATIONS

Support:

```text
USER
VET
VENDOR
AGENT
DELIVERY_PARTNER
ADMIN
```

Example:

```text
New Store Order
        │
        ├── Customer → Order placed
        │
        └── Vendor → New order received
```

Example:

```text
Vet appointment
        │
        ├── User → Appointment confirmed
        │
        └── Vet → New appointment
```

Example:

```text
Delivery assignment
        │
        ├── Customer → Delivery assigned
        │
        └── Delivery Partner → New delivery
```

---

# 28. SECURITY

Never allow clients to directly send arbitrary notifications to other users.

The client should only register its device token.

Notification creation must happen through authenticated backend business events.

Validate:

```text
userId
device token
platform
notification type
notification data
```

Never expose Firebase Admin credentials.

---

# 29. IDEMPOTENCY

Notifications must be idempotent.

If an order event is processed twice, do not create/send duplicate notifications unnecessarily.

Use an event/reference combination such as:

```text
eventType
referenceId
recipientId
```

with appropriate indexes or duplicate detection.

---

# 30. LOGGING

Add useful backend logs:

```text
Notification event:
  type: ORDER_PLACED
  recipient: USER_ID
  channels: FCM + WebSocket
  status: SUCCESS
```

For failures:

```text
Notification failed:
  type: ORDER_PLACED
  recipient: USER_ID
  provider: FCM
  reason: TOKEN_INVALID
```

Never log:

```text
Firebase private key
FCM credentials
sensitive authentication data
```

---

# 31. ENVIRONMENT VARIABLES

Update `.env.example`.

Backend:

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Frontend:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_VAPID_KEY=
```

Only expose Firebase Web configuration that is intended for client-side use.

Firebase Admin private credentials must remain backend-only.

For Expo/mobile, use the project's appropriate Expo/EAS configuration mechanism for Firebase/FCM credentials rather than exposing backend secrets.

---

# 32. TESTING

Test the following end-to-end.

## Web

```text
Login
↓
Allow browser notifications
↓
Get FCM token
↓
Register token
↓
Create order
↓
Receive web notification
↓
Click notification
↓
Navigate to order
```

## Mobile

```text
Login
↓
Allow notifications
↓
Register device
↓
Create order
↓
Receive push notification
↓
Tap notification
↓
Open correct screen
```

## Payment

```text
Razorpay Test Payment
↓
Backend verifies payment
↓
PAYMENT_SUCCESS event
↓
Mobile push
↓
Web push
↓
Notification history
```

## Vet appointment

```text
Appointment booked
↓
User notification
↓
Vet notification
↓
Appointment reminder
↓
Consultation notification
↓
Prescription notification
```

## Delivery

```text
Delivery assigned
↓
Customer notification
↓
Delivery partner notification
↓
Out for delivery
↓
Delivered
```

## Invalid token

```text
Invalid FCM token
↓
Firebase error
↓
Token marked inactive
↓
No repeated sends
```

---

# 33. DO NOT BREAK EXISTING FEATURES

Preserve:

* Authentication
* Role-based access
* Orders
* Payments
* Appointments
* WebRTC
* WebSockets
* Email notifications
* Firebase existing configuration
* Expo navigation
* Web navigation
* Existing UI
* Existing APIs

If existing Firebase Admin or notification code exists, refactor it carefully instead of creating a second Firebase initialization.

---

# 34. FINAL VALIDATION

Run the existing project commands:

```bash
cd backend
npm install
npm start
```

```bash
cd frontend
npm install
npm run dev
```

```bash
cd mobile
npm install
npx expo start
```

Run all available tests/build commands.

Verify:

```text
✓ Firebase Admin
✓ Web Firebase initialization
✓ Web service worker
✓ Web FCM token
✓ Mobile push registration
✓ Device token storage
✓ Notification model
✓ Notification history
✓ Unread count
✓ Mark as read
✓ Web foreground notification
✓ Web background notification
✓ Mobile foreground notification
✓ Mobile background notification
✓ Notification click navigation
✓ Order notifications
✓ Payment notifications
✓ Vet notifications
✓ Consultation notifications
✓ Adoption notifications
✓ Breeding notifications
✓ Delivery notifications
✓ Settlement notifications
✓ Role-based notifications
✓ Notification preferences
✓ Invalid token handling
✓ Notification idempotency
```

---

# 35. FINAL IMPLEMENTATION REPORT

After implementation, provide:

1. Files created.
2. Files modified.
3. Existing notification functionality reused.
4. Firebase configuration added.
5. Backend APIs added.
6. Database models/fields added.
7. Web changes.
8. Mobile changes.
9. Notification events implemented.
10. Notification templates implemented.
11. Environment variables required.
12. Firebase Console configuration required.
13. Expo/EAS configuration required.
14. Tests performed.
15. Any remaining manual steps.

IMPORTANT:

Do not claim that mobile or web push works until you actually test token registration and notification delivery.

Clearly identify anything that requires manual Firebase Console configuration.

Do not expose any Firebase Admin credentials or private keys in source code, logs, frontend bundles, or mobile builds.

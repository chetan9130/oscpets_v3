# OSCPETS — Complete Notification System Implementation

You are working on the existing **OSCPETS v2** full-stack monorepo.

## Project Structure

```text
OSCPETS/
├── backend/          # Node.js + Express.js + MongoDB
├── frontend/         # React + Vite + TypeScript
└── mobile/           # Expo + React Native
```

### Existing Technology Stack

* Backend: Node.js, Express.js, MongoDB, Mongoose
* Authentication: JWT
* Realtime: Socket.io
* Video consultation: WebRTC + Socket.io
* File uploads: Multer + Cloudinary
* Email: Nodemailer
* Frontend: React 18, Vite, TypeScript
* Styling: Tailwind CSS
* UI: Radix UI / Lucide Icons
* Data fetching: TanStack React Query
* Mobile: React Native + Expo

---

# Objective

Implement a **centralized, production-ready notification system** across OSCPETS.

The notification system must support:

1. In-app realtime notifications
2. Notification history
3. Unread notification count
4. Socket.io realtime delivery
5. Browser push notifications where practical
6. Mobile push notifications through Expo
7. Email notifications where appropriate
8. Scheduled reminders
9. Role-based notifications
10. Deep-link navigation to the related resource
11. User notification preferences

Do NOT create separate notification implementations for every module.

Create one reusable **Notification Service** that every module can call.

---

# 1. Backend Architecture

Create:

```text
backend/
├── models/
│   └── Notification.js
├── services/
│   └── notificationService.js
├── controllers/
│   └── notificationController.js
├── routes/
│   └── notificationRoutes.js
├── jobs/
│   └── notificationJobs.js
└── sockets/
    └── notificationSocket.js
```

Adapt the structure to the existing project if equivalent folders already exist.

Do NOT duplicate existing infrastructure.

---

# 2. Notification MongoDB Model

Create a Mongoose Notification model containing at minimum:

```text
recipient
type
category
title
message
referenceId
referenceType
metadata
isRead
priority
channels
scheduledFor
sentAt
createdAt
expiresAt
```

Use appropriate indexes.

Important indexes should include:

* recipient + createdAt
* recipient + isRead
* scheduledFor
* type
* category

Support notification types such as:

```text
APPOINTMENT_BOOKED
APPOINTMENT_CONFIRMED
APPOINTMENT_CANCELLED

MEETING_REMINDER
MEETING_STARTED
MEETING_ENDED
VET_JOINED_MEETING

ORDER_PLACED
ORDER_CONFIRMED
ORDER_PROCESSING
ORDER_SHIPPED
ORDER_OUT_FOR_DELIVERY
ORDER_DELIVERED
ORDER_CANCELLED

PAYMENT_SUCCESS
PAYMENT_FAILED

ADOPTION_REQUEST
ADOPTION_ACCEPTED
ADOPTION_REJECTED

BREEDING_REQUEST
BREEDING_ACCEPTED
BREEDING_REJECTED

NEW_MESSAGE

PRESCRIPTION_READY

VENDOR_STOCK_LOW

SYSTEM_ALERT
```

Keep the model extensible so new notification types can be added later.

---

# 3. Central Notification Service

Create:

```text
services/notificationService.js
```

Expose reusable functions similar to:

```text
createNotification()
sendNotification()
sendBulkNotification()
sendToUser()
sendToRole()
markAsRead()
markAllAsRead()
deleteNotification()
```

The service should:

1. Validate the recipient
2. Create the notification in MongoDB
3. Emit it through Socket.io
4. Trigger push notification when configured
5. Trigger email when configured
6. Respect user notification preferences
7. Avoid duplicate notifications where possible
8. Handle errors without crashing the main business operation

Example conceptual usage:

```text
await notificationService.sendToUser({
    userId,
    type: "ORDER_PLACED",
    category: "order",
    title: "Order Placed 🛒",
    message: "Your order has been placed successfully.",
    referenceId: order._id,
    referenceType: "Order"
});
```

Do not tightly couple notification logic to controllers.

---

# 4. Socket.io Realtime Notifications

Use the existing Socket.io server.

Do NOT create a second Socket.io server.

When a user connects, place them into a room:

```text
user:{userId}
```

Example:

```text
user:65abc123
```

Emit notifications to the user's room.

Event:

```text
notification:new
```

Also support:

```text
notification:read
notification:read-all
notification:deleted
```

Handle disconnected users gracefully.

The notification must remain stored in MongoDB even if the user is offline.

---

# 5. Notification REST API

Create routes such as:

```text
GET    /api/notifications
GET    /api/notifications/unread-count
GET    /api/notifications/:id
PATCH  /api/notifications/:id/read
PATCH  /api/notifications/read-all
DELETE /api/notifications/:id
DELETE /api/notifications
```

Protect all routes with the existing JWT authentication middleware.

Users must only be able to access their own notifications.

Admins should have appropriate access only if the existing authorization system requires it.

Support pagination:

```text
?page=1&limit=20
```

Return unread count efficiently.

---

# 6. Order Notifications

Integrate notifications into the EXISTING order lifecycle.

Do not create duplicate order logic.

Trigger notifications when:

### Order placed

User:

```text
🛒 Order Placed
Your order #{orderNumber} has been placed successfully.
```

### Order confirmed

```text
✅ Order Confirmed
Your order #{orderNumber} has been confirmed.
```

### Processing

```text
📦 Order Processing
Your order #{orderNumber} is being prepared.
```

### Shipped

```text
🚚 Order Shipped
Your order #{orderNumber} has been shipped.
```

### Out for delivery

```text
🏠 Out for Delivery
Your order #{orderNumber} is out for delivery.
```

### Delivered

```text
🎉 Order Delivered
Your order #{orderNumber} has been delivered.
```

### Cancelled

```text
❌ Order Cancelled
Your order #{orderNumber} has been cancelled.
```

Also notify the appropriate:

* Vendor
* Delivery agent
* Admin

where applicable.

Use the actual OSCPETS order/user/vendor/delivery models and fields.

---

# 7. Veterinary Appointment Notifications

Integrate with the existing veterinary appointment system.

Notify the pet owner when:

```text
Appointment booked
Appointment confirmed
Appointment rescheduled
Appointment cancelled
Vet joins consultation
Consultation starts
Consultation ends
Prescription becomes available
```

Notify the veterinarian when:

```text
New appointment booked
Appointment cancelled
Appointment reminder
Patient joins consultation
```

Do not modify existing appointment business logic unnecessarily.

---

# 8. Meeting Reminders

Implement scheduled reminders for veterinary video consultations.

Send reminders:

```text
24 hours before
1 hour before
15 minutes before
```

Only send a reminder if:

* Appointment still exists
* Appointment is not cancelled
* Appointment has not already ended
* Reminder has not already been sent

Avoid duplicate reminders.

Use a reliable scheduling mechanism compatible with the current backend.

If a scheduler/queue already exists in the project, reuse it.

Otherwise implement a lightweight scheduler that can safely run in the backend.

Do NOT rely only on frontend timers.

---

# 9. Adoption Notifications

Integrate with the existing adoption marketplace.

Examples:

```text
New adoption request
Adoption request accepted
Adoption request rejected
Pet listing approved
Pet listing rejected
```

Notify the appropriate users based on the existing ownership/request model.

---

# 10. Breeding Notifications

Integrate with the existing breeding match system.

Support:

```text
New breeding request
Request accepted
Request rejected
New match
```

---

# 11. Messaging Notifications

When a user receives a new message:

```text
💬 New Message
You have a new message from {senderName}.
```

Do not send unnecessary notifications if the recipient is actively viewing the same conversation, if presence information is already available.

Reuse existing Socket.io messaging infrastructure.

---

# 12. Prescription Notifications

When a veterinarian publishes a prescription:

```text
🩺 Prescription Ready
Your prescription from Dr. {vetName} is ready.
```

Clicking the notification should open the prescription/consultation page.

---

# 13. Frontend Notification UI

Add a notification bell to the existing OSCPETS navbar/header.

Example:

```text
🔔
```

Display unread count:

```text
🔔 3
```

Clicking it opens a notification dropdown.

Each notification should display:

* Icon
* Title
* Message
* Relative time
* Read/unread state
* Category
* Optional priority indicator

Example:

```text
┌───────────────────────────────────────┐
│ Notifications                    Mark │
│                                  all  │
├───────────────────────────────────────┤
│ 🚚 Order Shipped                      │
│ Your order #OS1234 is on the way.     │
│ 10 minutes ago                        │
├───────────────────────────────────────┤
│ 🩺 Consultation Reminder              │
│ Your consultation starts in 15 min.   │
│ 15 minutes ago                        │
└───────────────────────────────────────┘
```

Use the project's existing UI components and design language.

Do not introduce another UI framework.

---

# 14. Notification Center

Create a full notification page:

```text
/notifications
```

Features:

* All notifications
* Unread notifications
* Mark as read
* Mark all as read
* Delete notification
* Pagination/infinite loading
* Empty state
* Loading state
* Error state

Add filters:

```text
All
Orders
Appointments
Messages
Adoption
Breeding
System
```

---

# 15. Deep Linking

Every notification related to a resource should contain enough information to navigate to it.

Examples:

```text
ORDER_PLACED
→ /orders/{orderId}

ORDER_SHIPPED
→ /orders/{orderId}

MEETING_REMINDER
→ /consultation/{appointmentId}

APPOINTMENT_BOOKED
→ /appointments/{appointmentId}

ADOPTION_REQUEST
→ /adoption/requests/{requestId}

NEW_MESSAGE
→ /messages/{conversationId}

PRESCRIPTION_READY
→ /prescriptions/{prescriptionId}
```

Use the project's existing routing structure.

Do not invent routes if equivalent routes already exist.

Inspect the existing frontend routes first.

---

# 16. React Notification Hook

Create a reusable hook such as:

```text
useNotifications()
```

It should provide:

```text
notifications
unreadCount
isLoading
markAsRead()
markAllAsRead()
deleteNotification()
refreshNotifications()
```

Integrate it with TanStack React Query if already used.

---

# 17. Socket.io Frontend Integration

Create a reusable notification Socket.io listener.

When:

```text
notification:new
```

is received:

1. Update React Query cache
2. Increase unread count
3. Show notification immediately
4. Optionally show a toast
5. Play a notification sound only if the user has enabled it

Do not require page refresh.

---

# 18. Push Notifications

Prepare the architecture for:

### Web

Use browser notification APIs/Web Push where practical.

### Mobile

Use Expo Notifications.

Store device push tokens against the user/device.

Create an appropriate model such as:

```text
PushToken
├── userId
├── token
├── platform
├── deviceId
├── isActive
└── lastUsedAt
```

Do not break the web application if mobile push configuration is not available.

---

# 19. Email Notifications

Reuse the existing Nodemailer configuration.

Email should be used for important events such as:

```text
Order placed
Payment successful
Appointment confirmation
Appointment cancellation
Prescription available
Password/security notifications
```

Do not email every realtime event.

Respect user preferences.

---

# 20. Notification Preferences

Create user preferences such as:

```text
orderNotifications
appointmentNotifications
meetingReminders
messageNotifications
adoptionNotifications
breedingNotifications
marketingNotifications
emailNotifications
pushNotifications
soundNotifications
```

Allow users to enable/disable notification categories.

Do not break existing User documents.

Use sensible defaults.

---

# 21. Role-Based Notifications

Respect OSCPETS roles.

Possible roles:

```text
USER
VET
VENDOR
DELIVERY_AGENT
ADMIN
```

Examples:

```text
Order placed
→ User + Vendor

Order accepted
→ User + Vendor

Order ready for delivery
→ Delivery Agent + User

New vet appointment
→ Vet + User

Adoption request
→ Pet owner

System alert
→ Admin
```

Use the existing role system instead of creating a new authentication/role architecture.

---

# 22. Reliability Requirements

The notification system must NOT break core business operations.

For example:

```text
Order placement
    ↓
Order successfully created
    ↓
Attempt notification
    ↓
Notification failure should NOT cancel the order
```

Wrap notification delivery in safe error handling.

Log failures clearly.

Prevent duplicate notifications.

Use idempotency where appropriate.

---

# 23. Security

Ensure:

* JWT authentication is required
* Users cannot read another user's notifications
* Users cannot modify another user's notifications
* Validate notification IDs
* Sanitize notification content
* Do not expose sensitive medical/payment information unnecessarily
* Do not trust client-provided recipient IDs
* Derive recipient identity from authenticated user/context wherever possible

---

# 24. Performance

Optimize for potentially large notification volumes.

Use:

* MongoDB indexes
* Pagination
* Lean queries where appropriate
* Efficient unread count queries
* Socket.io rooms
* Background processing for email/push
* TTL/expiration for old temporary notifications where appropriate

Do not fetch thousands of notifications on page load.

---

# 25. Existing Code Integration

Before making changes:

1. Inspect the complete backend structure.
2. Inspect existing User model.
3. Inspect Order model and order routes/controllers.
4. Inspect Appointment/Vet models.
5. Inspect Socket.io initialization.
6. Inspect authentication middleware.
7. Inspect existing messaging implementation.
8. Inspect frontend routing.
9. Inspect navbar/header.
10. Inspect existing toast/UI system.
11. Inspect mobile notification setup.

Then integrate with the existing architecture.

**Do not rewrite working modules unnecessarily.**

Do not create duplicate models, authentication systems, Socket.io servers, or API clients.

---

# 26. Environment Variables

If required, add documented environment variables for:

```text
MONGODB_URI
JWT_SECRET
CLIENT_URL
API_URL

SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASSWORD

PUSH_NOTIFICATION configuration
```

Never hard-code credentials.

Update `.env.example`, not the real `.env`.

---

# 27. Testing

Test at minimum:

### Notifications

* Create notification
* Retrieve notifications
* Pagination
* Unread count
* Mark read
* Mark all read
* Delete notification

### Socket.io

* User connects
* User joins room
* Notification arrives instantly
* Offline user receives notification after reconnecting from DB

### Orders

Test every order status.

### Appointments

Test booking, cancellation and reminders.

### Security

Verify User A cannot access User B's notifications.

### Duplicate prevention

Verify the same event does not create duplicate notifications.

---

# 28. Final Deliverables

After implementation provide:

1. Files created
2. Files modified
3. MongoDB models added
4. API endpoints
5. Socket.io events
6. Notification types
7. Scheduler/reminder implementation
8. Environment variables required
9. Frontend components added
10. Mobile changes
11. Testing performed
12. Any remaining configuration/setup required

Also run:

```text
npm install
npm run build
```

for the relevant frontend/backend projects where applicable.

Fix any errors introduced by the implementation.

---

# Important Rules

* Work with the EXISTING OSCPETS v2 codebase.
* Inspect before modifying.
* Reuse existing models and services.
* Reuse existing Socket.io.
* Reuse existing authentication.
* Reuse existing routing.
* Reuse existing UI components.
* Do not duplicate functionality.
* Do not replace working modules unnecessarily.
* Do not expose secrets.
* Do not hard-code user IDs.
* Do not make notification failures break orders, appointments, payments, or consultations.
* Keep the implementation modular and production-ready.

The final result should feel like a native part of OSCPETS rather than a separate notification application.

You are working on my existing **OSCPETS v2** project, a pet-care ecosystem with:

* Backend: Node.js + Express.js + MongoDB + Mongoose
* Frontend: React + Vite + TypeScript + Tailwind CSS
* Mobile: Expo + React Native + TypeScript + Expo Router
* Authentication: JWT + role-based authorization
* Payments: Razorpay
* Realtime: Socket.IO
* Notifications: Firebase FCM + Expo Push + email
* Media: Cloudinary + Multer
* Roles: Customer/Pet Parent, Vendor, Admin, Delivery Partner, Agent, Veterinarian

## IMPORTANT

Do NOT blindly create duplicate architecture.

First inspect the existing codebase thoroughly and understand:

1. `backend/models/Order.js`
2. Product and Vendor models
3. Existing order controllers/services/routes
4. Existing payment/Razorpay implementation
5. Existing Razorpay webhook implementation, if any
6. Existing notification system
7. Existing delivery-partner/order-delivery workflow
8. Existing authentication and role middleware
9. Frontend order pages/components
10. Mobile order pages/components
11. Admin order management
12. Vendor order management

Reuse the existing architecture, naming conventions, middleware, utilities, API patterns, error handling, and notification system wherever possible.

Do not rewrite working functionality.

---

# FEATURE: RETURN ORDER + REFUND SYSTEM

Implement a complete production-ready **Return & Refund Management System** for OSCPETS.

The feature must work across:

* Customer Web
* Customer Mobile App
* Vendor Dashboard
* Admin Dashboard
* Backend API
* Delivery workflow
* Razorpay refund
* Notifications
* Database

---

# 1. RETURN WORKFLOW

Implement this lifecycle:

DELIVERED
↓
RETURN_REQUESTED
↓
├── RETURN_REJECTED
│
└── RETURN_APPROVED
↓
PICKUP_ASSIGNED
↓
PICKED_UP
↓
RETURN_RECEIVED
↓
REFUND_PROCESSING
↓
REFUNDED

Also support:

REFUND_FAILED

and cancellation of a return request where appropriate.

Do not allow invalid status transitions.

Create a centralized status-transition validation mechanism instead of allowing arbitrary status changes from APIs.

---

# 2. RETURN MODEL

Create a new model if the existing architecture does not already have an appropriate return model:

`backend/models/Return.js`

Design it to support partial returns and multi-vendor orders.

Suggested structure:

```js
{
  order: ObjectId,
  user: ObjectId,

  items: [
    {
      product: ObjectId,
      vendor: ObjectId,

      quantity: Number,

      reason: String,

      description: String,

      images: [String],

      refundAmount: Number
    }
  ],

  status: String,

  refund: {
    amount: Number,
    status: String,
    razorpayRefundId: String,
    paymentId: String,
    processedAt: Date,
    failureReason: String
  },

  pickup: {
    status: String,
    deliveryPartner: ObjectId,
    assignedAt: Date,
    pickedAt: Date,
    receivedAt: Date
  },

  requestedAt: Date,
  approvedAt: Date,
  rejectedAt: Date,
  completedAt: Date,

  rejectionReason: String,

  createdAt: Date,
  updatedAt: Date
}
```

Adapt the schema to the existing OSCPETS conventions.

Add appropriate indexes.

---

# 3. ORDER MODEL

Inspect the existing `Order.js`.

Do NOT unnecessarily replace the existing order status system.

Add return-related fields only where needed.

Support item-level return tracking because OSCPETS is a multi-vendor marketplace.

For example:

```js
returnStatus
returnedQuantity
returnEligible
```

or an equivalent structure that fits the existing schema.

The system must support:

Order:

```text
Order #1001

Vendor A
 ├── Dog Food → RETURNED
 └── Dog Toy  → DELIVERED

Vendor B
 └── Cat Food → DELIVERED
```

Therefore, do not assume the entire order is returned when only one product is returned.

---

# 4. RETURN ELIGIBILITY

Create a backend function/service such as:

```text
checkReturnEligibility()
```

The backend must verify:

* User owns the order
* Order exists
* Order status is DELIVERED
* Product exists in the order
* Requested quantity does not exceed purchased quantity
* Product has not already been fully returned
* No duplicate active return request exists
* Return window has not expired
* Product is returnable
* Return reason is valid
* Refund amount is calculated server-side

Do NOT trust refund amount, product price, user ID, vendor ID, or order ownership sent from frontend.

All important values must be derived from the database.

Make the return window configurable if the project already has configuration/settings infrastructure.

Default to 7 days only if no existing business rule exists.

---

# 5. RETURN REASONS

Support at least:

```text
DAMAGED_PRODUCT
WRONG_PRODUCT
PRODUCT_NOT_AS_DESCRIBED
QUALITY_ISSUE
EXPIRED_PRODUCT
MISSING_ITEM
OTHER
```

Store the reason in the Return document.

Allow an optional customer description.

---

# 6. RETURN IMAGE UPLOAD

Customers should be able to upload evidence photos.

Reuse the existing:

* Multer
* Cloudinary
* upload utilities
* validation

Do not create a second upload architecture.

Validate:

* file type
* file size
* maximum number of images

Store only the resulting Cloudinary URLs/public IDs as appropriate for the existing project.

---

# 7. BACKEND API

Inspect existing API conventions and implement equivalent routes.

Expected functionality:

```text
POST   /api/returns
GET    /api/returns/my
GET    /api/returns/:id

PATCH  /api/returns/:id/cancel

GET    /api/admin/returns
GET    /api/admin/returns/:id
PATCH  /api/admin/returns/:id/approve
PATCH  /api/admin/returns/:id/reject

PATCH  /api/admin/returns/:id/assign-pickup
PATCH  /api/returns/:id/picked-up
PATCH  /api/returns/:id/received

POST   /api/admin/returns/:id/refund
```

If the project follows different route naming conventions, follow the existing conventions instead.

Implement:

* authentication
* role authorization
* validation
* proper HTTP status codes
* consistent API responses
* error handling

---

# 8. CUSTOMER RETURN API

Customer should be able to submit:

```json
{
  "orderId": "...",
  "items": [
    {
      "productId": "...",
      "quantity": 1,
      "reason": "DAMAGED_PRODUCT",
      "description": "Product was damaged when received"
    }
  ]
}
```

Images should use the existing upload mechanism.

The backend must calculate:

```text
refundAmount
```

Do not accept the refund amount from the frontend.

---

# 9. CUSTOMER WEB UI

Find the existing:

* My Orders
* Order Details
* Order History
* Order tracking

pages.

Add:

```text
[ Return Item ]
```

only when the item is eligible.

When clicked, show a return form:

```text
Return Product

Product
Quantity

Reason
○ Damaged product
○ Wrong product
○ Product not as described
○ Quality issue
○ Expired product
○ Missing item
○ Other

Description
[________________________]

Upload Photos
[ + Add Photos ]

Estimated Refund
₹XXX

[Submit Return Request]
```

Add proper loading, validation, success, and error states.

Do not show the return button when:

* order isn't delivered
* return window expired
* item already fully returned
* product is non-returnable

---

# 10. CUSTOMER RETURN TRACKING

Add a return section to Order Details.

Example:

```text
Return Status

✓ Return Requested
✓ Return Approved
✓ Pickup Assigned
✓ Product Picked Up
✓ Product Received
✓ Refund Processing
✓ Refund Completed
```

Use the existing UI design system.

Do not create an unrelated visual style.

Show:

* return ID
* returned products
* quantity
* reason
* refund amount
* refund status
* pickup status
* timestamps
* rejection reason where applicable

---

# 11. MOBILE APP

Inspect the existing Expo Router structure.

Find existing order screens.

Add return functionality to the mobile application too.

Suggested route:

```text
mobile/src/app/orders/[id]/return.tsx
```

Only create this exact route if it matches the existing routing structure.

Implement:

* Return Item button
* Product selection
* Quantity selection
* Reason selection
* Description
* Photo upload
* Refund estimate
* Submit return
* Return status tracking

Use existing authentication/API utilities and UI components.

Do not duplicate API clients.

---

# 12. VENDOR DASHBOARD

Inspect the existing Vendor Dashboard and order management.

Add:

```text
Returns
```

Vendor should only see return requests for products belonging to that vendor.

Vendor should be able to:

* View return request
* View customer reason
* View uploaded images
* View order details
* Approve/recommend approval if the existing business rules allow
* Reject with reason if permitted
* See pickup status
* See refund status

Do NOT expose returns belonging to other vendors.

If OSCPETS currently centralizes return approval under Admin, keep approval with Admin and make Vendor read-only where appropriate.

Follow the existing authorization model.

---

# 13. ADMIN DASHBOARD

Add:

```text
Admin Dashboard
 └── Orders
      └── Returns
```

Create a return-management interface.

Display:

```text
Return ID
Order ID
Customer
Vendor
Product
Amount
Reason
Requested Date
Status
Actions
```

Filters:

* Requested
* Approved
* Rejected
* Pickup Assigned
* Picked Up
* Received
* Refund Processing
* Refunded
* Refund Failed

Admin detail page should show:

* customer
* order
* products
* quantities
* prices
* return reason
* description
* uploaded evidence
* vendor
* pickup information
* refund information
* timeline

Actions should respect valid state transitions.

---

# 14. DELIVERY PARTNER INTEGRATION

Inspect the existing delivery partner/order assignment system.

Reuse it.

Do not create a separate delivery system.

When a return is approved:

```text
RETURN_APPROVED
      ↓
Pickup assignment
      ↓
Delivery Partner
      ↓
PICKED_UP
      ↓
RETURN_RECEIVED
```

If the existing delivery system cannot support return pickups cleanly, extend it in a backward-compatible way.

Do not break normal order delivery.

---

# 15. RAZORPAY REFUND

Inspect the current Razorpay implementation.

Reuse existing Razorpay configuration and services.

Refund must be performed by the backend.

Never allow frontend/mobile clients to directly trigger a Razorpay refund.

Before refund:

* verify return status
* verify order/payment
* verify refund hasn't already been processed
* calculate refund amount server-side
* prevent duplicate refund requests

Store:

```text
razorpayRefundId
paymentId
refundAmount
refundStatus
processedAt
failureReason
```

Use the existing Razorpay SDK/service pattern.

If Razorpay refund functionality already exists, reuse it instead of creating duplicate code.

---

# 16. RAZORPAY WEBHOOK

Inspect the existing webhook implementation.

If webhook support exists, integrate refund events into it.

Handle appropriate refund events, such as:

```text
refund.processed
refund.failed
```

Use the exact event names supported by the currently installed Razorpay SDK/API implementation.

Webhook processing must be idempotent.

Do not mark a refund successful multiple times if the same webhook is received more than once.

---

# 17. REFUND CALCULATION

Create a centralized refund calculation service.

Example:

```text
Product amount
+ applicable refundable charges
- non-refundable charges
= refund amount
```

But DO NOT assume this exact formula.

Inspect the current OSCPETS order/checkout/payment calculation and preserve the existing financial logic.

The refund should correctly account for:

* item price
* quantity
* discounts
* coupons
* platform charges
* shipping
* taxes
* vendor commission
* any other existing order-level financial fields

Do not refund more than the amount actually paid.

Do not use client-provided prices.

---

# 18. FINANCE / LEDGER / SETTLEMENTS

OSCPETS already has:

* CommissionConfig
* Ledger
* Settlement

Inspect how completed orders create financial records.

When a refund happens, correctly account for the reversal/refund in the existing financial system.

Do not simply delete the original ledger transaction.

Create an auditable reversal/refund transaction according to the existing accounting architecture.

Ensure vendor settlement calculations remain correct after refunds.

---

# 19. NOTIFICATIONS

Reuse the existing notification system.

Add notification types:

```text
RETURN_REQUESTED
RETURN_APPROVED
RETURN_REJECTED
RETURN_PICKUP_ASSIGNED
RETURN_PICKED_UP
RETURN_RECEIVED
REFUND_PROCESSING
REFUND_SUCCESS
REFUND_FAILED
```

Notify the appropriate users.

Example:

```text
🔄 Return Request Approved

Your return request for Order #1024 has been approved.
Refund Amount: ₹899
```

Refund success:

```text
💰 Refund Successful

₹899 has been refunded for Order #1024.
```

Use existing:

* FCM
* Expo Push
* email
* Socket.IO

where appropriate.

---

# 20. REALTIME UPDATES

Inspect the existing Socket.IO events.

If order status updates are already realtime, integrate return updates into the same architecture.

For example:

```text
return:requested
return:approved
return:picked_up
return:received
return:refund_processing
return:refunded
```

Do not create unnecessary duplicate socket connections.

---

# 21. SECURITY

Implement strong authorization.

Customer:

* Can create returns only for their own orders
* Can view only their own returns
* Cannot approve/reject returns
* Cannot modify refund amount
* Cannot trigger refunds

Vendor:

* Can access only returns associated with their products/orders

Delivery Partner:

* Can access only assigned return pickups

Admin:

* Can manage all returns

Validate every permission server-side.

Never rely on frontend role checks for security.

---

# 22. DATABASE CONSISTENCY

Use MongoDB transactions where appropriate, especially when multiple documents must change atomically.

Avoid:

```text
Return created successfully
but Order wasn't updated
```

or:

```text
Refund created
but return status wasn't updated
```

Handle partial failures properly.

Do not create duplicate returns or duplicate refunds.

---

# 23. AUDIT TIMELINE

Add a return timeline/history if the existing project has an audit/event pattern.

Example:

```text
28 Aug 10:30
Return requested by customer

28 Aug 11:15
Return approved by admin

29 Aug 09:00
Pickup assigned

29 Aug 15:20
Product picked up

30 Aug 12:10
Product received

30 Aug 12:30
Refund processing

30 Aug 12:31
Refund completed
```

Store actor and timestamp where practical.

---

# 24. VALIDATION

Implement backend validation for:

* orderId
* productId
* quantity
* reason
* description
* images
* return status
* refund amount

Use the validation library/pattern already used by OSCPETS.

---

# 25. ERROR HANDLING

Handle cases such as:

```text
Order not found
Return not found
Unauthorized access
Order not delivered
Return window expired
Product not in order
Quantity exceeds purchased quantity
Product already returned
Duplicate return request
Invalid status transition
Refund already processed
Razorpay refund failure
Webhook duplicate
Invalid image
Vendor unauthorized
Delivery partner unauthorized
```

Return clear user-friendly error messages.

---

# 26. TESTING

After implementation, test the complete flow.

At minimum test:

### Customer

1. Delivered order → return button visible
2. Non-delivered order → return unavailable
3. Expired return window → return unavailable
4. Submit valid return
5. Duplicate return blocked
6. Invalid quantity blocked
7. Unauthorized order blocked

### Admin

8. View return
9. Approve return
10. Reject return
11. Invalid status transition blocked
12. Assign pickup

### Delivery

13. Pickup assigned
14. Mark picked up
15. Mark received

### Refund

16. Refund initiated
17. Razorpay refund ID stored
18. Successful refund updates return
19. Failed refund updates return
20. Duplicate refund prevented

### Vendor

21. Vendor can see own product returns
22. Vendor cannot see another vendor's returns

### Notifications

23. Return request notification
24. Approval notification
25. Rejection notification
26. Refund notification

---

# 27. DO NOT BREAK EXISTING FEATURES

Before modifying anything, understand the current implementation.

Existing functionality that MUST continue working:

* Normal order placement
* Cart
* Checkout
* Razorpay payment
* Payment verification
* Order tracking
* Vendor orders
* Delivery assignment
* Settlements
* Ledger
* Notifications
* Socket.IO
* Authentication
* Mobile orders
* Admin orders

Do not perform broad refactors unless absolutely necessary.

---

# 28. IMPLEMENTATION PROCESS

Follow this sequence:

### Step 1

Inspect the entire relevant existing architecture.

### Step 2

Create a short implementation plan based on the actual codebase.

### Step 3

Implement backend models/services/controllers/routes.

### Step 4

Implement return eligibility and status transitions.

### Step 5

Integrate Razorpay refunds.

### Step 6

Integrate finance/ledger/settlement handling.

### Step 7

Integrate notifications and Socket.IO.

### Step 8

Implement customer web UI.

### Step 9

Implement mobile UI.

### Step 10

Implement vendor return management.

### Step 11

Implement admin return management.

### Step 12

Run lint/type checks/tests.

### Step 13

Fix all errors.

### Step 14

Review the entire implementation for security and duplicate logic.

---

# 29. IMPORTANT CODING RULES

* TypeScript frontend/mobile code must remain properly typed.
* Follow existing project formatting.
* Reuse existing components.
* Reuse existing API client.
* Reuse existing authentication.
* Reuse existing upload service.
* Reuse existing notification service.
* Reuse existing Razorpay service.
* Reuse existing Socket.IO architecture.
* Reuse existing delivery architecture.
* Do not hardcode secrets.
* Do not expose Razorpay secret keys to frontend/mobile.
* Do not trust client-side financial values.
* Do not remove existing functionality.
* Do not silently change existing order statuses.
* Do not create duplicate models/services when an existing equivalent exists.

---

# 30. FINAL OUTPUT

After implementation, provide me with:

1. Files created
2. Files modified
3. Database/model changes
4. New API endpoints
5. New frontend pages/components
6. New mobile pages/components
7. Razorpay refund changes
8. Notification changes
9. Delivery changes
10. Finance/ledger changes
11. Environment variables required
12. Commands to run
13. Tests performed
14. Any remaining issues or manual configuration required

Most importantly:

**Inspect first, then implement. Do not guess the existing architecture.**

Build this as a production-ready feature integrated into the existing OSCPETS v2 system, not as a standalone demo.

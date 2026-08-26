# OSCPETS V2 — Complete Marketplace Payment, Commission & Settlement Implementation

You are working on the existing **OSCPETS v2 monorepo**.

## Project architecture

* `backend/` — Node.js + Express + MongoDB/Mongoose
* `frontend/` — React + Vite + TypeScript + Tailwind
* `mobile/` — Expo + React Native + NativeWind
* Authentication and existing role-based access already exist.
* Existing roles include:

  * User/Pet Owner
  * Veterinarian
  * Vendor
  * Agent
  * Delivery Partner
  * Admin
* Existing modules include:

  * Store / Products / Orders
  * Vet Appointments
  * Video Consultations
  * Adoption
  * Breeding/Matchmaking
  * Delivery/Agent services
* Razorpay may already be partially implemented.

---

# PRIMARY OBJECTIVE

Implement a **centralized OSCPETS marketplace payment and settlement system** that supports:

1. Customer payments through Razorpay Test Mode.
2. Payments for every module that actually requires payment.
3. Configurable OSCPETS platform commission.
4. Provider earnings calculation.
5. Vendor/Vet/Agent/Delivery Partner settlement tracking.
6. Provider ledger.
7. Refund handling.
8. Payment verification.
9. Settlement lifecycle.
10. Admin payment and settlement dashboard.
11. Web integration.
12. Expo mobile integration.
13. Production-ready architecture while remaining in Razorpay Test Mode for development.
14. No real-money payouts during Test Mode.

DO NOT rewrite the entire application.

First inspect the existing codebase and reuse existing models, controllers, routes, services, authentication, order systems and UI wherever possible.

---

# STEP 1 — AUDIT THE EXISTING CODEBASE

Before modifying anything, inspect:

### Backend

Search for:

* Razorpay
* payment
* payments
* order
* appointment
* consultation
* vendor
* vet
* agent
* delivery
* commission
* wallet
* settlement
* payout
* refund
* webhook

Inspect:

```text
backend/
├── config/
├── controllers/
├── models/
├── routes/
├── services/
└── sockets/
```

Identify:

* Existing Razorpay implementation
* Existing Order model
* Existing Appointment model
* Existing User/Vendor/Vet models
* Existing payment fields
* Existing notification system
* Existing authentication middleware
* Existing admin authorization
* Existing API conventions

Do not create duplicate models or services if equivalent functionality already exists.

---

# STEP 2 — CREATE A CENTRALIZED PAYMENT SERVICE

Create or improve a central payment service.

Preferred structure:

```text
backend/services/payment/
├── razorpay.service.js
├── payment.service.js
├── commission.service.js
├── settlement.service.js
└── ledger.service.js
```

Use the existing project structure if a different organization is already established.

The payment service should expose reusable functions such as:

```text
createPaymentOrder()
verifyPayment()
processSuccessfulPayment()
calculateCommission()
createProviderLedgerEntry()
createSettlement()
processRefund()
handleWebhook()
```

Every module must use this centralized service.

Do NOT implement independent Razorpay logic inside every controller.

---

# STEP 3 — RAZORPAY TEST MODE

Use environment variables:

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxxxxxx
RAZORPAY_MODE=test
```

Never expose:

```text
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
```

to frontend or mobile.

Only the Razorpay Key ID may be returned to clients when required.

Use Razorpay Test Mode throughout development.

Do not implement real-money payouts while the application is in Test Mode.

---

# STEP 4 — CENTRAL PAYMENT MODEL

Create or modify a `Payment` Mongoose model.

Recommended fields:

```text
userId
module
referenceId
referenceType

grossAmount
currency

platformCommission
providerAmount

razorpayOrderId
razorpayPaymentId
razorpaySignature

paymentMethod

status
refundStatus

metadata

createdAt
updatedAt
```

Payment status should support:

```text
CREATED
PENDING
PAID
FAILED
REFUNDED
PARTIALLY_REFUNDED
CANCELLED
```

Module should support:

```text
STORE
VET_APPOINTMENT
VIDEO_CONSULTATION
HOME_VISIT
ADOPTION
BREEDING
DELIVERY
OTHER
```

Use enums/constants rather than scattered strings.

---

# STEP 5 — PROVIDER PAYMENT ACCOUNT

Extend the appropriate provider/user model or create a separate model.

Providers include:

```text
VENDOR
VET
AGENT
DELIVERY_PARTNER
SERVICE_PROVIDER
```

Recommended fields:

```text
providerId
providerType

paymentProvider
paymentAccountId

onboardingStatus
kycStatus

bankAccountStatus

isEligibleForSettlement

createdAt
updatedAt
```

Possible statuses:

```text
NOT_STARTED
PENDING
VERIFIED
REJECTED
SUSPENDED
```

Do not store raw sensitive banking information unnecessarily.

Use the payment provider's supported onboarding/account mechanisms where applicable.

---

# STEP 6 — COMMISSION SYSTEM

Create a configurable commission system.

Do NOT hard-code percentages inside controllers.

Create a configuration/model such as:

```text
CommissionConfig
```

Fields:

```text
module
providerType
percentage
fixedFee
isActive
effectiveFrom
```

Example:

```text
STORE
Vendor
10%

VET_APPOINTMENT
Vet
20%

VIDEO_CONSULTATION
Vet
20%

DELIVERY
Delivery Partner
15%

ADOPTION
Service Provider
10%

BREEDING
Service Provider
15%
```

These are examples only.

Inspect any existing OSCPETS business rules and preserve existing configured commissions if they already exist.

Allow Admin to change commission settings.

---

# STEP 7 — PAYMENT CALCULATION

For every paid transaction calculate:

```text
grossAmount
platformCommission
providerAmount
```

Example:

```text
Customer pays: ₹1000

Platform commission: ₹100

Provider amount: ₹900
```

Never trust amounts sent by the frontend.

The backend must calculate the final payable amount from trusted database data.

Prevent:

* negative amounts
* manipulated prices
* modified commission
* modified provider ID
* duplicate payments
* payment against another user's order
* unauthorized payment verification

---

# STEP 8 — STORE PAYMENT FLOW

Implement:

```text
Cart
 ↓
Checkout
 ↓
Create OSCPETS Order
 ↓
Calculate final amount
 ↓
Create Razorpay Order
 ↓
Return Razorpay order_id
 ↓
Razorpay Checkout
 ↓
Payment success
 ↓
Backend signature verification
 ↓
Payment = PAID
 ↓
Order = PAID
 ↓
Calculate vendor earnings
 ↓
Create ledger entry
 ↓
Settlement = PENDING
```

Vendor should NOT immediately receive a payout.

Settlement should occur only after the configured fulfillment/completion condition.

---

# STEP 9 — VET APPOINTMENT PAYMENT

Implement the same centralized payment flow for paid appointments:

```text
Select Vet
 ↓
Select Slot
 ↓
Create Appointment
 ↓
Calculate consultation fee
 ↓
Create Razorpay Order
 ↓
Checkout
 ↓
Verify Payment
 ↓
Appointment = CONFIRMED
 ↓
Payment = PAID
 ↓
Vet earning = calculated
 ↓
Settlement = PENDING
```

Handle:

* appointment cancellation
* vet cancellation
* user cancellation
* refund eligibility
* no-show rules
* completed consultation

Reuse existing appointment business logic.

---

# STEP 10 — VIDEO CONSULTATION PAYMENT

For paid video consultations:

```text
Book consultation
 ↓
Payment
 ↓
Verify payment
 ↓
Confirm appointment
 ↓
Start WebRTC session
 ↓
Consultation completed
 ↓
Vet earning becomes eligible
 ↓
Settlement
```

Do not allow users to bypass the payment requirement by directly opening the consultation session.

Use the existing WebSocket/WebRTC authorization mechanisms.

---

# STEP 11 — HOME VISIT / SERVICE PAYMENT

If the existing project supports paid home visits or other paid services:

Use:

```text
Service booking
 ↓
Price calculation
 ↓
Razorpay payment
 ↓
Verification
 ↓
Booking confirmation
 ↓
Service completion
 ↓
Provider earning
 ↓
Settlement
```

The same architecture must support future service modules.

---

# STEP 12 — ADOPTION / BREEDING FEES

Do not force payment where the existing business logic does not require it.

If an adoption listing or breeding service contains a fee:

```text
Fee > 0
```

then use the centralized payment system.

If:

```text
Fee = 0
```

do not create a Razorpay payment.

Support both free and paid flows.

---

# STEP 13 — DELIVERY / AGENT PAYMENT

For services with delivery or agent fees:

Separate:

```text
Product amount
Delivery fee
Platform commission
Provider earning
```

Example:

```text
Product                 ₹1000
Delivery fee             ₹100
------------------------------
Customer total          ₹1100

Vendor earning           ₹900
Delivery partner          ₹85
OSCPETS                  ₹115
```

Do not hard-code these values.

Use the existing OSCPETS pricing rules and configurable commission system.

---

# STEP 14 — PROVIDER LEDGER

Create a `Ledger` model.

Recommended fields:

```text
providerId
providerType

transactionType

credit
debit

balanceBefore
balanceAfter

referenceType
referenceId

description

createdAt
```

Transaction types:

```text
SALE
APPOINTMENT
CONSULTATION
DELIVERY
COMMISSION
REFUND
ADJUSTMENT
SETTLEMENT
PAYOUT
REVERSAL
```

Example:

```text
Vendor A

+ ₹900   Order #1001
+ ₹1800  Order #1005
- ₹500   Settlement

Available balance = ₹2200
```

Ledger entries must be immutable.

If a correction is needed, create a reversal/adjustment entry instead of modifying historical transactions.

---

# STEP 15 — SETTLEMENT MODEL

Create a `Settlement` model.

Fields:

```text
providerId
providerType

amount
currency

status

eligibleAt
requestedAt
processedAt

paymentProvider
providerSettlementId

referenceIds

failureReason

metadata

createdAt
updatedAt
```

Statuses:

```text
PENDING
ELIGIBLE
PROCESSING
PAID
FAILED
CANCELLED
```

---

# STEP 16 — SETTLEMENT RULE

Never automatically pay a provider immediately after customer payment.

Use:

```text
CUSTOMER PAYMENT
        ↓
PAYMENT VERIFIED
        ↓
ORDER/APPOINTMENT ACTIVE
        ↓
SERVICE COMPLETED
        ↓
REFUND/DISPUTE WINDOW
        ↓
SETTLEMENT ELIGIBLE
        ↓
ADMIN/AUTOMATED SETTLEMENT
        ↓
PAYOUT
```

Make the eligibility period configurable.

For example:

```text
settlementHoldDays
```

Default can be:

```text
7 days
```

but do not hard-code it in business logic.

---

# STEP 17 — RAZORPAY ROUTE / MARKETPLACE SUPPORT

Research and use the appropriate current Razorpay marketplace/linked-account functionality for production provider settlements.

Do not assume normal Razorpay Checkout alone distributes money to vendors.

Separate:

```text
Customer payment collection
```

from:

```text
Provider settlement/payout
```

For Test Mode:

* simulate settlement eligibility
* create settlement records
* update ledgers
* simulate payout completion where appropriate
* do NOT send real bank money

For production:

* provider onboarding/KYC must be completed
* provider payment account must be verified
* settlement must only happen for eligible providers
* use Razorpay's supported marketplace/payout mechanism

Do not invent Razorpay API endpoints. Check the currently installed Razorpay SDK/API documentation before implementing production-specific transfer APIs.

---

# STEP 18 — REFUNDS

Implement centralized refund handling.

Support:

```text
FULL_REFUND
PARTIAL_REFUND
```

Refund flow:

```text
Refund requested
 ↓
Check payment
 ↓
Check refund eligibility
 ↓
Create Razorpay refund
 ↓
Update Payment
 ↓
Reverse provider earning
 ↓
Create ledger reversal
 ↓
Update Order/Appointment
 ↓
Notify customer/provider
```

Never simply delete payment or ledger records.

---

# STEP 19 — WEBHOOKS

Implement a secure Razorpay webhook endpoint.

Example:

```text
POST /api/payments/webhook
```

Verify webhook signatures using the configured webhook secret.

Handle relevant events such as:

```text
payment.captured
payment.failed
order.paid
refund.created
refund.processed
refund.failed
```

Use the exact event names supported by the currently configured Razorpay integration.

Webhook processing must be idempotent.

If the same webhook arrives twice, it must not:

* duplicate ledger entries
* duplicate settlements
* duplicate refunds
* duplicate order updates

---

# STEP 20 — API ROUTES

Create/reuse routes following existing OSCPETS conventions.

Potential routes:

```text
POST   /api/payments/create-order
POST   /api/payments/verify
POST   /api/payments/webhook

GET    /api/payments/:id

POST   /api/payments/:id/refund

GET    /api/providers/:id/earnings
GET    /api/providers/:id/ledger

GET    /api/providers/:id/settlements

GET    /api/admin/payments
GET    /api/admin/settlements
GET    /api/admin/ledger

POST   /api/admin/settlements/:id/process

GET    /api/admin/commission-config
PUT    /api/admin/commission-config/:id
```

Adapt route names to the existing project conventions.

---

# STEP 21 — AUTHORIZATION

Use the existing authentication middleware.

Users may:

* view their own payments
* view their own orders
* view their own refunds

Vendors may:

* view their own earnings
* view their own ledger
* view their own settlements

Vets may:

* view their own consultation earnings
* view their own settlements

Agents/Delivery Partners may:

* view their own service earnings

Admins may:

* view all payments
* view all settlements
* manage commission configuration
* manage provider payment eligibility
* process settlements
* issue authorized refunds
* view platform financial reports

Never allow users to access another provider's ledger by changing an ID in the URL.

---

# STEP 22 — FRONTEND WEB

Inspect existing checkout/payment UI.

Integrate Razorpay Checkout into the existing design rather than creating a completely separate UI.

Payment states:

```text
Pay Now
Processing...
Payment Successful
Payment Failed
Payment Cancelled
```

After successful payment:

```text
Order confirmed
```

or:

```text
Appointment confirmed
```

depending on the module.

Show:

```text
Subtotal
Delivery Fee
Platform Fee (if applicable)
Total
```

Do not expose internal provider commission unless the business requirements require it.

---

# STEP 23 — EXPO MOBILE

Inspect the existing Expo architecture and API service layer.

Integrate Razorpay using the appropriate React Native integration compatible with the current Expo setup.

IMPORTANT:

If the existing Expo project is using a native module that cannot run in Expo Go, configure the project correctly for a development build/prebuild rather than breaking the existing app.

Do not put Razorpay secret keys in the mobile application.

Mobile flow:

```text
Checkout
 ↓
Backend create payment order
 ↓
Receive order_id + public key
 ↓
Open Razorpay Checkout
 ↓
Receive payment response
 ↓
Send payment_id/order_id/signature to backend
 ↓
Backend verifies
 ↓
Refresh order/payment status
```

---

# STEP 24 — PAYMENT HISTORY

Add a payment history screen for users.

Show:

```text
Payment ID
Module
Amount
Status
Date
Reference
```

Provider dashboard should show:

```text
Total Earnings
Available Balance
Pending Settlement
Paid Amount
Refunds
```

---

# STEP 25 — ADMIN FINANCIAL DASHBOARD

Add a payment/settlement section to the existing Admin Dashboard.

Display:

```text
Total Revenue
Platform Commission
Provider Payable
Settled Amount
Pending Settlement
Refund Amount
Failed Payments
```

Provider table:

```text
Provider
Type
Gross Earnings
Commission
Net Earnings
Pending
Eligible
Paid
```

Payment table:

```text
Payment ID
Customer
Module
Amount
Provider
Commission
Status
Date
```

Settlement table:

```text
Settlement ID
Provider
Amount
Status
Eligible Date
Processed Date
```

Use the existing OSCPETS UI design system.

---

# STEP 26 — NOTIFICATIONS

Reuse the existing notification service.

Send notifications for:

### Customer

* Payment successful
* Payment failed
* Refund initiated
* Refund completed
* Order confirmed
* Appointment confirmed

### Provider

* New paid order
* New paid appointment
* Earnings added
* Settlement eligible
* Settlement processed
* Settlement failed

### Admin

* Large payment
* Settlement failure
* Refund
* Payment anomalies

Use existing Expo Push / Firebase / email infrastructure.

---

# STEP 27 — SECURITY

Implement:

* Razorpay signature verification
* Webhook signature verification
* Backend-side price calculation
* Idempotency
* Authorization checks
* Input validation
* MongoDB transaction/session where appropriate
* No secret keys in frontend
* No secret keys in mobile
* No client-controlled commission
* No client-controlled provider amount
* No duplicate settlement
* No duplicate payment processing

Never trust:

```text
amount
commission
providerAmount
providerId
order ownership
```

when received directly from the client.

---

# STEP 28 — ERROR HANDLING

Handle:

```text
Payment cancelled
Payment failed
Signature mismatch
Order not found
Already paid
Duplicate payment
Invalid provider
Provider not KYC verified
Refund failure
Webhook duplication
Settlement failure
Network timeout
Razorpay API failure
```

Return clean API errors.

Do not expose secret keys or internal stack traces to clients.

---

# STEP 29 — TEST MODE

Create a development/test configuration that allows the complete flow to be tested without real money.

Test:

### Store

```text
₹1000 product
→ payment
→ vendor earning
→ commission
→ settlement
```

### Vet

```text
₹500 consultation
→ payment
→ vet earning
→ appointment completion
→ settlement eligibility
```

### Delivery

```text
₹100 delivery/service fee
→ payment
→ delivery partner earning
```

### Refund

```text
Paid order
→ refund
→ provider earning reversal
→ ledger reversal
```

### Duplicate webhook

Send the same webhook twice and confirm only one financial transaction is recorded.

### Failed payment

Confirm:

```text
Payment = FAILED
Order does not become PAID
Provider does not receive earnings
```

---

# STEP 30 — AUTOMATED TESTS

Add tests for:

```text
Commission calculation
Payment creation
Payment verification
Signature verification
Duplicate payment
Refund
Ledger credit
Ledger reversal
Settlement eligibility
Provider authorization
Admin authorization
Webhook idempotency
```

Do not remove existing tests.

---

# STEP 31 — ENVIRONMENT CONFIGURATION

Update the project's environment documentation.

Provide:

```env
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
RAZORPAY_MODE=test
```

Clearly separate:

```text
TEST
```

and:

```text
LIVE
```

configuration.

Never commit secrets to Git.

Update `.env.example`, not `.env`.

---

# STEP 32 — DATABASE MIGRATION / COMPATIBILITY

The current OSCPETS database may already contain:

* orders
* appointments
* users
* vendors
* vets
* payments

Do not break existing documents.

Make new fields optional where required.

Provide backward-compatible handling for existing records.

---

# STEP 33 — IMPORTANT BUSINESS RULE

The financial architecture must follow:

```text
CUSTOMER PAYMENT
        ↓
RAZORPAY
        ↓
PAYMENT VERIFICATION
        ↓
OSCPETS PAYMENT RECORD
        ↓
ORDER/APPOINTMENT/SERVICE
        ↓
COMMISSION CALCULATION
        ↓
PROVIDER LEDGER
        ↓
SERVICE COMPLETION
        ↓
SETTLEMENT ELIGIBILITY
        ↓
SETTLEMENT
        ↓
PROVIDER PAYOUT
```

Do not bypass the ledger.

Do not directly calculate provider balance from orders every time.

The ledger should become the financial source of truth for provider earnings.

---

# STEP 34 — DO NOT OVERWRITE EXISTING FUNCTIONALITY

Before changing anything:

1. Inspect existing implementation.
2. Reuse existing models.
3. Reuse existing controllers.
4. Reuse existing routes.
5. Reuse existing authentication.
6. Reuse existing notification services.
7. Reuse existing UI.
8. Preserve existing APIs where possible.

If an existing Razorpay implementation exists, refactor it into the centralized payment architecture instead of creating a second implementation.

---

# STEP 35 — FINAL VERIFICATION

After implementation run:

```bash
cd backend
npm install
npm start
```

Then:

```bash
cd frontend
npm install
npm run dev
```

Then:

```bash
cd mobile
npm install
npx expo start
```

Run the project's existing build/test commands.

Verify:

```text
Store payment             ✓
Vet payment               ✓
Video consultation        ✓
Service payment           ✓
Commission calculation    ✓
Provider ledger           ✓
Settlement                ✓
Refund                    ✓
Webhook                   ✓
Admin dashboard           ✓
Web checkout              ✓
Mobile checkout           ✓
Notifications             ✓
Authorization             ✓
Test Mode                 ✓
```

---

# FINAL DELIVERABLE

At the end, provide a concise implementation report containing:

1. Files created.
2. Files modified.
3. Existing functionality reused.
4. New APIs.
5. New database models/fields.
6. Payment flow.
7. Commission logic.
8. Provider settlement logic.
9. Refund logic.
10. Webhook logic.
11. Web changes.
12. Mobile changes.
13. Environment variables required.
14. Commands to run.
15. Test cases executed.
16. Any remaining manual Razorpay Dashboard configuration.
17. Any production-only steps that cannot be performed in Test Mode.

IMPORTANT:

Do not claim a real vendor/vet bank payout works merely because a database settlement record was created. Clearly distinguish between:

```text
Test Mode payment
```

```text
Simulated/test settlement
```

and:

```text
Actual production payout
```

Use the current Razorpay documentation/API capabilities when implementing provider settlement functionality. Do not invent endpoints or SDK methods.

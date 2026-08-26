# OSCPETS V2 — Firebase Phone OTP with Free Development Test Mode

Implement a secure, environment-aware phone OTP authentication system for the existing OSCPETS v2 monorepo.

The goal is:

* Development/testing → **₹0 SMS cost**
* Production → **real phone OTP**
* Use **Firebase Authentication Phone Number** as the OTP provider.
* Use Firebase's configured **test phone numbers** during development.
* Do NOT create a custom SMS/OTP provider for development.
* Do NOT send real SMS when the application is running in development/test mode.

Existing architecture:

```text
backend/    → Node.js + Express + MongoDB
frontend/   → React + Vite + TypeScript
mobile/     → Expo + React Native
```

---

# 1. FIRST INSPECT THE EXISTING AUTHENTICATION

Before changing anything, inspect:

```text
backend/
frontend/
mobile/
```

Search for:

```text
auth
authentication
login
signup
register
phone
mobile
OTP
otp
firebase
firebase-admin
JWT
token
session
User
```

Also inspect:

* Existing User model
* Existing authentication middleware
* Existing JWT/session implementation
* Existing Firebase configuration
* Existing email authentication
* Existing mobile authentication
* Existing web authentication
* Existing role selection
* Existing password reset
* Existing phone-number fields

DO NOT replace the existing authentication system blindly.

Extend the existing system and preserve backward compatibility.

---

# 2. TARGET OTP ARCHITECTURE

Implement:

```text
                 OSCPETS AUTH
                     │
                     ▼
              Phone OTP Service
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
   DEVELOPMENT              PRODUCTION
          │                     │
 Firebase Test Numbers    Firebase Phone Auth
          │                     │
      No SMS cost             Real SMS
          │                     │
          └──────────┬──────────┘
                     ▼
              OSCPETS Backend
                     │
                     ▼
                  User
```

---

# 3. ENVIRONMENT CONFIGURATION

Add/update `.env.example`.

Development:

```env
APP_ENV=development
OTP_PROVIDER=firebase
OTP_TEST_MODE=true
```

Production:

```env
APP_ENV=production
OTP_PROVIDER=firebase
OTP_TEST_MODE=false
```

Never commit actual Firebase secrets.

---

# 4. FIREBASE CLIENT CONFIGURATION

Inspect the existing Firebase configuration.

If the frontend/mobile already initializes Firebase, reuse it.

If not, configure Firebase Client SDK where appropriate.

Do not duplicate Firebase initialization.

For web, use the existing Vite environment-variable convention.

For mobile, use the existing Expo/EAS configuration.

---

# 5. FIREBASE ADMIN CONFIGURATION

Inspect the backend Firebase Admin configuration.

If it already exists, reuse it.

If not, configure:

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Firebase Admin credentials must remain backend-only.

Never expose:

```text
FIREBASE_PRIVATE_KEY
FIREBASE_CLIENT_EMAIL
```

to React or Expo.

---

# 6. DEVELOPMENT TEST PHONE NUMBERS

The development authentication flow must support Firebase's test phone numbers.

DO NOT create a real SMS API call for configured Firebase test numbers.

Example development configuration:

```text
Phone:
+91 9999999999

Test OTP:
123456
```

The actual number and OTP must be configured in Firebase Console.

Do not hard-code real test credentials in source code.

---

# 7. OTP SERVICE

Create/reuse a centralized authentication service such as:

```text
backend/services/auth/
├── auth.service.js
└── otp.service.js
```

Implement functions such as:

```text
sendPhoneOtp()
verifyPhoneOtp()
linkPhoneNumber()
```

The implementation must respect:

```env
OTP_TEST_MODE=true
```

for development.

Do not implement a custom plaintext OTP database unless the existing architecture absolutely requires it.

Firebase should remain responsible for OTP verification.

---

# 8. WEB PHONE OTP FLOW

Implement:

```text
User enters phone number
        ↓
Firebase Phone Authentication
        ↓
reCAPTCHA / appropriate Firebase web verification
        ↓
Firebase sends OTP
        ↓
User enters OTP
        ↓
Firebase verifies OTP
        ↓
Firebase ID Token
        ↓
Send ID Token to OSCPETS Backend
        ↓
Backend verifies Firebase ID Token
        ↓
Find/create OSCPETS User
        ↓
Create existing OSCPETS session/JWT
        ↓
Login successful
```

Do not trust a phone number sent separately by the client.

Use the verified Firebase identity/token.

---

# 9. MOBILE PHONE OTP FLOW

Inspect the Expo configuration first.

Determine whether the app currently runs through:

```text
Expo Go
Development Build
EAS Build
```

Use the Firebase Phone Authentication method compatible with the existing Expo architecture.

Do NOT install incompatible native Firebase packages blindly.

Flow:

```text
User enters phone number
        ↓
Firebase Phone Authentication
        ↓
OTP
        ↓
User enters OTP
        ↓
Firebase verifies
        ↓
Firebase ID Token
        ↓
Send ID Token to OSCPETS Backend
        ↓
Backend verifies Firebase token
        ↓
Find/create User
        ↓
Existing OSCPETS authentication/session
```

---

# 10. BACKEND TOKEN VERIFICATION

Create/reuse a secure endpoint:

```text
POST /api/auth/firebase/phone
```

Request:

```json
{
  "idToken": "FIREBASE_ID_TOKEN"
}
```

Backend:

```text
Firebase Admin
      ↓
verifyIdToken()
      ↓
Extract Firebase UID
      ↓
Extract verified phone number
      ↓
Find/create OSCPETS User
      ↓
Generate existing OSCPETS auth token/session
```

Never accept:

```json
{
  "phone": "+919999999999",
  "verified": true
}
```

as proof of authentication.

The Firebase ID token must be verified server-side.

---

# 11. USER MODEL

Inspect the existing User model.

If phone fields don't exist, add appropriate fields such as:

```text
phoneNumber
phoneNumberVerified
firebaseUid
```

Use unique indexes carefully.

Do not create duplicate users when the same Firebase phone identity logs in repeatedly.

Recommended identity logic:

```text
Firebase UID
      ↓
Existing User?
   ├── YES → Login
   └── NO
       ↓
Verified phone number
       ↓
Existing matching user?
   ├── YES → Link Firebase identity
   └── NO → Create User
```

Do not merge accounts automatically if the existing email/user identity creates an ambiguity.

Handle account-linking safely.

---

# 12. EXISTING AUTHENTICATION COMPATIBILITY

If OSCPETS currently uses:

```text
email/password
JWT
Clerk
Firebase
sessions
```

do not remove it.

Phone authentication should become another supported authentication method.

For example:

```text
Login
 ├── Email + Password
 └── Phone + OTP
```

The resulting authenticated user should use the same existing:

```text
User
Role
Authorization
JWT/session
```

system.

---

# 13. DEVELOPMENT MODE

When:

```env
APP_ENV=development
OTP_TEST_MODE=true
```

the application should clearly display that it is using Firebase test authentication.

Example development UI:

```text
Phone Number

+91 __________

[ Continue ]

Development Test Mode
Use a Firebase configured test phone number.
```

Do not expose production credentials.

Do not allow arbitrary bypass OTPs such as:

```text
123456
```

unless Firebase itself has that number/OTP configured as a test phone number.

---

# 14. PRODUCTION MODE

When:

```env
APP_ENV=production
OTP_TEST_MODE=false
```

the application must:

* use real Firebase Phone Authentication
* send OTP to the actual phone number
* require Firebase verification
* verify the Firebase ID token on the backend
* never accept development test numbers as a bypass

Never ship:

```text
OTP_TEST_MODE=true
```

in production.

---

# 15. SECURITY

Implement:

* Firebase ID token verification
* Phone identity verification
* Authentication rate limiting
* Login attempt protection
* Proper error handling
* Secure session/JWT creation
* No OTP logging
* No Firebase Admin credential exposure
* No client-controlled `verified` flag
* No client-controlled user ID
* No client-controlled role during authentication

Never log:

```text
OTP
Firebase ID Token
JWT
Firebase private key
```

---

# 16. RATE LIMITING

Protect endpoints against abuse.

Apply rate limiting to:

```text
POST /api/auth/firebase/phone
```

and any OTP-related backend endpoints.

Use the existing rate limiter if present.

Do not implement an insecure custom rate limiter if the project already has one.

---

# 17. ERROR HANDLING

Handle:

```text
Invalid phone number
OTP expired
Invalid OTP
Too many requests
Firebase authentication failure
Invalid Firebase token
Expired Firebase token
User disabled
Network error
Test number not configured
Production Firebase configuration missing
```

Return safe user-facing messages.

Do not expose Firebase internal errors unnecessarily.

---

# 18. FRONTEND UX

Create/reuse the existing login UI.

Flow:

```text
Phone Login
      ↓
Enter phone
      ↓
Send OTP
      ↓
Enter OTP
      ↓
Verify
      ↓
Authenticated
```

Include:

```text
Resend OTP
Change phone number
Loading state
Error state
Success state
```

Do not create multiple Firebase auth instances.

---

# 19. MOBILE UX

Use the existing Expo design system.

Screens/components:

```text
Phone Login
OTP Verification
```

Support:

```text
Resend OTP
Change Number
Loading
Error
Success
```

After authentication:

```text
Firebase
   ↓
OSCPETS backend
   ↓
Existing auth state
   ↓
Existing navigation
```

Do not create a second independent user session.

---

# 20. FIREBASE CONSOLE REQUIREMENTS

Document that the developer must configure:

```text
Firebase Console
    ↓
Authentication
    ↓
Sign-in method
    ↓
Phone
    ↓
Enable
```

For development:

```text
Authentication
    ↓
Phone
    ↓
Phone numbers for testing
```

Add test phone numbers and fixed test OTPs there.

Never store those credentials in the repository.

---

# 21. PHONE NUMBER FORMAT

Use E.164 formatting.

For India:

```text
+91XXXXXXXXXX
```

Validate before Firebase authentication.

Do not store multiple inconsistent representations such as:

```text
9999999999
091999999999
+91 9999999999
```

Normalize to:

```text
+919999999999
```

where appropriate.

---

# 22. NOTIFICATION INTEGRATION

After successful phone authentication, make sure the existing notification registration still works.

Mobile:

```text
Login
 ↓
Firebase Phone Auth
 ↓
OSCPETS Auth
 ↓
Register FCM/Expo push token
```

Web:

```text
Login
 ↓
Firebase Phone Auth
 ↓
OSCPETS Auth
 ↓
Register Web FCM token
```

Do not accidentally associate notification tokens with the wrong user.

---

# 23. TESTING

Test development mode:

```text
APP_ENV=development
OTP_TEST_MODE=true
```

Verify:

```text
✓ Test phone number
✓ Test OTP
✓ No real SMS sent
✓ Firebase authentication succeeds
✓ Backend verifies Firebase ID token
✓ Existing OSCPETS user found
✓ New user created correctly
✓ JWT/session created
✓ Role loaded correctly
✓ Mobile authentication
✓ Web authentication
✓ Push token registration
```

Test invalid cases:

```text
✓ Wrong OTP
✓ Expired authentication
✓ Invalid Firebase token
✓ Invalid phone
✓ Rate limit
✓ Disabled user
✓ Duplicate login
```

---

# 24. PRODUCTION SAFETY TEST

Before deployment verify:

```text
APP_ENV=production
OTP_TEST_MODE=false
```

Then confirm:

```text
✓ Test OTP bypass unavailable
✓ Firebase real phone authentication enabled
✓ Backend verifies Firebase tokens
✓ No secrets in frontend
✓ No secrets in mobile bundle
✓ No test credentials in source
```

---

# 25. DOCUMENTATION

Update the project README with:

```text
Phone OTP Setup
Development Setup
Firebase Console Setup
Test Phone Numbers
Environment Variables
Web Setup
Expo Setup
Production Setup
Troubleshooting
```

Clearly explain:

```text
Development:
Firebase test phone numbers → ₹0 SMS cost

Production:
Firebase real phone authentication → SMS usage may incur charges according to Firebase/Google pricing and applicable provider/region rules.
```

---

# 26. FINAL VALIDATION

Run:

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

Run existing tests/build commands.

Verify:

```text
✓ Web phone login
✓ Mobile phone login
✓ Firebase test number
✓ Firebase test OTP
✓ Backend Firebase token verification
✓ User creation
✓ Existing user login
✓ Session/JWT
✓ Role handling
✓ Notification token registration
✓ Rate limiting
✓ Error handling
✓ Production configuration
```

---

# 27. FINAL REPORT

After implementation provide:

1. Files created.
2. Files modified.
3. Existing authentication reused.
4. Firebase changes.
5. Backend APIs.
6. User model changes.
7. Web changes.
8. Expo/mobile changes.
9. Environment variables.
10. Firebase Console setup.
11. Test phone setup.
12. Tests performed.
13. Production deployment steps.
14. Any Expo/EAS native configuration required.
15. Any remaining manual configuration.

IMPORTANT:

The development implementation must use **Firebase's official test phone-number functionality**, not a custom hard-coded OTP bypass.

The production implementation must require real Firebase Phone Authentication and backend Firebase ID-token verification.

# OSCPETS Native Mobile Client

OSCPETS native mobile application built using **Expo + React Native + TypeScript + Expo Router**. This client consumes the Express REST API from the monorepo backend.

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **npm** installed on your developer machine.

### 2. Installation
Navigate into the mobile folder and install dependencies:
```bash
cd mobile
npm install
```

### 3. Environment Variables Config
Create a `.env` file inside the `mobile/` directory:
```bash
cp .env.example .env
```
Inside `.env`, configure the variables:
```env
EXPO_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_OPENROUTER_API_KEY=your_openrouter_api_key_here
```

> [!IMPORTANT]
> **Physical Device Testing:**
> If you are testing the app on a physical device using Expo Go, you **cannot** use `localhost` or `127.0.0.1` for the API URL. Replace it with your developer machine's local IP address on the Wi-Fi network.
> *Example:* `EXPO_PUBLIC_API_URL=http://192.168.1.100:3001`

### 4. Running the Development Server
Start the Expo bundler:
```bash
npm run start
```
* **Android testing:** Press `a` in the terminal to load in the Android Emulator, or scan the QR code with the Expo Go app on a physical Android device.
* **iOS testing:** Press `i` to load in iOS Simulator, or scan the QR code with the Camera app on an iOS device (with Expo Go installed).
* **Web testing:** Run `npm run web` to load the mobile layout in the browser.

---

## 🛠️ Architecture & Project Structure

The project has been organized with a clean, decoupled structure:
```text
mobile/
├── app/                      # Expo Router File-based Navigation
│   ├── _layout.tsx           # Global routing guards & TanStack providers
│   ├── index.tsx             # Entry portal (redirects users dynamically)
│   ├── (auth)/               # Unauthenticated public stack
│   │   ├── login.tsx         # Multi-role email/phone secure login
│   │   ├── register.tsx      # Sign up registration form
│   │   ├── verify-email.tsx  # Cooldown otp mail verification
│   │   ├── forgot-password.tsx
│   │   └── reset-password.tsx
│   ├── (tabs)/               # Protected authenticated tab navigation
│   │   ├── index.tsx         # Dashboard shortcuts, horizontal carousels
│   │   ├── pets.tsx          # Health passports list with CRUD controls
│   │   ├── store.tsx         # Product category filter store
│   │   ├── appointments.tsx  # Video consultation booking history
│   │   └── profile.tsx       # Secure user details & settings
│   ├── pets/                 # Pet details & passport editing
│   ├── products/             # Details, custom ratings, and cart flows
│   ├── appointments/         # Intake form & WebRTC video consultation
│   ├── adoption/             # Browse adoptable animals & match forms
│   ├── breeding/             # Browse compatible lineages & matching
│   └── ai/                   # OpenRouter chatbot with context injection
├── components/               # Reusable UI elements (Button, Input, Card)
├── services/                 # Axios endpoints interface layers
│   ├── api.ts                # Axios interceptor for JWT injection
│   ├── auth.service.ts
│   ├── pet.service.ts
│   ├── product.service.ts
│   ├── order.service.ts
│   ├── appointment.service.ts
│   ├── ai.service.ts
│   └── notification.service.ts
└── store/                    # Zustand client-state (Auth, Cart)
```

---

## 🔔 Backend Requirements for Push Notifications

For push notification alerts to function, the backend needs to implement an endpoint that stores the generated device push token in MongoDB.

### Suggested API Interface

* **Endpoint:** `POST /api/users/push-token`
* **Request Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "userId": "60d5ec49f123456789012345",
    "pushToken": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
  }
  ```
* **Backend Database Action:** Store the token in the corresponding `User` schema.
* **Alert Trigger:** Send push requests to `https://exp.host/--/api/v2/push/send` when veterinary appointments are scheduled/cancelled or store orders transition states.

---

## 📦 Production Builds

To package the mobile app for deployment, use **Expo Application Services (EAS)**:

1. Install EAS CLI globally: `npm install -g eas-cli`
2. Log in to your Expo account: `eas login`
3. Configure build credentials: `eas build:configure`
4. Build the android APK: `eas build --platform android --type apk`

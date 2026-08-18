# OSCPETS Mobile — Location + OTP Login Flow

You are working inside the existing **OSCPETS v2** project.

The repository already contains:

```text
oscpets_v2/
├── backend/       # Express + MongoDB
├── frontend/      # React + Vite
└── mobile/        # Expo + React Native + TypeScript
```

The task is to implement the **OSCPETS mobile Location + OTP authentication flow** in the existing Expo application.

Do NOT create a new Expo project.

Do NOT rebuild the backend.

Reuse the existing backend authentication APIs wherever possible.

The uploaded reference screenshots are the source of truth for the visual design.

---

# 1. Screens to implement

Implement these screens:

1. Enable Location
2. Native location permission handling
3. Your Location / address search
4. Search results
5. Location Information
6. Login With OTP
7. OTP verification
8. OTP resend countdown
9. Edit phone number

The UI should closely reproduce the supplied screenshots.

---

# 2. Visual design

Use the screenshots as the visual source of truth.

Overall OSCPETS visual language:

* Blue gradient background
* White cards
* Rounded corners
* Blue primary buttons
* Dark blue text
* Large bold headings
* Subtle shadows
* Clean spacing
* Modern mobile-first design
* OSCPETS branding
* Large touch-friendly controls

Primary colors should approximately follow the reference:

```text
Primary Blue:       #2167F3
Dark Blue:          #16489E
Background Blue:    #3D82F5
Background Cyan:    #BDEBF3
White:              #FFFFFF
Text:               #111111
Secondary Text:     #777777
Border:             #1D65E8
```

Do not blindly use these values if existing OSCPETS design tokens already exist. Reuse existing project tokens where available.

---

# 3. Enable Location screen

Create the first screen matching the supplied screenshot.

Layout:

```text
┌─────────────────────────────┐
│                             │
│       Blue gradient         │
│                             │
│   ┌─────────────────────┐   │
│   │                     │   │
│   │   Enable Location   │   │
│   │                     │   │
│   │ Please enable       │   │
│   │ location for better │   │
│   │ delivery experience │   │
│   │                     │   │
│   │     LOCATION        │   │
│   │    ILLUSTRATION     │   │
│   │                     │   │
│   └─────────────────────┘   │
│                             │
│ ┌─────────────────────────┐ │
│ │ ◎ Use Current Location  │ │
│ └─────────────────────────┘ │
│                             │
│ ┌─────────────────────────┐ │
│ │ 🗺 Set From Map          │ │
│ └─────────────────────────┘ │
│                             │
└─────────────────────────────┘
```

Requirements:

* Rounded outer screen corners if the existing design system supports them.
* White content card.
* Location illustration centered.
* Primary blue gradient button.
* Secondary outlined button.
* Icons should match the reference.
* Use proper safe-area handling.

Do not create fake location permission dialogs.

---

# 4. Current location

When the user taps:

```text
Use Current Location
```

request the actual device location permission.

Use Expo's location APIs.

Install/use the appropriate Expo package rather than manually creating native permission logic.

The flow should be:

```text
Button
 ↓
Check permission
 ↓
Request permission if needed
 ↓
Get current coordinates
 ↓
Reverse geocode
 ↓
Show Location Information
```

Handle:

* Permission granted
* Permission denied
* Permission denied permanently
* Approximate location
* Precise location
* Location services disabled
* Network failure
* Reverse-geocoding failure

Never pretend the user granted permission.

---

# 5. Native permission screen

The screenshots show the native OS permission dialog:

```text
Allow Oscpets to access this
device's location?

Precise
Approximate

While using the app
Only this time
Don't allow
```

Do NOT attempt to recreate this dialog using React Native.

The operating system must display the real permission dialog.

Configure the Expo app correctly so the application name appears as:

```text
Oscpets
```

or the existing official OSCPETS app name configured in the project.

Request foreground location permission only when the user presses "Use Current Location".

Do not request location permission immediately on app launch unless the existing product requirements explicitly require it.

---

# 6. Location precision

Support both:

```text
Precise
Approximate
```

Use the actual permission result from the operating system.

Do not create a fake Precise/Approximate selector.

If the platform reports reduced/approximate accuracy, continue gracefully.

---

# 7. Set From Map

When the user taps:

```text
Set From Map
```

navigate to:

```text
Your Location
```

screen.

The screen should have:

* Back button
* Centered title
* Search field
* Large white content area
* Safe-area support

Search field:

```text
┌─────────────────────────────┐
│ 🔍  Search a new address    │
└─────────────────────────────┘
```

Use a native React Native TextInput.

---

# 8. Address search

When the user enters an address such as:

```text
Dhule
```

display results similar to:

```text
📍 Dhule
   Dhule, Maharashtra,
   India
─────────────────────────
📍 Dhule Bus Stand
   Dhule, Maharashtra,
   India
─────────────────────────
```

Requirements:

* Debounce search input.
* Don't call the API on every keystroke.
* Show loading state.
* Show empty state.
* Show network error state.
* Allow selecting a result.
* Keyboard must behave correctly.
* Use KeyboardAvoidingView where necessary.

Do not hardcode "Dhule" as the only location.

---

# 9. Address search provider

Create an abstraction:

```text
mobile/src/services/location.service.ts
```

with methods conceptually like:

```text
requestLocationPermission()
getCurrentLocation()
reverseGeocode()
searchAddresses()
getPlaceDetails()
```

The implementation must use a real location/geocoding provider.

Keep API keys and credentials out of source code.

If the existing project already has a Google Maps/Places configuration, reuse it.

Otherwise create the service interface cleanly and document the required API configuration.

Do not use fake search results in production.

---

# 10. Location Information screen

After selecting a location, navigate to:

```text
Location Information
```

Screen structure:

```text
┌─────────────────────────────┐
│ ←     Location Information  │
├─────────────────────────────┤
│                             │
│       MAP PREVIEW           │
│                             │
│                             │
│                             │
│ ┌─────────────────────────┐ │
│ │ Dhule                   │ │
│ │                         │ │
│ │ 7/8/9, Pratap Chowk     │ │
│ │ 424311 Dhule, India     │ │
│ └─────────────────────────┘ │
│                             │
│ ┌─────────────────────────┐ │
│ │ Confirm & Continue      │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

Use a real map component.

The map must center on the selected coordinates.

Show:

* Selected location
* Map
* Address
* City
* State
* Postal code where available
* Country

Do not hardcode Dhule.

---

# 11. Save selected location

When the user taps:

```text
Confirm & Continue
```

save the location.

Store appropriate information such as:

```text
latitude
longitude
formattedAddress
city
state
country
postalCode
accuracy
```

For temporary local persistence, use an appropriate Expo storage solution.

If the backend has a user-address/location API, synchronize the location with the backend after authentication.

Do not store sensitive information insecurely.

---

# 12. OTP Login screen

Create the screen matching the supplied OSCPETS screenshot.

Header:

```text
OSCPETS logo
ONE STEP CARE FOR PETS
```

Card:

```text
Login With OTP

┌───────────────────────────┐
│ 🇮🇳 │ +91  Phone Number   │
└───────────────────────────┘

┌───────────────────────────┐
│       Receive OTP         │
└───────────────────────────┘
```

Requirements:

* India country code initially.
* Phone number input.
* Numeric keyboard.
* Proper phone number validation.
* Loading state.
* Error state.
* Disabled state when invalid.
* Accessible input.

Do not hardcode the example phone number.

---

# 13. OTP request

When the user taps:

```text
Receive OTP
```

call the existing backend authentication endpoint.

Before implementing:

1. Inspect the existing backend auth routes.
2. Find the OTP login endpoint.
3. Inspect request body.
4. Inspect response.
5. Reuse the existing endpoint.

Do not invent an endpoint if one already exists.

Expected conceptual flow:

```text
Phone Number
      ↓
POST OTP endpoint
      ↓
Backend
      ↓
Generate OTP
      ↓
Send OTP
      ↓
Mobile navigates to Verify OTP
```

---

# 14. OTP verification screen

Match the supplied screenshot.

Display:

```text
You Will Receive OTP on +91XXXXXXXXXX

Edit phone number

[ ] [ ] [ ] [ ] [ ]
```

Then:

```text
Submit
```

and:

```text
Resend OTP in 29sec
```

Requirements:

* 5-digit OTP.
* Automatically move focus between inputs.
* Support backspace correctly.
* Numeric keyboard.
* Auto-submit optionally after the final digit if appropriate.
* Mask phone number where appropriate.
* Disable Submit until OTP is complete.
* Loading state during verification.
* Error message for incorrect OTP.
* Resend countdown.

Do not log OTP values.

---

# 15. OTP countdown

Implement a proper countdown:

```text
Resend OTP in 29sec
```

After it reaches zero:

```text
Resend OTP
```

When resend is pressed:

```text
Resend OTP
 ↓
Backend OTP endpoint
 ↓
Reset countdown
```

Prevent rapid repeated OTP requests.

---

# 16. Edit phone number

When the user taps:

```text
Edit phone number
```

return to the phone number screen.

Preserve the location state.

Do not restart the entire authentication flow unnecessarily.

---

# 17. Authentication success

After successful OTP verification:

```text
OTP Verified
      ↓
JWT/token returned
      ↓
SecureStore
      ↓
Update Auth State
      ↓
Navigate to Home
```

Use the existing JWT implementation from the backend.

Do not create a second authentication mechanism.

Persist the session securely.

---

# 18. Auth architecture

Use a centralized authentication store/context.

Suggested:

```text
mobile/src/store/auth.store.ts
```

State:

```text
user
token
isAuthenticated
isLoading
```

Actions:

```text
login()
verifyOTP()
logout()
restoreSession()
```

Keep authentication logic separate from UI screens.

---

# 19. Location state

Create:

```text
mobile/src/store/location.store.ts
```

Store:

```text
latitude
longitude
address
city
state
country
postalCode
accuracy
```

Expose actions:

```text
setLocation()
clearLocation()
restoreLocation()
```

---

# 20. Navigation protection

The app should determine:

```text
Is authenticated?
Is location required?
Is onboarding completed?
```

Then route appropriately.

Example:

```text
Fresh install
   ↓
Enable Location
   ↓
Location confirmed
   ↓
OTP Login
   ↓
OTP verified
   ↓
Home
```

If location is already saved:

```text
Saved Location
   ↓
OTP Login
```

If the user is already authenticated:

```text
Valid Session
   ↓
Home
```

Do not unnecessarily show onboarding every time the app opens.

---

# 21. Responsive design

The reference screenshots are approximately:

```text
360 × 800
```

but the implementation must work on:

* small Android phones
* large Android phones
* iPhone SE
* modern iPhones
* tablets where practical

Use:

* SafeAreaView / safe-area-context
* responsive dimensions
* Flexbox
* ScrollView where necessary
* KeyboardAvoidingView
* dynamic font scaling where appropriate

Never rely on absolute positioning for the entire screen.

---

# 22. Assets

Use the provided OSCPETS artwork and branding assets if they already exist in:

```text
mobile/assets/
```

Before adding assets:

1. Search the repository.
2. Reuse existing logo/illustrations.
3. Do not duplicate existing assets.
4. Optimize large images.

If an asset from the reference is missing, add it to the appropriate assets directory and reference it cleanly.

---

# 23. Icons

Use the existing icon library in the mobile project if available.

Icons required include:

* location
* map
* search
* back
* clear
* navigation
* OTP/input related icons

Do not create unnecessary custom SVGs if an existing icon library provides an accurate equivalent.

---

# 24. Error states

Implement user-friendly errors.

Examples:

```text
Location permission denied
"Location permission is required to find nearby services."

Location disabled
"Please turn on location services and try again."

Address search failed
"Unable to search locations. Please try again."

Invalid phone number
"Please enter a valid phone number."

OTP expired
"This OTP has expired. Please request a new one."

Invalid OTP
"Incorrect OTP. Please check and try again."

Network error
"Unable to connect. Please check your internet connection."
```

Never display raw backend errors.

---

# 25. Security

Do not:

* hardcode API secrets
* hardcode OTPs
* log OTPs
* log JWTs
* store JWTs in plain AsyncStorage
* expose Google/Places private keys in source code

Use:

```text
.env
expo-secure-store
```

appropriately.

---

# 26. Code quality

Use:

* TypeScript
* reusable components
* hooks
* services
* stores
* proper error handling
* strict typing
* clean navigation

Avoid:

```text
any
huge screen components
duplicated API calls
duplicated styling
hardcoded business logic
hardcoded addresses
fake API responses
```

---

# 27. Required components

Create reusable components where appropriate:

```text
LocationIllustration
PrimaryButton
SecondaryButton
PhoneInput
OTPInput
LocationSearchInput
LocationResult
LocationCard
MapPreview
LoadingOverlay
ErrorMessage
```

Keep screen-specific logic inside screens/hooks and reusable UI inside components.

---

# 28. Final flow

The completed experience must work like this:

```text
                 APP LAUNCH
                     │
                     ▼
            ┌─────────────────┐
            │ Enable Location  │
            └────────┬────────┘
                     │
            ┌────────┴─────────┐
            ▼                  ▼
      Current Location     Set From Map
            │                  │
            ▼                  ▼
      OS Permission       Search Address
            │                  │
            ▼                  ▼
      Coordinates         Search Results
            │                  │
            └────────┬─────────┘
                     ▼
            Location Information
                     │
                     ▼
             Confirm & Continue
                     │
                     ▼
               Login With OTP
                     │
                     ▼
               Phone Number
                     │
                     ▼
                 Receive OTP
                     │
                     ▼
                Verify OTP
                     │
                     ▼
              Save JWT Securely
                     │
                     ▼
                 OSCPETS HOME
```

---

# 29. Important

Do not stop after creating the UI.

The screens must actually work.

Implement:

* navigation
* permissions
* location
* geocoding
* address search
* backend OTP request
* OTP verification
* token persistence
* authentication state
* loading states
* errors
* keyboard handling
* responsive layout

Use the supplied screenshots as the visual reference, but implement them as proper native React Native screens rather than screenshots or static images.

Before modifying anything, inspect the existing `mobile/` and `backend/` implementation and integrate with the current architecture.

Do not break the existing React web application or Express backend.

At the end, run TypeScript/lint/build checks and fix all errors introduced by the implementation.

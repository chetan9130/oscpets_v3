Fix the Expo Android push notification error in my React Native/Expo project.

Current error:
"expo-notifications: Android Push notifications (remote notifications) functionality provided by expo-notifications was removed from Expo Go with the release of SDK 53. Use a development build instead of Expo Go."

The stack trace shows that the app is automatically calling:

* getExpoPushTokenAsync
* PushTokenAutoRegistration
* warnOfExpoGoPushUsage
* expo-notifications

Requirements:

1. Inspect the project first:

   * package.json
   * app.json/app.config.js/app.config.ts
   * notification-related files
   * existing EAS configuration
   * Expo SDK version
   * expo-notifications version

2. Do NOT remove push notification functionality. I need Android push notifications.

3. Make the project compatible with Expo Development Builds instead of relying on Expo Go.

4. Install/align the correct packages using Expo-compatible versions:

   * expo-notifications
   * expo-dev-client
     Use `npx expo install` so versions match the project's Expo SDK.

5. Check and fix the Expo configuration for notifications, including the Android notification plugin and any required notification configuration.

6. Check the existing push-token registration code. Make sure `Notifications.getExpoPushTokenAsync()` is only used correctly in a development/production build and does not cause the Expo Go error.

7. Preserve the existing notification behavior, including:

   * push token registration
   * notification listeners
   * foreground notifications
   * background notification handling
   * order/status notifications if already implemented

8. Configure EAS development build if needed:

   * eas.json
   * development profile
   * Android development build configuration

9. Do NOT make unnecessary architectural changes.

10. After making the changes:

* run `npx expo doctor`
* run the appropriate package/config checks
* clear Metro cache if necessary
* verify there are no Expo SDK/package version conflicts

11. Give me the exact commands I need to run on Windows to:
    a. install dependencies
    b. create the Android development build
    c. install/run it on my Android phone
    d. start Metro using the development client

Important:

* Do not tell me to use Expo Go for remote Android push notifications.
* Do not simply suppress the error.
* Do not remove notification functionality.
* First inspect the existing project and adapt the solution to its current Expo SDK/version.
* If EAS is the best approach, configure it properly and explain exactly what I need to run.
* If any credentials, Firebase configuration, or EAS project configuration is required, identify exactly what is missing and where it should be configured.

At the end, provide a concise summary of every file changed and the exact commands I should execute.

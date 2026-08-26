const admin = require("firebase-admin");
const { getMessaging } = require("firebase-admin/messaging");
const path = require("path");
const fs = require("fs");

let firebaseApp = null;
let messaging = null;

try {
  const existingApps = admin.getApps ? admin.getApps() : [];

  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
  } else {
    // Check for explicit service account key path or project default json
    const defaultServiceAccountPath = path.join(
      __dirname,
      "..",
      "oscpets-bd8ae-firebase-adminsdk-fbsvc-58c6f9d60e.json"
    );

    const customPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const finalPath =
      customPath && fs.existsSync(customPath)
        ? customPath
        : fs.existsSync(defaultServiceAccountPath)
        ? defaultServiceAccountPath
        : null;

    if (finalPath) {
      const serviceAccount = require(finalPath);
      firebaseApp = admin.initializeApp({
        credential: admin.cert(serviceAccount),
      });
      console.log(" Firebase Admin SDK initialized successfully with service account.");
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      firebaseApp = admin.initializeApp({
        credential: admin.cert(serviceAccount),
      });
      console.log(" Firebase Admin SDK initialized from environment JSON.");
    } else {
      console.warn("⚠️ Firebase Admin credentials not found. FCM delivery will run in silent mode.");
    }
  }

  if (firebaseApp) {
    messaging = getMessaging(firebaseApp);
  }
} catch (error) {
  console.error("⚠️ Error initializing Firebase Admin SDK (non-fatal):", error.message);
}

module.exports = {
  admin,
  firebaseApp,
  messaging,
};

import "dotenv/config";

import { initializeApp, cert, getApps, getApp } from "firebase-admin/app";

const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();

const hasValidCredentials =
  Boolean(projectId) &&
  Boolean(clientEmail) &&
  Boolean(privateKey) &&
  !projectId.startsWith("replace-with-") &&
  !clientEmail.startsWith("replace-with-") &&
  privateKey.includes("BEGIN PRIVATE KEY");

let firebaseApp = null;

if (hasValidCredentials) {
  firebaseApp =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
        });
} else {
  console.warn(
    "Firebase Admin credentials are missing or placeholders; protected auth routes are disabled.",
  );
}

export default firebaseApp;

import { publicFirebase } from "./firebase-public";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
// Explicit local-only emulator mode for development tests; never used in a production build.
export const emulatorMode =
  import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATOR === "true";
const config = emulatorMode
  ? {
      apiKey: "demo-key",
      authDomain: "demo-haircode.firebaseapp.com",
      projectId: "demo-haircode",
      appId: "demo-haircode",
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY || publicFirebase.apiKey,
      authDomain:
        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || publicFirebase.authDomain,
      projectId:
        import.meta.env.VITE_FIREBASE_PROJECT_ID || publicFirebase.projectId,
      appId: import.meta.env.VITE_FIREBASE_APP_ID || publicFirebase.appId,
    };
export const firebaseReady = Boolean(
  config.apiKey && config.authDomain && config.projectId && config.appId,
);
const app = firebaseReady ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

if (emulatorMode && auth && db) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

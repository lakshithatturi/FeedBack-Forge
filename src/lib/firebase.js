import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  setPersistence, 
  browserLocalPersistence 
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const env = import.meta.env || {};

const rawApiKey = env.VITE_FIREBASE_API_KEY;
const hasValidKey = !!(
  rawApiKey && 
  typeof rawApiKey === "string" && 
  rawApiKey.length > 20 && 
  !rawApiKey.includes("DummyKey")
);

const firebaseConfig = {
  apiKey: rawApiKey || "AIzaSyDummyKeyForFeedbackForgeTesting123",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "feedbackforge-app.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "feedbackforge-app",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "feedbackforge-app.appspot.com",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789012",
  appId: env.VITE_FIREBASE_APP_ID || "1:123456789012:web:abcdef123456"
};

let app;
let auth;
let db;
let isFirebaseAvailable = false;

if (hasValidKey) {
  try {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }
    auth = getAuth(app);
    db = getFirestore(app);
    
    setPersistence(auth, browserLocalPersistence).catch((err) => {
      console.warn("Firebase persistence error:", err);
    });
    
    isFirebaseAvailable = true;
  } catch (e) {
    console.warn("Firebase Client SDK initialized with fallback handler:", e);
    isFirebaseAvailable = false;
  }
} else {
  console.info("Firebase API key not configured or dummy; running in local storage mode.");
}

export { app, auth, db, isFirebaseAvailable };

export function getAuthErrorMessage(code) {
  if (code.includes("api-key") || code.includes("invalid-api-key")) {
    return "Firebase authentication is currently running in offline mode.";
  }
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Please check your spelling or sign up.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please verify your credentials and try again.';
    case 'auth/weak-password':
      return 'Your password must be at least 8 characters long.';
    case 'auth/too-many-requests':
      return 'Too many failed login attempts. Access to this account has been temporarily disabled. Try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    case 'auth/requires-recent-login':
      return 'Please log in again to perform this security operation.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    default:
      return 'An unexpected authentication error occurred. Please try again.';
  }
}

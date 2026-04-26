import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCFf5bR63ZNvmaPksT7iVYkjxZnC7KFv6I",
  authDomain: "zoo-study-platform.firebaseapp.com",
  projectId: "zoo-study-platform",
  storageBucket: "zoo-study-platform.firebasestorage.app",
  messagingSenderId: "769083871530",
  appId: "1:769083871530:web:b53b9e0655e789d6250e53",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Analytics initialises only when measurementId is present in Firebase console config
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (_) {}
export { analytics };

// Enable offline persistence so the app continues to work on poor connections.
// Silently handles the two expected failure cases.
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    // Multiple tabs open — persistence only works in one tab at a time
    console.warn('Firestore offline persistence disabled: multiple tabs open.');
  } else if (err.code === 'unimplemented') {
    // Browser does not support IndexedDB
    console.warn('Firestore offline persistence not supported in this browser.');
  }
});

export default app;

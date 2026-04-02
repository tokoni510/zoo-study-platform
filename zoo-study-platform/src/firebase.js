// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCFf5bR63ZNvmaPksT7iVYkjxZnC7KFv6I",
  authDomain: "zoo-study-platform.firebaseapp.com",
  projectId: "zoo-study-platform",
  storageBucket: "zoo-study-platform.firebasestorage.app",
  messagingSenderId: "769083871530",
  appId: "1:769083871530:web:b53b9e0655e789d6250e53",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;

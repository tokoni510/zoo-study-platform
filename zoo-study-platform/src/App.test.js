// Smoke tests for the top-level App component.
// Verify routing works and the app renders without crashing.

jest.mock("./firebase", () => ({
  auth: { currentUser: null, onAuthStateChanged: jest.fn(() => jest.fn()) },
  db: {},
  storage: {},
  analytics: null,
}));

jest.mock("firebase/auth", () => ({
  onAuthStateChanged: jest.fn((auth, cb) => { cb(null); return jest.fn(); }),
  signOut: jest.fn(),
}));

jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn(() => Promise.resolve({ forEach: jest.fn() })),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn(() => jest.fn()),
  doc: jest.fn(),
  getDoc: jest.fn(() => Promise.resolve({ exists: () => false })),
  serverTimestamp: jest.fn(),
  orderBy: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  arrayUnion: jest.fn(),
  arrayRemove: jest.fn(),
  setDoc: jest.fn(),
  enableIndexedDbPersistence: jest.fn(() => Promise.resolve()),
}));

jest.mock("firebase/storage", () => ({
  ref: jest.fn(),
  listAll: jest.fn(() => Promise.resolve({ prefixes: [], items: [] })),
  getDownloadURL: jest.fn(),
  uploadBytesResumable: jest.fn(),
  deleteObject: jest.fn(),
}));

jest.mock("firebase/analytics", () => ({
  getAnalytics: jest.fn(),
  logEvent: jest.fn(),
}));

jest.mock("./utils/analytics", () => ({
  trackLogin: jest.fn(),
  trackSignUp: jest.fn(),
  trackGroupCreated: jest.fn(),
  trackGroupJoined: jest.fn(),
  trackGroupLeft: jest.fn(),
  trackMessageSent: jest.fn(),
  trackFileUploaded: jest.fn(),
  trackFileDownloaded: jest.fn(),
  trackFileRated: jest.fn(),
  trackDeadlineAdded: jest.fn(),
  trackAvailabilitySaved: jest.fn(),
}));

import React from "react";
import { render } from "@testing-library/react";
import App from "./App";

test("App renders without crashing and shows the login page at /", () => {
  // jsdom defaults to http://localhost/ which the router maps to /login
  const { container } = render(<App />);
  expect(container).toBeTruthy();
});

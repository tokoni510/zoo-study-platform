jest.mock('../firebase', () => ({ auth: {}, db: {} }));
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  updateProfile: jest.fn(),
}));
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  setDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
}));
jest.mock('../utils/firebaseError', () => ({
  getFriendlyError: jest.fn((e) => e.message),
}));
jest.mock('../utils/analytics', () => ({
  trackLogin: jest.fn(),
  trackSignUp: jest.fn(),
}));

import { signUp, logIn, logOut } from './auth';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import { setDoc } from 'firebase/firestore';
import { getFriendlyError } from '../utils/firebaseError';

const mockUser = { uid: 'u1', displayName: 'Alice', email: 'a@b.com' };

beforeEach(() => {
  jest.clearAllMocks();
  getFriendlyError.mockImplementation((e) => e?.message || 'error');
});

describe('signUp', () => {
  it('returns success and user on valid signup', async () => {
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser });
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    const result = await signUp('a@b.com', 'pass123', 'Alice');

    expect(result.success).toBe(true);
    expect(result.user).toBe(mockUser);
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith({}, 'a@b.com', 'pass123');
  });

  it('calls updateProfile and setDoc on success', async () => {
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser });
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    await signUp('a@b.com', 'pass123', 'Alice');

    expect(updateProfile).toHaveBeenCalledWith(mockUser, { displayName: 'Alice' });
    expect(setDoc).toHaveBeenCalled();
  });

  it('returns error when createUserWithEmailAndPassword fails', async () => {
    createUserWithEmailAndPassword.mockRejectedValue(new Error('Email already in use'));

    const result = await signUp('a@b.com', 'pass123', 'Alice');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Email already in use');
  });

  it('returns error when setDoc fails', async () => {
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser });
    updateProfile.mockResolvedValue();
    setDoc.mockRejectedValue(new Error('Firestore write failed'));

    const result = await signUp('a@b.com', 'pass123', 'Alice');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Firestore write failed');
  });
});

describe('logIn', () => {
  it('returns success with user on valid credentials', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user: mockUser });

    const result = await logIn('a@b.com', 'pass123');

    expect(result.success).toBe(true);
    expect(result.user).toBe(mockUser);
  });

  it('calls signInWithEmailAndPassword with correct args', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user: mockUser });

    await logIn('a@b.com', 'pass123');

    expect(signInWithEmailAndPassword).toHaveBeenCalledWith({}, 'a@b.com', 'pass123');
  });

  it('returns error on wrong credentials', async () => {
    signInWithEmailAndPassword.mockRejectedValue(new Error('Wrong password'));

    const result = await logIn('a@b.com', 'wrong');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Wrong password');
  });

  it('returns error on network failure', async () => {
    signInWithEmailAndPassword.mockRejectedValue(new Error('Network error'));

    const result = await logIn('a@b.com', 'pass123');

    expect(result.success).toBe(false);
  });
});

describe('logOut', () => {
  it('returns success when signOut resolves', async () => {
    fbSignOut.mockResolvedValue();

    const result = await logOut();

    expect(result.success).toBe(true);
  });

  it('calls signOut with auth instance', async () => {
    fbSignOut.mockResolvedValue();

    await logOut();

    expect(fbSignOut).toHaveBeenCalledWith({});
  });

  it('returns error when signOut fails', async () => {
    fbSignOut.mockRejectedValue(new Error('Sign out failed'));

    const result = await logOut();

    expect(result.success).toBe(false);
    expect(result.error).toBe('Sign out failed');
  });
});

jest.mock('../firebase', () => ({
  auth: { currentUser: null },
  db: {},
  storage: {},
}));
jest.mock('firebase/auth', () => ({
  updateProfile: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
}));
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  setDoc: jest.fn(),
}));
jest.mock('firebase/storage', () => ({
  ref: jest.fn(),
  uploadBytes: jest.fn(),
  getDownloadURL: jest.fn(),
  deleteObject: jest.fn(),
}));

import { updateUserCredentials, uploadProfilePhoto, deleteProfilePhoto } from './profile';
import { updateProfile, updateEmail, updatePassword } from 'firebase/auth';
import { setDoc } from 'firebase/firestore';
import { uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import * as firebase from '../firebase';

beforeEach(() => {
  jest.clearAllMocks();
  firebase.auth.currentUser = {
    uid: 'u1',
    displayName: 'Alice',
    email: 'alice@test.com',
    photoURL: null,
  };
});

describe('updateUserCredentials', () => {
  it('returns error when no user is logged in', async () => {
    firebase.auth.currentUser = null;

    const result = await updateUserCredentials({ newName: 'Bob' });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/no user/i);
  });

  it('updates display name when changed', async () => {
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    await updateUserCredentials({ newName: 'Bobby' });

    expect(updateProfile).toHaveBeenCalledWith(
      firebase.auth.currentUser,
      { displayName: 'Bobby' }
    );
  });

  it('skips updateProfile when name is unchanged', async () => {
    setDoc.mockResolvedValue();

    await updateUserCredentials({ newName: 'Alice' });

    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('updates email when changed', async () => {
    updateEmail.mockResolvedValue();
    setDoc.mockResolvedValue();

    await updateUserCredentials({ newEmail: 'new@test.com' });

    expect(updateEmail).toHaveBeenCalledWith(firebase.auth.currentUser, 'new@test.com');
  });

  it('skips updateEmail when email is unchanged', async () => {
    setDoc.mockResolvedValue();

    await updateUserCredentials({ newEmail: 'alice@test.com' });

    expect(updateEmail).not.toHaveBeenCalled();
  });

  it('updates password when provided', async () => {
    updatePassword.mockResolvedValue();
    setDoc.mockResolvedValue();

    await updateUserCredentials({ newPassword: 'newpass123' });

    expect(updatePassword).toHaveBeenCalledWith(firebase.auth.currentUser, 'newpass123');
  });

  it('returns success when all updates succeed', async () => {
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    const result = await updateUserCredentials({ newName: 'Bobby' });

    expect(result.success).toBe(true);
  });

  it('returns error on failure', async () => {
    updateProfile.mockRejectedValue(new Error('Auth error'));

    const result = await updateUserCredentials({ newName: 'Bobby' });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Auth error');
  });
});

describe('uploadProfilePhoto', () => {
  const makeImageFile = (type = 'image/jpeg', size = 1024) => ({
    type,
    size,
    name: 'photo.jpg',
  });

  it('returns error when no file provided', async () => {
    const result = await uploadProfilePhoto('u1', null);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/no file/i);
  });

  it('returns error for non-image file', async () => {
    const result = await uploadProfilePhoto('u1', makeImageFile('application/pdf'));

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/image/i);
  });

  it('returns error for file over 5MB', async () => {
    const result = await uploadProfilePhoto('u1', makeImageFile('image/jpeg', 6 * 1024 * 1024));

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/5MB/i);
  });

  it('uploads file and returns download URL on success', async () => {
    uploadBytes.mockResolvedValue();
    getDownloadURL.mockResolvedValue('https://example.com/photo.jpg');
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    const result = await uploadProfilePhoto('u1', makeImageFile());

    expect(result.success).toBe(true);
    expect(result.photoURL).toBe('https://example.com/photo.jpg');
  });

  it('returns error on upload failure', async () => {
    uploadBytes.mockRejectedValue(new Error('Upload failed'));

    const result = await uploadProfilePhoto('u1', makeImageFile());

    expect(result.success).toBe(false);
    expect(result.error).toBe('Upload failed');
  });
});

describe('deleteProfilePhoto', () => {
  it('deletes photo and returns success', async () => {
    deleteObject.mockResolvedValue();
    updateProfile.mockResolvedValue();
    setDoc.mockResolvedValue();

    const result = await deleteProfilePhoto('u1');

    expect(result.success).toBe(true);
    expect(deleteObject).toHaveBeenCalled();
  });

  it('returns error on storage failure', async () => {
    deleteObject.mockRejectedValue(new Error('Object not found'));

    const result = await deleteProfilePhoto('u1');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Object not found');
  });
});

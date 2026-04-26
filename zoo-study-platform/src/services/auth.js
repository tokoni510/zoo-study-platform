import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { getFriendlyError } from '../utils/firebaseError';
import { trackLogin, trackSignUp } from '../utils/analytics';

export const signUp = async (email, password, displayName) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    await updateProfile(userCredential.user, { displayName });

    await setDoc(doc(db, 'users', userCredential.user.uid), {
      displayName,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    trackSignUp();
    return { success: true, user: userCredential.user };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const logIn = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    trackLogin();
    return { success: true, user: userCredential.user };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const logOut = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

import {
  doc, setDoc, getDocs,
  collection, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getFriendlyError } from '../utils/firebaseError';

export const saveAvailability = async (groupId, userId, userName, slots) => {
  try {
    await setDoc(doc(db, 'groups', groupId, 'availability', userId), {
      userId,
      userName,
      slots,
      updatedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const getGroupAvailability = async (groupId) => {
  try {
    const snap = await getDocs(collection(db, 'groups', groupId, 'availability'));
    const availability = snap.docs.map((d) => d.data());
    return { success: true, availability };
  } catch (error) {
    return { success: false, availability: [], error: getFriendlyError(error) };
  }
};

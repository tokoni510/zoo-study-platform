import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getFriendlyError } from '../utils/firebaseError';
import { withRetry } from '../utils/retry';
import { trackMessageSent } from '../utils/analytics';

export const sendMessage = async (groupId, userId, userName, text) => {
  try {
    if (!text.trim()) {
      return { success: false, error: 'Message cannot be empty.' };
    }

    await withRetry(() =>
      addDoc(collection(db, 'messages'), {
        groupId,
        userId,
        userName,
        text: text.trim(),
        timestamp: serverTimestamp(),
      })
    );

    trackMessageSent(groupId);
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const subscribeToMessages = (groupId, callback, onError = () => {}) => {
  const q = query(collection(db, 'messages'), where('groupId', '==', groupId));

  return onSnapshot(
    q,
    (querySnapshot) => {
      const messages = [];
      querySnapshot.forEach((doc) => messages.push({ id: doc.id, ...doc.data() }));
      messages.sort((a, b) => {
        const aTime = a.timestamp?.toMillis?.() ?? 0;
        const bTime = b.timestamp?.toMillis?.() ?? 0;
        return aTime - bTime;
      });
      callback(messages);
    },
    (error) => {
      onError(getFriendlyError(error));
      callback([]);
    },
  );
};

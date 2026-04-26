import {
  collection, addDoc, getDocs, deleteDoc,
  doc, serverTimestamp, query, orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getFriendlyError } from '../utils/firebaseError';

export const addDeadline = async (groupId, title, dateString, userId, userName) => {
  try {
    const ref = await addDoc(collection(db, 'groups', groupId, 'deadlines'), {
      title: title.trim(),
      date: new Date(dateString),
      createdBy: userId,
      createdByName: userName,
      createdAt: serverTimestamp(),
    });
    return { success: true, id: ref.id };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const getDeadlines = async (groupId) => {
  try {
    const q = query(
      collection(db, 'groups', groupId, 'deadlines'),
      orderBy('date', 'asc'),
    );
    const snap = await getDocs(q);
    const deadlines = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      date: d.data().date?.toDate(),
    }));
    return { success: true, deadlines };
  } catch (error) {
    return { success: false, deadlines: [], error: getFriendlyError(error) };
  }
};

export const deleteDeadline = async (groupId, deadlineId) => {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'deadlines', deadlineId));
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';

// Send a message to a group
export const sendMessage = async (groupId, userId, userName, text) => {
  try {
    if (!text.trim()) {
      return { success: false, error: 'Message cannot be empty' };
    }

    const messageRef = await addDoc(collection(db, 'messages'), {
      groupId: groupId,
      userId: userId,
      userName: userName,
      text: text.trim(),
      timestamp: serverTimestamp()
    });
    
    return { success: true, messageId: messageRef.id };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
};

// Get messages for a group with real-time updates
export const subscribeToMessages = (groupId, callback, onError = () => {}) => {
  const q = query(
    collection(db, 'messages'),
    where('groupId', '==', groupId)
  );

  // Return unsubscribe function
  return onSnapshot(q, (querySnapshot) => {
    const messages = [];
    querySnapshot.forEach((doc) => {
      messages.push({
        id: doc.id,
        ...doc.data()
      });
    });

    messages.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() ?? 0;
      const bTime = b.timestamp?.toMillis?.() ?? 0;
      return aTime - bTime;
    });

    callback(messages);
  }, (error) => {
    console.error('Error subscribing to messages:', error);
    onError(error);
    callback([]);
  });
};
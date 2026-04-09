import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  getDocs,
  limit
} from 'firebase/firestore';
import { db } from '../firebase';

// Send a direct message
export const sendDirectMessage = async (senderId, recipientId, text) => {
  try {
    if (!text.trim()) {
      return { success: false, error: 'Message cannot be empty' };
    }

    const messageRef = await addDoc(collection(db, 'directMessages'), {
      senderId: senderId,
      recipientId: recipientId,
      text: text.trim(),
      timestamp: serverTimestamp(),
      read: false
    });

    return { success: true, messageId: messageRef.id };
  } catch (error) {
    console.error('Error sending direct message:', error);
    return { success: false, error: error.message };
  }
};

// Subscribe to direct messages between two users
export const subscribeToDirectMessages = (userId1, userId2, callback) => {
  const q = query(
    collection(db, 'directMessages'),
    where('senderId', 'in', [userId1, userId2]),
    where('recipientId', 'in', [userId1, userId2])
  );

  return onSnapshot(q, (querySnapshot) => {
    const messages = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filter to only messages between these two users
      if ((data.senderId === userId1 && data.recipientId === userId2) ||
          (data.senderId === userId2 && data.recipientId === userId1)) {
        messages.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Sort by timestamp
    messages.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() ?? 0;
      const bTime = b.timestamp?.toMillis?.() ?? 0;
      return aTime - bTime;
    });

    callback(messages);
  }, (error) => {
    console.error('Error subscribing to direct messages:', error);
    callback([]);
  });
};

// Get conversations list (most recent message with each friend)
export const subscribeToConversations = (userId, callback) => {
  const q = query(
    collection(db, 'directMessages'),
    where('senderId', '==', userId),
    orderBy('timestamp', 'desc'),
    limit(100)
  );

  return onSnapshot(q, async (querySnapshot) => {
    const conversations = new Map();

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const otherUserId = data.recipientId;
      
      if (!conversations.has(otherUserId)) {
        conversations.set(otherUserId, {
          lastMessage: data,
          timestamp: data.timestamp
        });
      }
    });

    // Get incoming messages as well
    const incomingQ = query(
      collection(db, 'directMessages'),
      where('recipientId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const incomingSnapshot = await getDocs(incomingQ);
    incomingSnapshot.forEach((doc) => {
      const data = doc.data();
      const otherUserId = data.senderId;
      
      if (!conversations.has(otherUserId)) {
        conversations.set(otherUserId, {
          lastMessage: data,
          timestamp: data.timestamp
        });
      } else {
        // Update if this message is newer
        if (data.timestamp?.toMillis?.() > conversations.get(otherUserId).timestamp?.toMillis?.()) {
          conversations.set(otherUserId, {
            lastMessage: data,
            timestamp: data.timestamp
          });
        }
      }
    });

    const result = Array.from(conversations.entries()).map(([userId, conv]) => ({
      userId,
      lastMessage: conv.lastMessage,
      timestamp: conv.timestamp
    }));

    result.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() ?? 0;
      const bTime = b.timestamp?.toMillis?.() ?? 0;
      return bTime - aTime;
    });

    callback(result);
  });
};

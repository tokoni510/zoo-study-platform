import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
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
  const q1 = query(
    collection(db, 'directMessages'),
    where('senderId', '==', userId1),
    where('recipientId', '==', userId2)
  );

  const q2 = query(
    collection(db, 'directMessages'),
    where('senderId', '==', userId2),
    where('recipientId', '==', userId1)
  );

  let snapshot1 = [];
  let snapshot2 = [];

  const updateMessages = () => {
    const messages = [...snapshot1, ...snapshot2];
    messages.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() ?? 0;
      const bTime = b.timestamp?.toMillis?.() ?? 0;
      return aTime - bTime;
    });
    callback(messages);
  };

  const unsubscribe1 = onSnapshot(q1, (querySnapshot) => {
    snapshot1 = [];
    querySnapshot.forEach((doc) => {
      snapshot1.push({ id: doc.id, ...doc.data() });
    });
    updateMessages();
  }, (error) => {
    console.error('Error subscribing to direct messages:', error);
    callback([]);
  });

  const unsubscribe2 = onSnapshot(q2, (querySnapshot) => {
    snapshot2 = [];
    querySnapshot.forEach((doc) => {
      snapshot2.push({ id: doc.id, ...doc.data() });
    });
    updateMessages();
  }, (error) => {
    console.error('Error subscribing to direct messages:', error);
    callback([]);
  });

  return () => {
    unsubscribe1();
    unsubscribe2();
  };
};

// Get conversations list (most recent message with each friend)
export const subscribeToConversations = (userId, callback) => {
  const outgoingQuery = query(
    collection(db, 'directMessages'),
    where('senderId', '==', userId),
    orderBy('timestamp', 'desc'),
    limit(100)
  );

  const incomingQuery = query(
    collection(db, 'directMessages'),
    where('recipientId', '==', userId),
    orderBy('timestamp', 'desc'),
    limit(100)
  );

  let outgoingMessages = [];
  let incomingMessages = [];

  const updateConversations = () => {
    const conversations = new Map();

    const addOrUpdate = (message, otherUserId) => {
      const existing = conversations.get(otherUserId);
      const messageTime = message.timestamp?.toMillis?.() ?? 0;
      const existingTime = existing?.timestamp?.toMillis?.() ?? 0;

      if (!existing || messageTime > existingTime) {
        conversations.set(otherUserId, {
          lastMessage: message,
          timestamp: message.timestamp
        });
      }
    };

    outgoingMessages.forEach((message) => {
      addOrUpdate(message, message.recipientId);
    });

    incomingMessages.forEach((message) => {
      addOrUpdate(message, message.senderId);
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
  };

  const unsubscribeOutgoing = onSnapshot(
    outgoingQuery,
    (querySnapshot) => {
      outgoingMessages = [];
      querySnapshot.forEach((doc) => {
        outgoingMessages.push({ id: doc.id, ...doc.data() });
      });
      updateConversations();
    },
    (error) => {
      console.error('Error subscribing to outgoing conversations:', error);
      callback([]);
    }
  );

  const unsubscribeIncoming = onSnapshot(
    incomingQuery,
    (querySnapshot) => {
      incomingMessages = [];
      querySnapshot.forEach((doc) => {
        incomingMessages.push({ id: doc.id, ...doc.data() });
      });
      updateConversations();
    },
    (error) => {
      console.error('Error subscribing to incoming conversations:', error);
      callback([]);
    }
  );

  return () => {
    unsubscribeOutgoing();
    unsubscribeIncoming();
  };
};

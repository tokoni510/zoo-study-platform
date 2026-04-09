import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebase';

// Send a friend request
export const sendFriendRequest = async (fromUserId, toUserId) => {
  try {
    // Check if request already exists
    const q = query(
      collection(db, 'friendships'),
      where('fromUserId', '==', fromUserId),
      where('toUserId', '==', toUserId),
      where('status', '==', 'pending')
    );
    const existing = await getDocs(q);
    
    if (!existing.empty) {
      return { success: false, error: 'Friend request already sent' };
    }

    // Check if already friends
    const friendQuery = query(
      collection(db, 'friendships'),
      where('status', '==', 'accepted'),
      where('fromUserId', 'in', [fromUserId, toUserId]),
      where('toUserId', 'in', [fromUserId, toUserId])
    );
    const friendResult = await getDocs(friendQuery);
    
    if (!friendResult.empty) {
      return { success: false, error: 'Already friends' };
    }

    await addDoc(collection(db, 'friendships'), {
      fromUserId: fromUserId,
      toUserId: toUserId,
      status: 'pending',
      createdAt: serverTimestamp()
    });

    return { success: true };
  } catch (error) {
    console.error('Error sending friend request:', error);
    return { success: false, error: error.message };
  }
};

// Accept a friend request
export const acceptFriendRequest = async (friendshipId) => {
  try {
    const friendshipRef = doc(db, 'friendships', friendshipId);
    await updateDoc(friendshipRef, {
      status: 'accepted',
      acceptedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error accepting friend request:', error);
    return { success: false, error: error.message };
  }
};

// Decline a friend request
export const declineFriendRequest = async (friendshipId) => {
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
    return { success: true };
  } catch (error) {
    console.error('Error declining friend request:', error);
    return { success: false, error: error.message };
  }
};

// Remove a friend
export const removeFriend = async (userId1, userId2) => {
  try {
    const q = query(
      collection(db, 'friendships'),
      where('status', '==', 'accepted')
    );
    const snapshot = await getDocs(q);
    
    let toDelete = null;
    snapshot.forEach((doc) => {
      const data = doc.data();
      if ((data.fromUserId === userId1 && data.toUserId === userId2) ||
          (data.fromUserId === userId2 && data.toUserId === userId1)) {
        toDelete = doc.id;
      }
    });

    if (toDelete) {
      await deleteDoc(doc(db, 'friendships', toDelete));
      return { success: true };
    }
    
    return { success: false, error: 'Friendship not found' };
  } catch (error) {
    console.error('Error removing friend:', error);
    return { success: false, error: error.message };
  }
};

// Get friend requests for a user
export const subscribeToPendingRequests = (userId, callback) => {
  const q = query(
    collection(db, 'friendships'),
    where('toUserId', '==', userId),
    where('status', '==', 'pending')
  );

  return onSnapshot(q, (snapshot) => {
    const requests = [];
    snapshot.forEach((doc) => {
      requests.push({ id: doc.id, ...doc.data() });
    });
    callback(requests);
  });
};

// Get friends list
export const subscribeToFriends = (userId, callback) => {
  const q = query(
    collection(db, 'friendships'),
    where('status', '==', 'accepted')
  );

  return onSnapshot(q, (snapshot) => {
    const friends = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      const friendId = data.fromUserId === userId ? data.toUserId : data.fromUserId;
      friends.push({
        id: doc.id,
        friendId: friendId,
        ...data
      });
    });
    callback(friends);
  });
};

// Check if users are friends
export const areFriends = async (userId1, userId2) => {
  try {
    const q = query(
      collection(db, 'friendships'),
      where('status', '==', 'accepted')
    );
    const snapshot = await getDocs(q);
    
    let found = false;
    snapshot.forEach((doc) => {
      const data = doc.data();
      if ((data.fromUserId === userId1 && data.toUserId === userId2) ||
          (data.fromUserId === userId2 && data.toUserId === userId1)) {
        found = true;
      }
    });
    
    return found;
  } catch (error) {
    console.error('Error checking friendship:', error);
    return false;
  }
};

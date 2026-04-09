import {
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  getDoc
} from 'firebase/firestore';
// eslint-disable-next-line no-unused-vars
import { db } from '../firebase';

// Invite a user to a group
export const inviteUserToGroup = async (groupId, userId, userName) => {
  try {
    const groupRef = doc(db, 'groups', groupId);
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) {
      return { success: false, error: 'Group not found' };
    }

    const group = groupDoc.data();

    // Check if user already a member
    if (group.members && group.members.includes(userId)) {
      return { success: false, error: 'User is already a member' };
    }

    // Update group with new member
    await updateDoc(groupRef, {
      members: arrayUnion(userId),
      memberNames: arrayUnion(userName),
      memberCount: (group.memberCount || 0) + 1
    });

    return { success: true };
  } catch (error) {
    console.error('Error inviting user to group:', error);
    return { success: false, error: error.message };
  }
};

// Remove user from group
export const removeUserFromGroup = async (groupId, userId, userName) => {
  try {
    const groupRef = doc(db, 'groups', groupId);
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) {
      return { success: false, error: 'Group not found' };
    }

    const group = groupDoc.data();

    await updateDoc(groupRef, {
      members: arrayRemove(userId),
      memberNames: arrayRemove(userName),
      memberCount: Math.max(0, (group.memberCount || 1) - 1)
    });

    return { success: true };
  } catch (error) {
    console.error('Error removing user from group:', error);
    return { success: false, error: error.message };
  }
};

// Get friends not in a group
export const getFriendsNotInGroup = async (groupId, userId, friendsList) => {
  try {
    const groupRef = doc(db, 'groups', groupId);
    const groupDoc = await getDoc(groupRef);

    if (!groupDoc.exists()) {
      return { success: false, error: 'Group not found', friends: [] };
    }

    const group = groupDoc.data();
    const groupMembers = group.members || [];

    // Filter friends who are not already in the group
    const availableFriends = friendsList.filter(
      (friend) => !groupMembers.includes(friend.friendId)
    );

    return { success: true, friends: availableFriends };
  } catch (error) {
    console.error('Error getting available friends:', error);
    return { success: false, error: error.message, friends: [] };
  }
};

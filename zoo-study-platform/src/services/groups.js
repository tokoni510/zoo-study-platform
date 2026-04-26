import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  query,
  where,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { getFriendlyError } from "../utils/firebaseError";
import { withRetry } from "../utils/retry";
import {
  trackGroupCreated,
  trackGroupJoined,
  trackGroupLeft,
} from "../utils/analytics";

export const createGroup = async (groupData, userId, userName) => {
  try {
    const groupRef = await withRetry(() =>
      addDoc(collection(db, "groups"), {
        name: groupData.name,
        subject: groupData.subject,
        description: groupData.description,
        createdBy: userId,
        createdByName: userName,
        members: [userId],
        memberNames: [userName],
        createdAt: serverTimestamp(),
        memberCount: 1,
        private: false,
      })
    );
    trackGroupCreated(groupRef.id);
    return { success: true, groupId: groupRef.id };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const getAllGroups = async () => {
  try {
    const querySnapshot = await withRetry(() => getDocs(collection(db, "groups")));
    const groups = [];
    querySnapshot.forEach((doc) => {
      const groupData = { id: doc.id, ...doc.data() };
      if (groupData.private !== true) groups.push(groupData);
    });
    return { success: true, groups };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const getUserGroups = async (userId) => {
  try {
    const q = query(collection(db, "groups"), where("members", "array-contains", userId));
    const querySnapshot = await withRetry(() => getDocs(q));
    const groups = [];
    querySnapshot.forEach((doc) => groups.push({ id: doc.id, ...doc.data() }));
    return { success: true, groups };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const joinGroup = async (groupId, userId, userName) => {
  try {
    const groupRef = doc(db, "groups", groupId);
    const groupDoc = await withRetry(() => getDoc(groupRef));

    if (!groupDoc.exists()) {
      return { success: false, error: "Group not found." };
    }

    const groupData = groupDoc.data();
    if (groupData.members.includes(userId)) {
      return { success: false, error: "You are already a member of this group." };
    }

    await withRetry(() =>
      updateDoc(groupRef, {
        members: arrayUnion(userId),
        memberNames: arrayUnion(userName),
        memberCount: (groupData.memberCount || groupData.members.length) + 1,
      })
    );

    trackGroupJoined(groupId);
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const leaveGroup = async (groupId, userId) => {
  try {
    const groupRef = doc(db, "groups", groupId);
    const groupDoc = await withRetry(() => getDoc(groupRef));

    if (!groupDoc.exists()) {
      return { success: false, error: "Group not found." };
    }

    const groupData = groupDoc.data();

    if (!groupData.members.includes(userId)) {
      return { success: false, error: "You are not a member of this group." };
    }

    if (groupData.createdBy === userId) {
      return { success: false, error: "Group creators cannot leave. Delete the group instead." };
    }

    const memberIndex = groupData.members.indexOf(userId);
    const updatedMembers = groupData.members.filter((id) => id !== userId);
    const updatedNames = Array.isArray(groupData.memberNames)
      ? groupData.memberNames.filter((_, i) => i !== memberIndex)
      : [];

    await withRetry(() =>
      updateDoc(groupRef, {
        members: updatedMembers,
        memberNames: updatedNames,
        memberCount: Math.max((groupData.memberCount || groupData.members.length) - 1, 0),
      })
    );

    trackGroupLeft(groupId);
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const editGroup = async (groupId, updates) => {
  try {
    await withRetry(() =>
      updateDoc(doc(db, "groups", groupId), { ...updates, updatedAt: serverTimestamp() })
    );
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const deleteGroup = async (groupId) => {
  try {
    await withRetry(() => deleteDoc(doc(db, "groups", groupId)));
    return { success: true };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

export const getGroupById = async (groupId) => {
  try {
    const groupDoc = await withRetry(() => getDoc(doc(db, "groups", groupId)));
    if (groupDoc.exists()) {
      return { success: true, group: { id: groupDoc.id, ...groupDoc.data() } };
    }
    return { success: false, error: "Group not found." };
  } catch (error) {
    return { success: false, error: getFriendlyError(error) };
  }
};

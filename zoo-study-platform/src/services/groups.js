import {
  collection,
  addDoc,
  getDocs,
  doc,
  arrayUnion,
  arrayRemove,
  query,
  where,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { db } from "../firebase";

// Create a new study group
export const createGroup = async (groupData, userId, userName) => {
  try {
    const groupRef = await addDoc(collection(db, "groups"), {
      name: groupData.name,
      subject: groupData.subject,
      description: groupData.description,
      createdBy: userId,
      createdByName: userName,
      members: [userId],
      memberNames: [userName],
      createdAt: serverTimestamp(),
      memberCount: 1,
    });

    return { success: true, groupId: groupRef.id };
  } catch (error) {
    console.error("Error creating group:", error);
    return { success: false, error: error.message };
  }
};

// Get all groups
export const getAllGroups = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "groups"));
    const groups = [];

    querySnapshot.forEach((doc) => {
      groups.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return { success: true, groups };
  } catch (error) {
    console.error("Error getting groups:", error);
    return { success: false, error: error.message };
  }
};

// Get groups user is a member of
export const getUserGroups = async (userId) => {
  try {
    const q = query(
      collection(db, "groups"),
      where("members", "array-contains", userId),
    );

    const querySnapshot = await getDocs(q);
    const groups = [];

    querySnapshot.forEach((doc) => {
      groups.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return { success: true, groups };
  } catch (error) {
    console.error("Error getting user groups:", error);
    return { success: false, error: error.message };
  }
};

// Join a group
export const joinGroup = async (groupId, userId, userName) => {
  try {
    const groupRef = doc(db, "groups", groupId);

    await runTransaction(db, async (transaction) => {
      const groupDoc = await transaction.get(groupRef);

      if (!groupDoc.exists()) {
        throw new Error("Group not found");
      }

      const data = groupDoc.data();
      if (data.members.includes(userId)) {
        throw new Error("You are already a member of this group");
      }

      transaction.update(groupRef, {
        members: arrayUnion(userId),
        memberNames: arrayUnion(userName),
        memberCount: (data.memberCount || data.members.length || 0) + 1,
      });
    });

    return { success: true };
  } catch (error) {
    console.error("Error joining group:", error);
    return { success: false, error: error.message };
  }
};

// Leave a group
export const leaveGroup = async (groupId, userId, userName) => {
  try {
    const groupRef = doc(db, "groups", groupId);

    await runTransaction(db, async (transaction) => {
      const groupDoc = await transaction.get(groupRef);

      if (!groupDoc.exists()) {
        throw new Error("Group not found");
      }

      const data = groupDoc.data();
      if (!data.members.includes(userId)) {
        throw new Error("You are not a member of this group");
      }

      transaction.update(groupRef, {
        members: arrayRemove(userId),
        memberNames: arrayRemove(userName),
        memberCount: Math.max((data.memberCount || data.members.length || 1) - 1, 0),
      });
    });

    return { success: true };
  } catch (error) {
    console.error("Error leaving group:", error);
    return { success: false, error: error.message };
  }
};

// Edit group information (creator only)
export const editGroup = async (groupId, groupData) => {
  try {
    const groupRef = doc(db, "groups", groupId);
    await updateDoc(groupRef, {
      name: groupData.name,
      subject: groupData.subject,
      description: groupData.description,
    });
    return { success: true };
  } catch (error) {
    console.error("Error editing group:", error);
    return { success: false, error: error.message };
  }
};

// Delete a group (creator only)
export const deleteGroup = async (groupId) => {
  try {
    const groupRef = doc(db, "groups", groupId);
    await deleteDoc(groupRef);
    return { success: true };
  } catch (error) {
    console.error("Error deleting group:", error);
    return { success: false, error: error.message };
  }
};

// Get single group details
export const getGroupById = async (groupId) => {
  try {
    const groupRef = doc(db, "groups", groupId);
    const groupDoc = await getDoc(groupRef);

    if (groupDoc.exists()) {
      return {
        success: true,
        group: { id: groupDoc.id, ...groupDoc.data() },
      };
    } else {
      return { success: false, error: "Group not found" };
    }
  } catch (error) {
    console.error("Error getting group:", error);
    return { success: false, error: error.message };
  }
};

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
  query,
  where,
  getDoc,
  serverTimestamp,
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
      where("members", "array-contains", userId)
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

    // Check if user is already a member
    const groupDoc = await getDoc(groupRef);
    if (groupDoc.exists()) {
      const groupData = groupDoc.data();
      if (groupData.members.includes(userId)) {
        return {
          success: false,
          error: "You are already a member of this group",
        };
      }
    }

    await updateDoc(groupRef, {
      members: arrayUnion(userId),
      memberNames: arrayUnion(userName),
      memberCount: groupDoc.data().members.length + 1,
    });

    return { success: true };
  } catch (error) {
    console.error("Error joining group:", error);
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

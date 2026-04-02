import { updateProfile } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

// Update user's display name in Firebase Auth
export const updateUserName = async (newName) => {
  try {
    const user = auth.currentUser;
    if (user) {
      await updateProfile(user, {
        displayName: newName,
      });

      // Also update in Firestore user document
      await setDoc(
        doc(db, "users", user.uid),
        {
          displayName: newName,
          email: user.email,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      return { success: true };
    }
    return { success: false, error: "No user logged in" };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get user profile data
export const getUserProfile = async (userId) => {
  try {
    const userDoc = await getDoc(doc(db, "users", userId));
    if (userDoc.exists()) {
      return { success: true, profile: userDoc.data() };
    }
    return { success: true, profile: null };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Update user profile in Firestore
export const updateUserProfile = async (userId, profileData) => {
  try {
    await setDoc(
      doc(db, "users", userId),
      {
        ...profileData,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

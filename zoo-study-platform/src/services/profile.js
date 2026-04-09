import { updateProfile, updateEmail, updatePassword } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

// Update user's profile info in Firebase Auth and Firestore
export const updateUserCredentials = async ({
  newName,
  newEmail,
  newPassword,
}) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { success: false, error: "No user logged in" };
    }

    if (newName && newName !== user.displayName) {
      await updateProfile(user, { displayName: newName });
    }

    if (newEmail && newEmail !== user.email) {
      await updateEmail(user, newEmail);
    }

    if (newPassword) {
      await updatePassword(user, newPassword);
    }

    await setDoc(
      doc(db, "users", user.uid),
      {
        displayName: newName || user.displayName,
        email: newEmail || user.email,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { success: true };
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

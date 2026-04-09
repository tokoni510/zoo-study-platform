import { updateProfile, updateEmail, updatePassword } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { auth, db, storage } from "../firebase";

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

// Upload profile photo to Firebase Storage
export const uploadProfilePhoto = async (userId, file) => {
  try {
    if (!file) return { success: false, error: "No file provided" };

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return { success: false, error: "File must be an image" };
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return { success: false, error: "File size must be less than 5MB" };
    }

    const storageRef = ref(storage, `profilePhotos/${userId}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    // Update user profile with photo URL
    await updateProfile(auth.currentUser, { photoURL: downloadURL });
    await setDoc(
      doc(db, "users", userId),
      {
        photoURL: downloadURL,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { success: true, photoURL: downloadURL };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Delete profile photo
export const deleteProfilePhoto = async (userId) => {
  try {
    const storageRef = ref(storage, `profilePhotos/${userId}`);
    await deleteObject(storageRef);

    await updateProfile(auth.currentUser, { photoURL: null });
    await setDoc(
      doc(db, "users", userId),
      {
        photoURL: null,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

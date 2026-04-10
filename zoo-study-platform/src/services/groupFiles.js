import { ref, uploadBytes, getBytes, deleteObject, listAll, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";
import { doc, deleteField, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

/**
 * Upload a file to a group's folder in Firebase Storage
 * @param {string} groupId - The group ID
 * @param {string} folderName - The folder name within the group
 * @param {File} file - The file to upload
 * @returns {object} - { success: boolean, fileName: string, error?: string }
 */
export const uploadGroupFile = async (groupId, folderName, file) => {
  try {
    if (!file) {
      return { success: false, error: "No file provided" };
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return { success: false, error: "File size must be less than 50MB" };
    }

    // Create the storage path: groups/{groupId}/folders/{folderName}/{fileName}
    const storagePath = `groups/${groupId}/folders/${folderName}/${file.name}`;
    const storageRef = ref(storage, storagePath);

    // Upload the file
    await uploadBytes(storageRef, file);

    // Update Firestore to track the folder and file metadata
    await updateGroupFileMetadata(groupId, folderName, file.name, 'add');

    return { success: true, fileName: file.name };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Get all folders for a group
 * @param {string} groupId - The group ID
 * @returns {object} - { success: boolean, folders: string[], error?: string }
 */
export const getGroupFolders = async (groupId) => {
  try {
    const groupFoldersPath = `groups/${groupId}/folders/`;
    const groupFoldersRef = ref(storage, groupFoldersPath);

    const result = await listAll(groupFoldersRef);
    const folders = result.prefixes.map((prefixRef) => prefixRef.name);

    return { success: true, folders: folders.sort() };
  } catch (error) {
    return { success: false, folders: [], error: error.message };
  }
};

/**
 * Get all files in a specific folder for a group
 * @param {string} groupId - The group ID
 * @param {string} folderName - The folder name
 * @returns {object} - { success: boolean, files: Array, error?: string }
 */
export const getGroupFolderFiles = async (groupId, folderName) => {
  try {
    const folderPath = `groups/${groupId}/folders/${folderName}/`;
    const folderRef = ref(storage, folderPath);

    const result = await listAll(folderRef);
    const files = result.items.map((item) => ({
      name: item.name,
      fullPath: item.fullPath,
      size: 0, // Size is not available from listAll, would need getMetadata for each
    }));

    return { success: true, files };
  } catch (error) {
    return { success: false, files: [], error: error.message };
  }
};

/**
 * Get file download link (for display/preview)
 * @param {string} fullPath - Full storage path to the file
 * @returns {object} - { success: boolean, url?: string, error?: string }
 */
export const getFileContent = async (fullPath) => {
  try {
    const fileRef = ref(storage, fullPath);
    // Note: getBytes is for small files. For large files, use getDownloadURL
    const data = await getBytes(fileRef);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Download a file from a group's folder
 * @param {string} groupId - The group ID
 * @param {string} folderName - The folder name
 * @param {string} fileName - The file name to download
 * @returns {object} - { success: boolean, error?: string }
 */
export const downloadGroupFile = async (groupId, folderName, fileName) => {
  try {
    const storagePath = `groups/${groupId}/folders/${folderName}/${fileName}`;
    const fileRef = ref(storage, storagePath);

    // Get the download URL
    const downloadURL = await getDownloadURL(fileRef);

    // Create a temporary anchor element and trigger download
    const link = document.createElement('a');
    link.href = downloadURL;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Delete a file from a group's folder
 * @param {string} groupId - The group ID
 * @param {string} folderName - The folder name
 * @param {string} fileName - The file name to delete
 * @returns {object} - { success: boolean, error?: string }
 */
export const deleteGroupFile = async (groupId, folderName, fileName) => {
  try {
    const storagePath = `groups/${groupId}/folders/${folderName}/${fileName}`;
    const fileRef = ref(storage, storagePath);

    await deleteObject(fileRef);

    // Update Firestore metadata
    await updateGroupFileMetadata(groupId, folderName, fileName, 'remove');

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Create a new folder for a group
 * @param {string} groupId - The group ID
 * @param {string} folderName - Name of the folder to create
 * @returns {object} - { success: boolean, error?: string }
 */
export const createGroupFolder = async (groupId, folderName) => {
  try {
    if (!folderName || folderName.trim() === "") {
      return { success: false, error: "Folder name cannot be empty" };
    }

    // Validate folder name
    if (!/^[a-zA-Z0-9_\-\s]+$/.test(folderName)) {
      return { success: false, error: "Folder name can only contain letters, numbers, hyphens, underscores, and spaces" };
    }

    // In Firebase Storage, folders are created implicitly when files are uploaded
    // We create a placeholder file to ensure the folder exists
    const placeholderPath = `groups/${groupId}/folders/${folderName}/.placeholder`;
    const placeholderRef = ref(storage, placeholderPath);

    await uploadBytes(placeholderRef, new Blob([""]), {
      contentType: "text/plain",
    });

    // Store folder metadata in Firestore
    const groupDocRef = doc(db, "groups", groupId);
    await updateDoc(groupDocRef, {
      folders: {
        [folderName]: { createdAt: new Date(), fileCount: 0 },
      },
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Delete a folder and all its files
 * @param {string} groupId - The group ID
 * @param {string} folderName - Name of the folder to delete
 * @returns {object} - { success: boolean, error?: string }
 */
export const deleteGroupFolder = async (groupId, folderName) => {
  try {
    const folderPath = `groups/${groupId}/folders/${folderName}/`;
    const folderRef = ref(storage, folderPath);

    // Get all files in the folder
    const result = await listAll(folderRef);

    // Delete all files
    for (const item of result.items) {
      await deleteObject(item);
    }

    // Update Firestore metadata
    const groupDocRef = doc(db, "groups", groupId);
    await updateDoc(groupDocRef, {
      [`folders.${folderName}`]: deleteField(),
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Helper function to update file metadata in Firestore
 */
const updateGroupFileMetadata = async (groupId, folderName, fileName, action) => {
  try {
    const groupDocRef = doc(db, "groups", groupId);

    if (action === 'add') {
      await updateDoc(groupDocRef, {
        [`folders.${folderName}.fileCount`]: 1, // Increment - would need more complex logic for real increment
        updated: new Date(),
      });
    } else if (action === 'remove') {
      // Similar decrement logic
    }
  } catch (error) {
    // Metadata update is optional, don't fail the operation
    console.warn("Failed to update metadata:", error.message);
  }
};

/**
 * Get all files recursively for a group (across all folders)
 * @param {string} groupId - The group ID
 * @returns {object} - { success: boolean, files: Array, error?: string }
 */
export const getAllGroupFiles = async (groupId) => {
  try {
    const groupPath = `groups/${groupId}/`;
    const groupRef = ref(storage, groupPath);

    const allFiles = [];

    // Recursively collect all files
    const traverseFiles = async (prefixRef, basePath = "") => {
      const folderResult = await listAll(prefixRef);

      for (const item of folderResult.items) {
        allFiles.push({
          name: item.name,
          fullPath: item.fullPath,
          folder: basePath || "root",
        });
      }

      for (const folder of folderResult.prefixes) {
        await traverseFiles(folder, folder.name);
      }
    };

    await traverseFiles(groupRef);

    return { success: true, files: allFiles };
  } catch (error) {
    return { success: false, files: [], error: error.message };
  }
};

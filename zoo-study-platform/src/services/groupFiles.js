import { ref, uploadBytesResumable, deleteObject, listAll, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";
import {
  doc, deleteField, updateDoc, getDoc,
  collection, addDoc, getDocs, query, where, deleteDoc, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { trackFileUploaded, trackFileDownloaded, trackFileRated } from "../utils/analytics";

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.txt'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/gif',
  'text/plain',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const validateFile = (file) => {
  if (!file) return { valid: false, error: 'No file provided' };

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large (${formatFileSize(file.size)}). Maximum size is 10MB.`,
    };
  }

  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'File type not allowed. Accepted: PDF, Word (.doc, .docx), images (JPEG, PNG, GIF), and text (.txt) files.',
    };
  }

  return { valid: true };
};

export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const getFileTypeIcon = (fileName) => {
  const ext = fileName.split('.').pop().toLowerCase();
  const icons = {
    pdf: '📕',
    doc: '📘', docx: '📘',
    jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️',
    txt: '📝',
  };
  return icons[ext] || '📄';
};

/**
 * Upload a file to a group folder.
 * onProgress(percent) is called during upload.
 */
export const uploadGroupFile = async (groupId, folderName, file, uploaderId, uploaderName, onProgress) => {
  try {
    const validation = validateFile(file);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const storagePath = `groups/${groupId}/folders/${folderName}/${file.name}`;
    const storageRef = ref(storage, storagePath);

    // Store uploaderId in Storage custom metadata so the security rule can enforce owner-only delete
    const storageMetadata = {
      customMetadata: { uploaderId: uploaderId || '' },
    };

    await new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file, storageMetadata);
      task.on(
        'state_changed',
        (snapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          if (onProgress) onProgress(pct);
        },
        reject,
        resolve,
      );
    });

    await addDoc(collection(db, 'groups', groupId, 'fileMetadata'), {
      folderName,
      fileName: file.name,
      size: file.size,
      type: file.type,
      uploaderId: uploaderId || null,
      uploaderName: uploaderName || 'Unknown',
      uploadedAt: serverTimestamp(),
    });

    trackFileUploaded(groupId, file.type);
    return { success: true, fileName: file.name };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * List all folders for a group.
 */
export const getGroupFolders = async (groupId) => {
  try {
    const groupFoldersRef = ref(storage, `groups/${groupId}/folders/`);
    const result = await listAll(groupFoldersRef);
    const folders = result.prefixes.map((p) => p.name);
    return { success: true, folders: folders.sort() };
  } catch (error) {
    return { success: false, folders: [], error: error.message };
  }
};

/**
 * List files in a folder, enriched with Firestore metadata, sorted newest first.
 */
export const getGroupFolderFiles = async (groupId, folderName) => {
  try {
    const folderRef = ref(storage, `groups/${groupId}/folders/${folderName}/`);
    const result = await listAll(folderRef);

    const storageNames = result.items
      .map((item) => item.name)
      .filter((name) => name !== '.placeholder');

    const metaSnap = await getDocs(
      query(
        collection(db, 'groups', groupId, 'fileMetadata'),
        where('folderName', '==', folderName),
      ),
    );

    const metaMap = {};
    metaSnap.forEach((d) => {
      const data = d.data();
      metaMap[data.fileName] = { ...data, metaId: d.id };
    });

    const files = storageNames.map((name) => ({
      name,
      size: metaMap[name]?.size || 0,
      type: metaMap[name]?.type || '',
      uploaderId: metaMap[name]?.uploaderId || null,
      uploaderName: metaMap[name]?.uploaderName || 'Unknown',
      uploadedAt: metaMap[name]?.uploadedAt?.toDate() || null,
      metaId: metaMap[name]?.metaId || null,
      upvotes: metaMap[name]?.upvotes || 0,
      downvotes: metaMap[name]?.downvotes || 0,
      voters: metaMap[name]?.voters || {},
    }));

    files.sort((a, b) => {
      if (!a.uploadedAt) return 1;
      if (!b.uploadedAt) return -1;
      return b.uploadedAt - a.uploadedAt;
    });

    return { success: true, files };
  } catch (error) {
    return { success: false, files: [], error: error.message };
  }
};

/**
 * Download a file by triggering a browser download via signed URL.
 */
export const downloadGroupFile = async (groupId, folderName, fileName) => {
  try {
    const fileRef = ref(storage, `groups/${groupId}/folders/${folderName}/${fileName}`);
    const downloadURL = await getDownloadURL(fileRef);

    const link = document.createElement('a');
    link.href = downloadURL;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    trackFileDownloaded(groupId);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Delete a file from Storage and remove its Firestore metadata.
 */
export const deleteGroupFile = async (groupId, folderName, fileName) => {
  try {
    const fileRef = ref(storage, `groups/${groupId}/folders/${folderName}/${fileName}`);
    await deleteObject(fileRef);

    const metaSnap = await getDocs(
      query(
        collection(db, 'groups', groupId, 'fileMetadata'),
        where('folderName', '==', folderName),
        where('fileName', '==', fileName),
      ),
    );
    for (const d of metaSnap.docs) {
      await deleteDoc(d.ref);
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Create a folder by uploading a placeholder (Storage has no real folders).
 */
export const createGroupFolder = async (groupId, folderName) => {
  try {
    if (!folderName || folderName.trim() === '') {
      return { success: false, error: 'Folder name cannot be empty' };
    }

    if (!/^[a-zA-Z0-9_\-\s]+$/.test(folderName)) {
      return {
        success: false,
        error: 'Folder name can only contain letters, numbers, hyphens, underscores, and spaces',
      };
    }

    const placeholderRef = ref(storage, `groups/${groupId}/folders/${folderName}/.placeholder`);
    await uploadBytesResumable(placeholderRef, new Blob(['']), { contentType: 'text/plain' });

    // Use dot-notation key so we don't overwrite sibling folders
    const groupDocRef = doc(db, 'groups', groupId);
    await updateDoc(groupDocRef, {
      [`folders.${folderName}`]: { createdAt: new Date() },
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Delete a folder, all its files in Storage, and all related Firestore metadata.
 */
export const deleteGroupFolder = async (groupId, folderName) => {
  try {
    const folderRef = ref(storage, `groups/${groupId}/folders/${folderName}/`);
    const result = await listAll(folderRef);
    for (const item of result.items) {
      await deleteObject(item);
    }

    // Delete all file metadata docs for this folder
    const metaSnap = await getDocs(
      query(
        collection(db, 'groups', groupId, 'fileMetadata'),
        where('folderName', '==', folderName),
      ),
    );
    for (const d of metaSnap.docs) {
      await deleteDoc(d.ref);
    }

    const groupDocRef = doc(db, 'groups', groupId);
    await updateDoc(groupDocRef, {
      [`folders.${folderName}`]: deleteField(),
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Toggle an upvote or downvote on a file. Clicking the same vote again removes it.
 */
export const rateFile = async (groupId, metaId, userId, vote) => {
  try {
    const metaRef = doc(db, 'groups', groupId, 'fileMetadata', metaId);
    const metaDoc = await getDoc(metaRef);
    if (!metaDoc.exists()) return { success: false, error: 'File metadata not found.' };

    const data = metaDoc.data();
    const voters = { ...(data.voters || {}) };
    const previousVote = voters[userId] || null;

    let upvotes = data.upvotes || 0;
    let downvotes = data.downvotes || 0;

    if (previousVote === 'up') upvotes--;
    if (previousVote === 'down') downvotes--;

    const newVote = previousVote === vote ? null : vote;
    if (newVote === 'up') upvotes++;
    if (newVote === 'down') downvotes++;

    if (newVote === null) delete voters[userId];
    else voters[userId] = newVote;

    await updateDoc(metaRef, { upvotes, downvotes, voters });
    trackFileRated(groupId, newVote || "removed");
    return { success: true, upvotes, downvotes, userVote: newVote };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

import React, { useState, useEffect, useRef } from 'react';
import { auth } from '../firebase';
import {
  getGroupFolders,
  getGroupFolderFiles,
  uploadGroupFile,
  deleteGroupFile,
  createGroupFolder,
  deleteGroupFolder,
  downloadGroupFile,
  validateFile,
  formatFileSize,
  getFileTypeIcon,
  rateFile,
} from '../services/groupFiles';
import './FileManagement.css';

function FileManagement({ groupId }) {
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fileInputRef = useRef(null);
  const currentUser = auth.currentUser;

  useEffect(() => {
    loadFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const loadFolders = async () => {
    setLoading(true);
    setMessage('');
    const result = await getGroupFolders(groupId);
    if (result.success) {
      setFolders(result.folders);
      setSelectedFolder(null);
      setFiles([]);
    } else {
      setMessage(result.error || 'Failed to load folders');
      setMessageType('error');
    }
    setLoading(false);
  };

  const loadFilesInFolder = async (folderName) => {
    setLoading(true);
    setMessage('');
    const result = await getGroupFolderFiles(groupId, folderName);
    if (result.success) {
      setFiles(result.files);
      setSelectedFolder(folderName);
    } else {
      setMessage(result.error || 'Failed to load files');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateFile(file);
    if (!validation.valid) {
      setMessage(validation.error);
      setMessageType('error');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setMessage('');
  };

  const handleCancelFileSelect = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setMessage('');
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedFolder) return;

    setUploading(true);
    setUploadProgress(0);
    setMessage('');

    const result = await uploadGroupFile(
      groupId,
      selectedFolder,
      selectedFile,
      currentUser?.uid,
      currentUser?.displayName || 'Unknown',
      (pct) => setUploadProgress(pct),
    );

    if (result.success) {
      setMessage(`✓ "${result.fileName}" uploaded successfully`);
      setMessageType('success');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadFilesInFolder(selectedFolder);
    } else {
      setMessage(result.error || 'Failed to upload file');
      setMessageType('error');
    }
    setUploading(false);
    setUploadProgress(0);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setMessage('Folder name cannot be empty');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    const result = await createGroupFolder(groupId, newFolderName.trim());

    if (result.success) {
      setMessage(`✓ Folder "${newFolderName}" created`);
      setMessageType('success');
      setNewFolderName('');
      setShowCreateFolder(false);
      await loadFolders();
    } else {
      setMessage(result.error || 'Failed to create folder');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleDeleteFile = async (folderName, file) => {
    if (file.uploaderId && currentUser?.uid !== file.uploaderId) {
      setMessage('You can only delete files you uploaded');
      setMessageType('error');
      return;
    }

    if (confirmDelete !== `file-${file.name}`) {
      setConfirmDelete(`file-${file.name}`);
      setMessage(`Click delete again to confirm removing "${file.name}"`);
      setMessageType('warning');
      return;
    }

    setConfirmDelete(null);
    setLoading(true);
    setMessage('');
    const result = await deleteGroupFile(groupId, folderName, file.name);

    if (result.success) {
      setMessage('✓ File deleted');
      setMessageType('success');
      await loadFilesInFolder(folderName);
    } else {
      setMessage(result.error || 'Failed to delete file');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleDeleteFolder = async (folderName) => {
    if (confirmDelete !== `folder-${folderName}`) {
      setConfirmDelete(`folder-${folderName}`);
      setMessage(`Click delete again to confirm removing folder "${folderName}" and all its files`);
      setMessageType('warning');
      return;
    }

    setConfirmDelete(null);
    setLoading(true);
    setMessage('');
    const result = await deleteGroupFolder(groupId, folderName);

    if (result.success) {
      setMessage('✓ Folder deleted');
      setMessageType('success');
      setSelectedFolder(null);
      setFiles([]);
      await loadFolders();
    } else {
      setMessage(result.error || 'Failed to delete folder');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleRateFile = async (file, vote) => {
    if (!file.metaId) return;
    const result = await rateFile(groupId, file.metaId, currentUser?.uid, vote);
    if (result.success) {
      setFiles((prev) =>
        prev.map((f) =>
          f.metaId === file.metaId
            ? { ...f, upvotes: result.upvotes, downvotes: result.downvotes, voters: { ...f.voters, [currentUser?.uid]: result.userVote } }
            : f,
        ),
      );
    }
  };

  const handleDownloadFile = async (folderName, fileName) => {
    setLoading(true);
    setMessage('');
    const result = await downloadGroupFile(groupId, folderName, fileName);

    if (result.success) {
      setMessage(`✓ Download started for "${fileName}"`);
      setMessageType('success');
    } else {
      setMessage(result.error || 'Failed to download file');
      setMessageType('error');
    }
    setLoading(false);
  };

  const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="file-management">
      {message && (
        <div className={`inline-message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="file-management-container">
        {/* Folders Panel */}
        <div className="folders-panel">
          <div className="panel-header">
            <h3>Folders</h3>
            <button
              className="create-folder-btn"
              onClick={() => setShowCreateFolder(!showCreateFolder)}
            >
              + Folder
            </button>
          </div>

          {showCreateFolder && (
            <div className="create-folder-form">
              <input
                type="text"
                placeholder="Folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="folder-input"
                onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
              />
              <div className="form-buttons">
                <button
                  className="create-btn"
                  onClick={handleCreateFolder}
                  disabled={loading}
                >
                  Create
                </button>
                <button
                  className="cancel-btn"
                  onClick={() => {
                    setShowCreateFolder(false);
                    setNewFolderName('');
                    setMessage('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="folders-list">
            {loading && folders.length === 0 && <p className="loading">Loading folders...</p>}
            {folders.length === 0 && !loading && <p className="empty">No folders yet</p>}

            {folders.map((folder) => (
              <div key={folder} className="folder-item">
                <button
                  className={`folder-button ${selectedFolder === folder ? 'active' : ''}`}
                  onClick={() => loadFilesInFolder(folder)}
                >
                  📂 {folder}
                </button>
                <button
                  className="delete-folder-btn"
                  onClick={() => handleDeleteFolder(folder)}
                  title="Delete folder"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Files Panel */}
        <div className="files-panel">
          {selectedFolder ? (
            <>
              <div className="panel-header">
                <h3>{selectedFolder}</h3>
                <label className="upload-btn" onClick={() => fileInputRef.current?.click()}>
                  ⬆️ Choose File
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.txt"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Selected file preview */}
              {selectedFile && (
                <div className="file-preview-box">
                  <div className="file-preview-info">
                    <span className="file-preview-icon">{getFileTypeIcon(selectedFile.name)}</span>
                    <div className="file-preview-details">
                      <div className="file-preview-name">{selectedFile.name}</div>
                      <div className="file-preview-size">{formatFileSize(selectedFile.size)}</div>
                    </div>
                  </div>
                  {uploading && (
                    <div className="progress-bar-container">
                      <div className="progress-bar" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  )}
                  {!uploading && (
                    <div className="file-preview-actions">
                      <button
                        className="upload-confirm-btn"
                        onClick={handleUploadFile}
                      >
                        ⬆️ Upload
                      </button>
                      <button
                        className="cancel-file-btn"
                        onClick={handleCancelFileSelect}
                      >
                        ✕ Cancel
                      </button>
                    </div>
                  )}
                  {uploading && (
                    <div className="upload-progress-label">{uploadProgress}%</div>
                  )}
                </div>
              )}

              <div className="files-list">
                {loading && <p className="loading">Loading files...</p>}
                {files.length === 0 && !loading && <p className="empty">No files in this folder</p>}

                {files.map((file) => {
                  const isOwner = !file.uploaderId || currentUser?.uid === file.uploaderId;
                  return (
                    <div key={file.name} className="file-item">
                      <div className="file-info">
                        <span className="file-icon">{getFileTypeIcon(file.name)}</span>
                        <div className="file-name-block">
                          <span className="file-name">{file.name}</span>
                          <span className="file-meta">
                            {file.size > 0 && <span>{formatFileSize(file.size)}</span>}
                            {file.uploaderName && <span> · {file.uploaderName}</span>}
                            {file.uploadedAt && <span> · {formatDate(file.uploadedAt)}</span>}
                          </span>
                        </div>
                      </div>
                      <div className="file-actions">
                        {file.metaId && (
                          <>
                            <button
                              className={`rate-btn upvote ${file.voters?.[currentUser?.uid] === 'up' ? 'active' : ''}`}
                              onClick={() => handleRateFile(file, 'up')}
                              title="Helpful"
                            >
                              👍 {file.upvotes > 0 ? file.upvotes : ''}
                            </button>
                            <button
                              className={`rate-btn downvote ${file.voters?.[currentUser?.uid] === 'down' ? 'active' : ''}`}
                              onClick={() => handleRateFile(file, 'down')}
                              title="Not helpful"
                            >
                              👎 {file.downvotes > 0 ? file.downvotes : ''}
                            </button>
                          </>
                        )}
                        <button
                          className="download-file-btn"
                          onClick={() => handleDownloadFile(selectedFolder, file.name)}
                          title="Download file"
                        >
                          ⬇️
                        </button>
                        {isOwner && (
                          <button
                            className="delete-file-btn"
                            onClick={() => handleDeleteFile(selectedFolder, file)}
                            title="Delete file"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p>📂 Select a folder to view files</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FileManagement;

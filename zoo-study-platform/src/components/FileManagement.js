import React, { useState, useEffect } from 'react';
import {
  getGroupFolders,
  getGroupFolderFiles,
  uploadGroupFile,
  deleteGroupFile,
  createGroupFolder,
  deleteGroupFolder,
  downloadGroupFile,
} from '../services/groupFiles';
import './FileManagement.css';

function FileManagement({ groupId, groupName }) {
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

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
      // Filter out placeholder files
      const fileList = result.files.filter(f => f.name !== '.placeholder');
      setFiles(fileList);
      setSelectedFolder(folderName);
    } else {
      setMessage(result.error || 'Failed to load files');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedFolder) {
      setMessage('Please select a file and folder');
      setMessageType('error');
      return;
    }

    setUploading(true);
    setMessage('');
    const result = await uploadGroupFile(groupId, selectedFolder, file);

    if (result.success) {
      setMessage(`✓ File "${result.fileName}" uploaded successfully`);
      setMessageType('success');
      // Reload files in the current folder
      await loadFilesInFolder(selectedFolder);
    } else {
      setMessage(result.error || 'Failed to upload file');
      setMessageType('error');
    }
    setUploading(false);
    e.target.value = ''; // Reset file input
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setMessage('Folder name cannot be empty');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    const result = await createGroupFolder(groupId, newFolderName);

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

  const handleDeleteFile = async (folderName, fileName) => {
    if (confirmDelete !== `file-${fileName}`) {
      setConfirmDelete(`file-${fileName}`);
      setMessage(`Click delete again to confirm removing "${fileName}"`);
      setMessageType('warning');
      return;
    }

    setConfirmDelete(null);
    setLoading(true);
    setMessage('');
    const result = await deleteGroupFile(groupId, folderName, fileName);

    if (result.success) {
      setMessage(`✓ File deleted`);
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
                <label className="upload-btn">
                  ⬆️ Upload File
                  <input
                    type="file"
                    onChange={handleUploadFile}
                    disabled={uploading}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <div className="files-list">
                {loading && <p className="loading">Loading files...</p>}
                {files.length === 0 && !loading && <p className="empty">No files in this folder</p>}

                {files.map((file) => (
                  <div key={file.name} className="file-item">
                    <div className="file-info">
                      <span className="file-icon">📄</span>
                      <span className="file-name">{file.name}</span>
                    </div>
                    <div className="file-actions">
                      <button
                        className="download-file-btn"
                        onClick={() => handleDownloadFile(selectedFolder, file.name)}
                        title="Download file"
                      >
                        ⬇️
                      </button>
                      <button
                        className="delete-file-btn"
                        onClick={() => handleDeleteFile(selectedFolder, file.name)}
                        title="Delete file"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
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

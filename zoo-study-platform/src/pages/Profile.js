import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import {
  updateUserCredentials,
  uploadProfilePhoto,
  deleteProfilePhoto,
  getUserProfile,
} from "../services/profile";
import { getUserGroups } from "../services/groups";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import "./Profile.css";

function Profile() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(auth.currentUser);

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(
    currentUser?.displayName || "",
  );
  const [newName, setNewName] = useState(currentUser?.displayName || "");
  const [newEmail, setNewEmail] = useState(currentUser?.email || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profilePhoto, setProfilePhoto] = useState(
    currentUser?.photoURL || null,
  );
  const [photoFile, setPhotoFile] = useState(null);
  const [userGroups, setUserGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    loadUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const loadUserData = async () => {
    setLoading(true);

    if (currentUser) {
      const groupsResult = await getUserGroups(currentUser.uid);
      if (groupsResult.success) {
        setUserGroups(groupsResult.groups);
      }

      // Get profile data including photoURL
      const profileResult = await getUserProfile(currentUser.uid);
      if (profileResult.success && profileResult.profile) {
        setProfilePhoto(profileResult.profile.photoURL || currentUser.photoURL);
      } else {
        setProfilePhoto(currentUser.photoURL);
      }
    }

    setLoading(false);
  };

  const handleSaveName = async () => {
    if (newName.trim() === "") {
      setError("Name cannot be empty");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setSaving(true);
    setError("");

    try {
      // Handle photo upload first if there's a new photo
      let photoURL = profilePhoto;
      if (photoFile && currentUser) {
        const uploadResult = await uploadProfilePhoto(
          currentUser.uid,
          photoFile,
        );
        if (!uploadResult.success) {
          setError(uploadResult.error);
          setSaving(false);
          return;
        }
        photoURL = uploadResult.photoURL;
        setProfilePhoto(photoURL);
      }

      // Update credentials
      const result = await updateUserCredentials({
        newName: newName.trim(),
        newEmail: newEmail.trim(),
        newPassword: newPassword.trim() || null,
      });

      if (result.success) {
        setDisplayName(newName.trim());
        setIsEditing(false);
        setNewPassword("");
        setConfirmPassword("");
        setPhotoFile(null);
        setSuccessMessage("Profile updated successfully.");
        setError("");
        if (auth.currentUser) {
          await auth.currentUser.reload();
          setCurrentUser(auth.currentUser);
        }
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError("Failed to update profile");
    }

    setSaving(false);
  };

  const handleCancelEdit = () => {
    setNewName(displayName);
    setNewEmail(currentUser?.email || "");
    setNewPassword("");
    setConfirmPassword("");
    setPhotoFile(null);
    setIsEditing(false);
    setError("");
    setSuccessMessage("");
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      // Preview the selected image
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePhoto(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = async () => {
    if (profilePhoto && !photoFile && currentUser) {
      // Only delete if it's an uploaded photo, not a preview
      const result = await deleteProfilePhoto(currentUser.uid);
      if (result.success) {
        setProfilePhoto(null);
        setSuccessMessage("Profile photo removed.");
        setError("");
      } else {
        setError(result.error);
        setSuccessMessage("");
      }
    } else {
      setProfilePhoto(currentUser?.photoURL || null);
      setPhotoFile(null);
    }
  };

  const getInitials = (name) => {
    if (!name) return "?";
    const names = name.split(" ");
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="profile-container">
        <Header />
        <div className="main-layout">
          <Sidebar />
          <div className="profile-content-with-sidebar">
            <div className="loading-full">Loading profile...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <Header />

      <div className="main-layout">
        <Sidebar />
        <div className="profile-content-with-sidebar">
          <div className="profile-header-card">
            <div className="profile-avatar-large">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="Profile"
                  className="profile-photo"
                />
              ) : (
                getInitials(displayName)
              )}
            </div>

            <div className="profile-info-section">
              <h1>{displayName || "No Name Set"}</h1>
              <button
                className="edit-button"
                onClick={() => {
                  setIsEditing(true);
                  setSuccessMessage("");
                  setError("");
                }}
              >
                ✏️ Edit Profile
              </button>
              <p className="profile-email">📧 {currentUser?.email}</p>
            </div>
          </div>

          {successMessage && (
            <div className="inline-message success">{successMessage}</div>
          )}
          {error && !isEditing && (
            <div className="inline-message error">{error}</div>
          )}

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-info">
                <h3>{userGroups.length}</h3>
                <p>Groups Joined</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-info">
                <h3>
                  {userGroups.reduce(
                    (sum, group) => sum + (group.memberCount || 0),
                    0,
                  )}
                </h3>
                <p>Total Connections</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⭐</div>
              <div className="stat-info">
                <h3>
                  {
                    userGroups.filter((g) => g.createdBy === currentUser?.uid)
                      .length
                  }
                </h3>
                <p>Groups Created</p>
              </div>
            </div>
          </div>

          <div className="my-groups-section">
            <h2>My Study Groups</h2>

            {userGroups.length === 0 ? (
              <div className="empty-groups">
                <p>You haven't joined any groups yet.</p>
                <button
                  className="browse-groups-button"
                  onClick={() => navigate("/groups")}
                >
                  Browse Groups
                </button>
              </div>
            ) : (
              <div className="profile-groups-grid">
                {userGroups.map((group) => (
                  <div
                    key={group.id}
                    className="profile-group-card"
                    onClick={() => navigate(`/groups/${group.id}`)}
                  >
                    <div className="profile-group-header">
                      <h3>{group.name}</h3>
                      {group.createdBy === currentUser?.uid && (
                        <span className="creator-tag">Creator</span>
                      )}
                    </div>
                    <p className="profile-group-subject">{group.subject}</p>
                    <div className="profile-group-footer">
                      <span>👥 {group.memberCount} members</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="account-info-section">
            <h2>Account Information</h2>
            <div className="info-grid">
              <div className="info-item">
                <label>Account Type</label>
                <p>Student Account</p>
              </div>
              <div className="info-item">
                <label>Member Since</label>
                <p>
                  {new Date(
                    currentUser?.metadata?.creationTime,
                  ).toLocaleDateString()}
                </p>
              </div>
              <div className="info-item">
                <label>Last Sign In</label>
                <p>
                  {new Date(
                    currentUser?.metadata?.lastSignInTime,
                  ).toLocaleDateString()}
                </p>
              </div>
              <div className="info-item">
                <label>User ID</label>
                <p className="user-id">
                  {currentUser?.uid?.substring(0, 20)}...
                </p>
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="modal-overlay" onClick={handleCancelEdit}>
              <div
                className="modal-content"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-header">
                  <h2>Edit Profile</h2>
                  <button className="close-button" onClick={handleCancelEdit}>
                    ×
                  </button>
                </div>

                <div className="edit-name-section">
                  <div className="photo-upload-section">
                    <div className="current-photo">
                      {profilePhoto ? (
                        <img
                          src={profilePhoto}
                          alt="Current profile"
                          className="profile-photo-preview"
                        />
                      ) : (
                        <div className="no-photo">{getInitials(newName)}</div>
                      )}
                    </div>
                    <div className="photo-controls">
                      <label className="upload-photo-btn">
                        📷 Choose Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          style={{ display: "none" }}
                        />
                      </label>
                      {profilePhoto && (
                        <button
                          type="button"
                          className="remove-photo-btn"
                          onClick={handleRemovePhoto}
                        >
                          🗑️ Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    className="name-input"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Enter your name"
                    autoFocus
                  />
                  <input
                    type="email"
                    className="name-input"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Enter your email"
                  />
                  <input
                    type="password"
                    className="name-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (leave blank to keep current)"
                  />
                  <input
                    type="password"
                    className="name-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                  />
                  {error && <div className="error-message-inline">{error}</div>}

                  <div className="edit-buttons">
                    <button
                      className="save-button"
                      onClick={handleSaveName}
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "✓ Save"}
                    </button>
                    <button
                      className="cancel-button"
                      onClick={handleCancelEdit}
                      disabled={saving}
                    >
                      ✕ Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;

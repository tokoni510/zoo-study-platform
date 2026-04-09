import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getGroupById,
  leaveGroup,
  editGroup,
  deleteGroup,
} from "../services/groups";
import { auth } from "../firebase";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import ChatBox from '../components/ChatBox';
import InviteFriendsModal from '../components/InviteFriendsModal';
import "./GroupDetail.css";

function GroupDetail() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const user = auth.currentUser;

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("members");
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editSubject, setEditSubject] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadGroupDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const loadGroupDetails = async () => {
    setLoading(true);
    const result = await getGroupById(groupId);

    if (result.success) {
      setGroup(result.group);
    } else {
      alert("Group not found");
      navigate("/groups");
    }

    setLoading(false);
  };

  const isUserMember = () => {
    return group?.members?.includes(user?.uid);
  };

  const isGroupCreator = () => {
    return group?.createdBy === user?.uid;
  };

  const openEditModal = () => {
    if (!group) return;
    setEditName(group.name);
    setEditSubject(group.subject);
    setEditDescription(group.description);
    setEditModalOpen(true);
  };

  const handleLeaveGroup = async () => {
    if (!user) return;
    const confirmed = window.confirm(
      "Are you sure you want to leave this group?"
    );
    if (!confirmed) {
      return;
    }

    setActionLoading(true);
    const result = await leaveGroup(groupId, user.uid);
    setActionLoading(false);

    if (result.success) {
      alert("You have left the group.");
      navigate("/groups");
    } else {
      alert(result.error || "Unable to leave group.");
    }
  };

  const handleDeleteGroup = async () => {
    const confirmed = window.confirm(
      "Delete this group permanently? This cannot be undone."
    );
    if (!confirmed) {
      return;
    }

    setActionLoading(true);
    const result = await deleteGroup(groupId);
    setActionLoading(false);

    if (result.success) {
      alert("Group deleted successfully.");
      navigate("/groups");
    } else {
      alert(result.error || "Unable to delete group.");
    }
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    const confirmed = window.confirm(
      "Save changes to this group?"
    );
    if (!confirmed) {
      return;
    }

    setActionLoading(true);
    const result = await editGroup(groupId, {
      name: editName,
      subject: editSubject,
      description: editDescription,
    });
    setActionLoading(false);

    if (result.success) {
      setGroup((prev) => ({
        ...prev,
        name: editName,
        subject: editSubject,
        description: editDescription,
      }));
      setEditModalOpen(false);
      alert("Group information updated.");
    } else {
      alert(result.error || "Unable to update group information.");
    }
  };

  if (loading) {
    return (
      <div className="group-detail-container">
        <Header />
        <div className="main-layout">
          <Sidebar />
          <div className="group-detail-content-with-sidebar">
            <div className="loading-full">Loading group...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="group-detail-container">
        <Header />
        <div className="main-layout">
          <Sidebar />
          <div className="group-detail-content-with-sidebar">
            <div className="error-full">Group not found</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group-detail-container">
      <Header />

      <div className="main-layout">
        <Sidebar />
        <div className="group-detail-content-with-sidebar">
          <button
            onClick={() => navigate("/groups")}
            className="back-button-inline"
          >
            ← Back to Groups
          </button>

          <div className="group-header-card">
            <div className="group-header-info">
              <h1>{group.name}</h1>
              <span className="subject-badge">{group.subject}</span>
            </div>
            <p className="group-description-full">{group.description}</p>
            <div className="group-meta">
              <span>👥 {group.memberCount} members</span>
              <span>👤 Created by {group.createdByName}</span>
              {!isUserMember() && (
                <span className="not-member-badge">
                  ⚠️ You are not a member
                </span>
              )}
            </div>
            <div className="group-actions">
              {isGroupCreator() && (
                <>
                  <button
                    className="edit-group-button"
                    onClick={openEditModal}
                    disabled={actionLoading}
                  >
                    ✏️ Edit Group
                  </button>
                  <button
                    className="delete-group-button"
                    onClick={handleDeleteGroup}
                    disabled={actionLoading}
                  >
                    🗑️ Delete Group
                  </button>
                </>
              )}
              {isUserMember() && !isGroupCreator() && (
                <button
                  className="leave-group-button"
                  onClick={handleLeaveGroup}
                  disabled={actionLoading}
                >
                  🚪 Leave Group
                </button>
              )}
            </div>
          </div>

          <div className="detail-tabs">
            <button
              className={`detail-tab ${
                activeTab === "members" ? "active" : ""
              }`}
              onClick={() => setActiveTab("members")}
            >
              👥 Members ({group.memberCount})
            </button>
            <button
              className={`detail-tab ${activeTab === "chat" ? "active" : ""}`}
              onClick={() => setActiveTab("chat")}
            >
              💬 Chat
            </button>
            <button
              className={`detail-tab ${activeTab === "files" ? "active" : ""}`}
              onClick={() => setActiveTab("files")}
            >
              📁 Files
            </button>
          </div>

          <div className="tab-content">
            {activeTab === "members" && (
              <div className="members-section">
                <div className="members-section-header">
                  <h3>Group Members</h3>
                  {isUserMember() && (
                    <button
                      className="invite-friends-button"
                      onClick={() => setInviteModalOpen(true)}
                    >
                      ➕ Invite Friends
                    </button>
                  )}
                </div>
                <div className="members-list">
                  {group.memberNames?.map((memberName, index) => (
                    <div key={index} className="member-card">
                      <div className="member-avatar">
                        {memberName.charAt(0).toUpperCase()}
                      </div>
                      <div className="member-info">
                        <p className="member-name">{memberName}</p>
                        {group.members[index] === group.createdBy && (
                          <span className="creator-badge">Creator</span>
                        )}
                        {group.members[index] === user?.uid && (
                          <span className="you-badge">You</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "chat" && (
              <div className="chat-section">
                <h3>Group Chat</h3>
                <ChatBox groupId={groupId} />
              </div>
            )}

            {activeTab === "files" && (
              <div className="files-section">
                <div className="coming-soon-box">
                  <h3>📁 File Sharing</h3>
                  <p>File sharing coming soon!</p>
                  <p className="feature-description">
                    Upload and share study materials, notes, presentations, and
                    documents with your group.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <InviteFriendsModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        groupId={groupId}
        groupName={group?.name}
      />

      {editModalOpen && (
        <div
          className="modal-overlay"
          onClick={() => setEditModalOpen(false)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Edit Group Details</h2>
              <button
                className="close-button"
                onClick={() => setEditModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveGroup}>
              <div className="input-group">
                <label>Group Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Subject</label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Description</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows="4"
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="save-button"
                  disabled={actionLoading}
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupDetail;

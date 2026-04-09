import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getGroupById } from "../services/groups";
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
    </div>
  );
}

export default GroupDetail;

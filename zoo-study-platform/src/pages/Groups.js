import React, { useState, useEffect } from "react";
import { auth } from "../firebase";
import { useNavigate } from "react-router-dom";
import {
  getAllGroups,
  getUserGroups,
  createGroup,
  joinGroup,
  leaveGroup,
  editGroup,
  deleteGroup,
} from "../services/groups";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import "./Groups.css";

function Groups() {
  const [allGroups, setAllGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [filteredGroups, setFilteredGroups] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  // Form states
  const [groupName, setGroupName] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [editGroupName, setEditGroupName] = useState("");
  const [editSubject, setEditSubject] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();
  const user = auth.currentUser;

  useEffect(() => {
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedSubject, sortBy, allGroups, myGroups, activeTab]);

  const loadGroups = async () => {
    setLoading(true);

    const allGroupsResult = await getAllGroups();
    if (allGroupsResult.success) {
      setAllGroups(allGroupsResult.groups);
    }

    if (user) {
      const myGroupsResult = await getUserGroups(user.uid);
      if (myGroupsResult.success) {
        setMyGroups(myGroupsResult.groups);
      }
    }

    setLoading(false);
  };

  const applyFilters = () => {
    let groups = activeTab === "all" ? allGroups : myGroups;

    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      groups = groups.filter(
        (group) =>
          group.name.toLowerCase().includes(query) ||
          group.description.toLowerCase().includes(query) ||
          group.subject.toLowerCase().includes(query)
      );
    }

    if (selectedSubject !== "all") {
      groups = groups.filter((group) => group.subject === selectedSubject);
    }

    groups = [...groups].sort((a, b) => {
      if (sortBy === "newest") {
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      } else if (sortBy === "oldest") {
        return (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0);
      } else if (sortBy === "members") {
        return (b.memberCount || 0) - (a.memberCount || 0);
      }
      return 0;
    });

    setFilteredGroups(groups);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError("");
    setCreating(true);

    const result = await createGroup(
      { name: groupName, subject, description },
      user.uid,
      user.displayName || "Anonymous"
    );

    if (result.success) {
      setShowCreateModal(false);
      setGroupName("");
      setSubject("");
      setDescription("");
      loadGroups();
    } else {
      setError(result.error);
    }

    setCreating(false);
  };

  const handleJoinGroup = async (groupId) => {
    const result = await joinGroup(
      groupId,
      user.uid,
      user.displayName || "Anonymous"
    );

    if (result.success) {
      alert("Successfully joined the group!");
      loadGroups();
    } else {
      alert(result.error);
    }
  };

  const handleLeaveGroup = async (e, groupId) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to leave this group?")) return;

    const result = await leaveGroup(groupId, user.uid, user.displayName || "Anonymous");
    if (result.success) {
      loadGroups();
    } else {
      alert(result.error);
    }
  };

  const handleOpenEditModal = (e, group) => {
    e.stopPropagation();
    setEditingGroup(group);
    setEditGroupName(group.name);
    setEditSubject(group.subject);
    setEditDescription(group.description);
    setShowEditModal(true);
  };

  const handleEditGroup = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = await editGroup(editingGroup.id, {
      name: editGroupName,
      subject: editSubject,
      description: editDescription,
    });
    if (result.success) {
      setShowEditModal(false);
      loadGroups();
    } else {
      alert(result.error);
    }
    setSaving(false);
  };

  const handleDeleteGroup = async (e, groupId) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this group? This cannot be undone.")) return;

    const result = await deleteGroup(groupId);
    if (result.success) {
      loadGroups();
    } else {
      alert(result.error);
    }
  };

  const isUserInGroup = (groupId) => {
    return myGroups.some((group) => group.id === groupId);
  };

  const isUserCreator = (group) => {
    return group.createdBy === user?.uid;
  };

  const getUniqueSubjects = () => {
    const subjects = allGroups.map((group) => group.subject);
    return [...new Set(subjects)].sort();
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedSubject("all");
    setSortBy("newest");
  };

  return (
    <div className="groups-container">
      <Header />

      <div className="main-layout">
        <Sidebar />
        <div className="groups-content-with-sidebar">
          <div className="groups-header">
            <h2>Study Groups</h2>
            <div className="header-actions">
              <button
                className="search-toggle-button"
                onClick={() => setShowSearch(!showSearch)}
              >
                {showSearch ? "✕ Hide Search" : "🔍 Search"}
              </button>
              <button
                className="create-group-button"
                onClick={() => setShowCreateModal(true)}
              >
                + Create Group
              </button>
            </div>
          </div>

          {showSearch && (
            <div className="search-filter-section collapsible">
              <div className="search-bar">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Search groups by name, subject, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
                {searchQuery && (
                  <button
                    className="clear-search"
                    onClick={() => setSearchQuery("")}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="filters-row">
                <div className="filter-group">
                  <label>Subject:</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="filter-select"
                  >
                    <option value="all">All Subjects</option>
                    {getUniqueSubjects().map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-group">
                  <label>Sort by:</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="filter-select"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="members">Most Members</option>
                  </select>
                </div>

                {(searchQuery ||
                  selectedSubject !== "all" ||
                  sortBy !== "newest") && (
                  <button
                    className="clear-filters-button"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              <div className="results-info">
                Showing <strong>{filteredGroups.length}</strong>{" "}
                {filteredGroups.length === 1 ? "group" : "groups"}
                {searchQuery && ` matching "${searchQuery}"`}
              </div>
            </div>
          )}

          <div className="groups-tabs">
            <button
              className={`tab ${activeTab === "all" ? "active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              All Groups ({allGroups.length})
            </button>
            <button
              className={`tab ${activeTab === "my" ? "active" : ""}`}
              onClick={() => setActiveTab("my")}
            >
              My Groups ({myGroups.length})
            </button>
          </div>

          {loading ? (
            <div className="loading">Loading groups...</div>
          ) : (
            <div className="groups-grid">
              {filteredGroups.length === 0 && activeTab === "all" && (
                <div className="empty-state">
                  <p>
                    {searchQuery || selectedSubject !== "all"
                      ? "No groups match your search criteria. Try adjusting your filters."
                      : "No groups yet. Be the first to create one! 🚀"}
                  </p>
                </div>
              )}

              {filteredGroups.length === 0 && activeTab === "my" && (
                <div className="empty-state">
                  <p>
                    {searchQuery || selectedSubject !== "all"
                      ? "None of your groups match your search criteria."
                      : "You haven't joined any groups yet. Browse all groups to get started! 📚"}
                  </p>
                </div>
              )}

              {filteredGroups.map((group) => (
                <div
                  key={group.id}
                  className="group-card"
                  onClick={() => navigate(`/groups/${group.id}`)}
                >
                  <div className="group-card-header">
                    <h3>{group.name}</h3>
                    <span className="subject-tag">{group.subject}</span>
                  </div>

                  <p className="group-description">{group.description}</p>

                  <div className="group-card-footer">
                    <div className="group-info">
                      <span>👥 {group.memberCount} members</span>
                      <span>👤 by {group.createdByName}</span>
                    </div>

                    <div className="group-card-actions">
                      {isUserCreator(group) ? (
                        <>
                          <button
                            className="edit-button"
                            onClick={(e) => handleOpenEditModal(e, group)}
                          >
                            Edit
                          </button>
                          <button
                            className="delete-button"
                            onClick={(e) => handleDeleteGroup(e, group.id)}
                          >
                            Delete
                          </button>
                        </>
                      ) : isUserInGroup(group.id) ? (
                        <button
                          className="leave-button"
                          onClick={(e) => handleLeaveGroup(e, group.id)}
                        >
                          Leave
                        </button>
                      ) : (
                        <button
                          className="join-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleJoinGroup(group.id);
                          }}
                        >
                          Join Group
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowEditModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Study Group</h2>
              <button
                className="close-button"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleEditGroup}>
              <div className="input-group">
                <label>Group Name *</label>
                <input
                  type="text"
                  value={editGroupName}
                  onChange={(e) => setEditGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Subject/Course *</label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Description *</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows="4"
                  required
                />
              </div>

              <button
                type="submit"
                className="submit-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowCreateModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Study Group</h2>
              <button
                className="close-button"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            <form onSubmit={handleCreateGroup}>
              <div className="input-group">
                <label>Group Name *</label>
                <input
                  type="text"
                  placeholder="e.g., CS401 Study Group"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Subject/Course *</label>
                <input
                  type="text"
                  placeholder="e.g., Computer Science 401"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Description *</label>
                <textarea
                  placeholder="What is this group about?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="4"
                  required
                />
              </div>

              <button
                type="submit"
                className="submit-button"
                disabled={creating}
              >
                {creating ? "Creating..." : "Create Group"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Groups;

import React, { useState, useEffect } from "react";
import { auth } from "../firebase";
import { subscribeToFriends } from "../services/friends";
import {
  getFriendsNotInGroup,
  inviteUserToGroup,
} from "../services/groupInvitations";
import { getUserProfile } from "../services/users";
import "./InviteFriendsModal.css";

function InviteFriendsModal({ isOpen, onClose, groupId, groupName }) {
  const [availableFriends, setAvailableFriends] = useState([]);
  const [userDetails, setUserDetails] = useState({});
  const [selectedFriends, setSelectedFriends] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const user = auth.currentUser;

  // Subscribe to friends
  useEffect(() => {
    if (!user || !isOpen) return;

    setLoading(true);
    const unsubscribe = subscribeToFriends(user.uid, async (friendsList) => {
      // Get available friends for this group
      const result = await getFriendsNotInGroup(groupId, user.uid, friendsList);
      if (result.success) {
        setAvailableFriends(result.friends);

        // Fetch user details
        const details = {};
        for (const friend of result.friends) {
          if (!details[friend.friendId]) {
            const profileResult = await getUserProfile(friend.friendId);
            if (profileResult.success) {
              details[friend.friendId] = profileResult.user;
            }
          }
        }
        setUserDetails(details);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, groupId, isOpen]);

  const handleToggleFriend = (friendId) => {
    const newSelected = new Set(selectedFriends);
    if (newSelected.has(friendId)) {
      newSelected.delete(friendId);
    } else {
      newSelected.add(friendId);
    }
    setSelectedFriends(newSelected);
  };

  const handleInviteFriends = async () => {
    if (selectedFriends.size === 0) {
      setMessage("Please select at least one friend");
      setMessageType("error");
      return;
    }

    setInviting(true);
    setMessage("");

    let successCount = 0;
    for (const friendId of selectedFriends) {
      const friendData = userDetails[friendId];
      const result = await inviteUserToGroup(
        groupId,
        friendId,
        friendData?.displayName || "Unknown",
      );

      if (result.success) {
        successCount++;
      }
    }

    setInviting(false);

    if (successCount === selectedFriends.size) {
      setMessage(
        `Successfully invited ${successCount} friend(s) to ${groupName}`,
      );
      setMessageType("success");
      setSelectedFriends(new Set());
      onClose();
    } else {
      setMessage(
        `Invited ${successCount} out of ${selectedFriends.size} friends. Some may already be members.`,
      );
      setMessageType("warning");
      setSelectedFriends(new Set());
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setMessage("");
      setMessageType("success");
      setSelectedFriends(new Set());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Invite Friends to "{groupName}"</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>
        {message && (
          <div className={`inline-message ${messageType}`}>{message}</div>
        )}

        <div className="friends-invite-list">
          {loading ? (
            <p className="loading-text">Loading friends...</p>
          ) : availableFriends.length === 0 ? (
            <p className="no-friends-text">
              All your friends are already members of this group!
            </p>
          ) : (
            availableFriends.map((friend) => {
              const friendData = userDetails[friend.friendId];
              const isSelected = selectedFriends.has(friend.friendId);

              return (
                <div
                  key={friend.id}
                  className={`invite-friend-item ${isSelected ? "selected" : ""}`}
                  onClick={() => handleToggleFriend(friend.friendId)}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleFriend(friend.friendId)}
                    className="friend-checkbox"
                  />
                  <div className="friend-avatar">
                    {friendData?.displayName?.charAt(0).toUpperCase() || "U"}
                  </div>
                  <div className="friend-info">
                    <p className="friend-name">{friendData?.displayName}</p>
                    <p className="friend-email">{friendData?.email}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="modal-footer">
          <button className="cancel-button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="invite-button"
            onClick={handleInviteFriends}
            disabled={
              selectedFriends.size === 0 ||
              inviting ||
              availableFriends.length === 0
            }
          >
            {inviting ? "Inviting..." : `Invite (${selectedFriends.size})`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default InviteFriendsModal;

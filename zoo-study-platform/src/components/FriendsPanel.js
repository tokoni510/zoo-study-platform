import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import {
  subscribeToPendingRequests,
  subscribeToFriends,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend
} from '../services/friends';
import { getUserProfile } from '../services/users';
import UserSearchModal from './UserSearchModal';
import './FriendsPanel.css';

function FriendsPanel() {
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [userDetails, setUserDetails] = useState({});
  const [activeTab, setActiveTab] = useState('friends');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  // Subscribe to friends
  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const unsubscribe = subscribeToFriends(user.uid, async (friendsList) => {
      setFriends(friendsList);

      // Fetch user details for all friends
      const details = {};
      for (const friend of friendsList) {
        if (!details[friend.friendId]) {
          const result = await getUserProfile(friend.friendId);
          if (result.success) {
            details[friend.friendId] = result.user;
          }
        }
      }
      setUserDetails(details);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Subscribe to pending requests
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToPendingRequests(user.uid, async (requests) => {
      setPendingRequests(requests);

      // Fetch user details for all requesters
      const details = { ...userDetails };
      for (const request of requests) {
        if (!details[request.fromUserId]) {
          const result = await getUserProfile(request.fromUserId);
          if (result.success) {
            details[request.fromUserId] = result.user;
          }
        }
      }
      setUserDetails(details);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleAcceptRequest = async (requestId, fromUserId) => {
    const result = await acceptFriendRequest(requestId);
    if (result.success) {
      setPendingRequests((prev) => prev.filter((req) => req.id !== requestId));
    } else {
      alert(result.error || 'Error accepting friend request');
    }
  };

  const handleDeclineRequest = async (requestId) => {
    const result = await declineFriendRequest(requestId);
    if (result.success) {
      setPendingRequests((prev) => prev.filter((req) => req.id !== requestId));
    } else {
      alert(result.error || 'Error declining request');
    }
  };

  const handleRemoveFriend = async (friendId, friendName) => {
    if (window.confirm(`Remove ${friendName} from friends?`)) {
      const result = await removeFriend(user.uid, friendId);
      if (result.success) {
        setFriends((prev) => prev.filter((f) => f.friendId !== friendId));
      } else {
        alert(result.error || 'Error removing friend');
      }
    }
  };

  return (
    <div className="friends-panel">
      <div className="friends-header">
        <h2>Friends</h2>
        <button
          className="add-friend-btn"
          onClick={() => setSearchModalOpen(true)}
        >
          ➕ Add Friend
        </button>
      </div>

      <div className="friends-tabs">
        <button
          className={`tab-button ${activeTab === 'friends' ? 'active' : ''}`}
          onClick={() => setActiveTab('friends')}
        >
          👥 Friends ({friends.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          📬 Requests ({pendingRequests.length})
        </button>
      </div>

      <div className="friends-content">
        {loading ? (
          <p className="loading-text">Loading friends...</p>
        ) : activeTab === 'friends' ? (
          <div className="friends-list">
            {friends.length === 0 ? (
              <p className="empty-state">No friends yet. Search and add some!</p>
            ) : (
              friends.map((friend) => {
                const friendData = userDetails[friend.friendId];
                return (
                  <div key={friend.id} className="friend-card">
                    <div className="friend-avatar">
                      {friendData?.displayName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="friend-info">
                      <p className="friend-name">{friendData?.displayName || 'Unknown'}</p>
                      <p className="friend-email">{friendData?.email}</p>
                    </div>
                    <button
                      className="remove-friend-btn"
                      onClick={() =>
                        handleRemoveFriend(friend.friendId, friendData?.displayName)
                      }
                    >
                      ✕
                    </button>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="requests-list">
            {pendingRequests.length === 0 ? (
              <p className="empty-state">No pending requests</p>
            ) : (
              pendingRequests.map((request) => {
                const requesterData = userDetails[request.fromUserId];
                return (
                  <div key={request.id} className="request-card">
                    <div className="request-avatar">
                      {requesterData?.displayName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="request-info">
                      <p className="request-name">{requesterData?.displayName || 'Unknown'}</p>
                      <p className="request-email">{requesterData?.email}</p>
                    </div>
                    <div className="request-buttons">
                      <button
                        className="accept-btn"
                        onClick={() => handleAcceptRequest(request.id, request.fromUserId)}
                      >
                        ✓
                      </button>
                      <button
                        className="decline-btn"
                        onClick={() => handleDeclineRequest(request.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      <UserSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
}

export default FriendsPanel;

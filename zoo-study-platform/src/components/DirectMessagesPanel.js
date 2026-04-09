import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { subscribeToConversations } from '../services/directMessages';
import { getUserProfile } from '../services/users';
import { subscribeToFriends } from '../services/friends';
import DirectMessageChat from './DirectMessageChat';
import './DirectMessagesPanel.css';

function DirectMessagesPanel() {
  const [conversations, setConversations] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [userDetails, setUserDetails] = useState({});
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  // Subscribe to conversations
  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const unsubscribe = subscribeToConversations(user.uid, async (convs) => {
      setConversations(convs);

      // Fetch user details for all conversation partners
      const details = {};
      for (const conv of convs) {
        if (!details[conv.userId]) {
          const result = await getUserProfile(conv.userId);
          if (result.success) {
            details[conv.userId] = result.user;
          }
        }
      }
      setUserDetails(details);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Subscribe to friends for quick access
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToFriends(user.uid, (friendsList) => {
      setFriends(friendsList);
    });

    return () => unsubscribe();
  }, [user]);

  const handleStartConversation = (friendId) => {
    setSelectedFriend(friendId);
  };

  if (selectedFriend) {
    const friendData = userDetails[selectedFriend];
    return (
      <DirectMessageChat
        friendId={selectedFriend}
        friendName={friendData?.displayName || 'Unknown'}
        onClose={() => setSelectedFriend(null)}
      />
    );
  }

  return (
    <div className="direct-messages-panel">
      <div className="messages-panel-header">
        <h3>Direct Messages</h3>
      </div>

      <div className="messages-section">
        {loading ? (
          <p className="loading-text">Loading conversations...</p>
        ) : conversations.length === 0 ? (
          <div className="empty-conversations">
            <p>💬 No conversations yet</p>
            {friends.length > 0 && (
              <div className="recent-friends">
                <p className="section-label">Send a message to a friend:</p>
                {friends.map((friend) => {
                  const friendData = userDetails[friend.friendId];
                  return (
                    <button
                      key={friend.id}
                      className="friend-quick-btn"
                      onClick={() => handleStartConversation(friend.friendId)}
                    >
                      <div className="quick-avatar">
                        {friendData?.displayName?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <span>{friendData?.displayName || 'Unknown'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="conversations-list">
            {conversations.map((conv) => {
              const friendData = userDetails[conv.userId];
              const isFromCurrentUser = conv.lastMessage.senderId === user?.uid;
              return (
                <button
                  key={conv.userId}
                  className="conversation-item"
                  onClick={() => handleStartConversation(conv.userId)}
                >
                  <div className="conv-avatar">
                    {friendData?.displayName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="conv-info">
                    <p className="conv-name">{friendData?.displayName || 'Unknown'}</p>
                    <p className="conv-preview">
                      {isFromCurrentUser ? 'You: ' : ''}{conv.lastMessage.text.substring(0, 40)}
                      {conv.lastMessage.text.length > 40 ? '...' : ''}
                    </p>
                  </div>
                  <span className="conv-time">
                    {formatTime(conv.lastMessage.timestamp)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const formatTime = (timestamp) => {
  if (!timestamp) return '';

  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp.seconds * 1000);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) {
    return 'now';
  }

  if (diff < 3600000) {
    const mins = Math.floor(diff / 60000);
    return `${mins}m`;
  }

  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours}h`;
  }

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default DirectMessagesPanel;

import React, { useState } from 'react';
import { searchUsers } from '../services/users';
import { sendFriendRequest, areFriends } from '../services/friends';
import { auth } from '../firebase';
import './UserSearchModal.css';

function UserSearchModal({ isOpen, onClose }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sentRequests, setSentRequests] = useState(new Set());
  const [friendsList, setFriendsList] = useState(new Set());
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const user = auth.currentUser;

  const handleSearch = async (term) => {
    setSearchTerm(term);
    setMessage("");

    if (!term.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    const result = await searchUsers(term);
    
    if (result.success) {
      // Filter out current user
      const filtered = result.users.filter((u) => u.id !== user?.uid);
      
      // Check friendship status for each user
      for (const u of filtered) {
        const isFriend = await areFriends(user?.uid, u.id);
        if (isFriend) {
          setFriendsList((prev) => new Set(prev).add(u.id));
        }
      }
      
      setSearchResults(filtered);
    } else {
      setMessage(result.error || 'Search failed.');
      setMessageType('error');
    }
    setLoading(false);
  };

  const handleAddFriend = async (userId) => {
    const result = await sendFriendRequest(user?.uid, userId);
    
    if (result.success) {
      setSentRequests((prev) => new Set(prev).add(userId));
      setMessage('Friend request sent.');
      setMessageType('success');
    } else {
      setMessage(result.error || 'Error sending friend request');
      setMessageType('error');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Find Friends</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="search-input"
          />
        </div>

        {message && (
          <div className={`inline-message ${messageType}`}>
            {message}
          </div>
        )}

        <div className="search-results">
          {loading && <p className="loading">Searching...</p>}
          
          {!loading && searchResults.length === 0 && searchTerm && (
            <p className="no-results">No users found</p>
          )}

          {!loading && searchResults.length === 0 && !searchTerm && (
            <p className="no-results">Start typing to search for users</p>
          )}

          {searchResults.map((resultUser) => (
            <div key={resultUser.id} className="user-result">
              <div className="user-result-avatar">
                {resultUser.displayName?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="user-result-info">
                <p className="user-result-name">{resultUser.displayName}</p>
                <p className="user-result-email">{resultUser.email}</p>
              </div>
              <button
                className={`add-friend-button ${
                  friendsList.has(resultUser.id) ? 'friends' : ''
                } ${sentRequests.has(resultUser.id) ? 'requested' : ''}`}
                onClick={() => handleAddFriend(resultUser.id)}
                disabled={
                  sentRequests.has(resultUser.id) || friendsList.has(resultUser.id)
                }
              >
                {friendsList.has(resultUser.id)
                  ? '👥 Friends'
                  : sentRequests.has(resultUser.id)
                  ? '⏳ Pending'
                  : '➕ Add'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default UserSearchModal;

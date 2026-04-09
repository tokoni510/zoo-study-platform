import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import FriendsPanel from '../components/FriendsPanel';
import DirectMessagesPanel from '../components/DirectMessagesPanel';
import './Friends.css';

function Friends() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('friends');

  return (
    <div className="friends-container">
      <Header />

      <div className="main-layout">
        <Sidebar />
        <div className="friends-content-with-sidebar">
          <button
            onClick={() => navigate('/dashboard')}
            className="back-button-inline"
          >
            ← Back to Dashboard
          </button>

          <div className="friends-page-header">
            <h1>Connect with Friends</h1>
            <p>Manage your friendships and have one-on-one conversations</p>
          </div>

          <div className="friends-tabs">
            <button
              className={`tab-button ${activeTab === 'friends' ? 'active' : ''}`}
              onClick={() => setActiveTab('friends')}
            >
              👥 Friends
            </button>
            <button
              className={`tab-button ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => setActiveTab('messages')}
            >
              💬 Messages
            </button>
          </div>

          <div className="friends-panels-container">
            {activeTab === 'friends' && <FriendsPanel />}
            {activeTab === 'messages' && <DirectMessagesPanel />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Friends;

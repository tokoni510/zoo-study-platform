import React from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const user = auth.currentUser;

  return (
    <div className="dashboard-container">
      <Header />

      <div className="main-layout">
        <Sidebar />
        <div className="dashboard-content-with-sidebar">
          <div className="welcome-card-large">
            <h2>Welcome, {user?.displayName || "Student"}! 🎉</h2>
            <p>You're successfully logged in to Zoo Study Platform</p>
            <div className="quick-actions">
              <button
                className="action-button primary"
                onClick={() => navigate("/groups")}
              >
                Browse Study Groups
              </button>
              <button
                className="action-button secondary"
                onClick={() => navigate("/profile")}
              >
                View Profile
              </button>
            </div>
          </div>

          <div className="dashboard-info">
            <h3>Getting Started</h3>
            <div className="info-cards">
              <div className="info-card">
                <span className="info-icon">👥</span>
                <div>
                  <h4>Join Study Groups</h4>
                  <p>Connect with classmates and collaborate on coursework</p>
                </div>
              </div>
              <div className="info-card">
                <span className="info-icon">💬</span>
                <div>
                  <h4>Real-Time Chat</h4>
                  <p>
                    Communicate instantly with your study groups (Coming Soon)
                  </p>
                </div>
              </div>
              <div className="info-card">
                <span className="info-icon">📝</span>
                <div>
                  <h4>Share Notes</h4>
                  <p>Upload and access study materials anytime (Coming Soon)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

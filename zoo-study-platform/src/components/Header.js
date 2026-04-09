import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { getUserProfile } from "../services/profile";
import { logOut } from "../services/auth";
import "./Header.css";

function Header() {
  const navigate = useNavigate();
  const user = auth.currentUser;
  const [profilePhoto, setProfilePhoto] = useState(null);

  useEffect(() => {
    const loadProfilePhoto = async () => {
      if (user) {
        const result = await getUserProfile(user.uid);
        if (result.success && result.profile) {
          setProfilePhoto(result.profile.photoURL || user.photoURL);
        } else {
          setProfilePhoto(user.photoURL);
        }
      }
    };
    loadProfilePhoto();
  }, [user]);

  const handleLogout = async () => {
    await logOut();
    navigate("/login");
  };

  const getInitials = (name) => {
    if (!name) return "?";
    const names = name.split(" ");
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <nav className="app-header">
      <h1 onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }}>
        🦁 Zoo Study Platform
      </h1>
      <div className="header-buttons">
        <button
          onClick={() => navigate("/friends")}
          className="header-button"
        >
          👥 Friends
        </button>
        <button onClick={() => navigate("/profile")} className="profile-button">
          {profilePhoto ? (
            <img
              src={profilePhoto}
              alt="Profile"
              className="header-profile-photo"
            />
          ) : (
            <span className="profile-initials">
              {getInitials(user?.displayName)}
            </span>
          )}
        </button>
        <button onClick={handleLogout} className="header-button logout">
          Log Out
        </button>
      </div>
    </nav>
  );
}

export default Header;

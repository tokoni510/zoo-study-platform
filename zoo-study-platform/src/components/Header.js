import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getUserProfile } from "../services/profile";
import { logOut } from "../services/auth";
import { useAuth } from "../contexts/AuthContext";
import "./Header.css";

function Header() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    await logOut();
    navigate("/login");
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const handleNavigation = (path) => {
    navigate(path);
    setDropdownOpen(false);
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
        <div className="profile-dropdown" ref={dropdownRef}>
          <button onClick={toggleDropdown} className="profile-button">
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
          {dropdownOpen && (
            <div className="dropdown-menu">
              <button
                onClick={() => handleNavigation("/dashboard")}
                className="dropdown-item"
              >
                🏠 Home
              </button>
              <button
                onClick={() => handleNavigation("/friends")}
                className="dropdown-item"
              >
                👥 Friends
              </button>
              <button
                onClick={() => handleNavigation("/profile")}
                className="dropdown-item"
              >
                👤 Profile
              </button>
              <div className="dropdown-divider"></div>
              <button
                onClick={handleLogout}
                className="dropdown-item logout-item"
              >
                🚪 Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Header;

import React from "react";
import { useNavigate } from "react-router-dom";
import { logOut } from "../services/auth";
import "./Header.css";

function Header() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logOut();
    navigate("/login");
  };

  return (
    <nav className="app-header">
      <h1 onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }}>
        🦁 Zoo Study Platform
      </h1>
      <div className="header-buttons">
        <button
          onClick={() => navigate("/dashboard")}
          className="header-button"
        >
          Dashboard
        </button>
        <button
          onClick={() => navigate("/friends")}
          className="header-button"
        >
          👥 Friends
        </button>
        <button onClick={() => navigate("/profile")} className="header-button">
          Profile
        </button>
        <button onClick={handleLogout} className="header-button logout">
          Log Out
        </button>
      </div>
    </nav>
  );
}

export default Header;

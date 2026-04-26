import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Sidebar.css";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      id: "dashboard",
      icon: "🏠",
      label: "Dashboard",
      path: "/dashboard",
      available: true,
    },
    {
      id: "groups",
      icon: "📚",
      label: "Study Groups",
      path: "/groups",
      available: true,
    },
    {
      id: "friends",
      icon: "👥",
      label: "Friends",
      path: "/friends",
      available: true,
    },
  ];

  const handleNavigation = (item) => {
    navigate(item.path);
  };

  const isActive = (path) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h3>Features</h3>
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <div
            key={item.id}
            className={`sidebar-item ${isActive(item.path) ? "active" : ""}`}
            onClick={() => handleNavigation(item)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
          </div>
        ))}
      </nav>
    </div>
  );
}

export default Sidebar;

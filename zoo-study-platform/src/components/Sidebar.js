import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Sidebar.css";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      id: "groups",
      icon: "📚",
      label: "Study Groups",
      path: "/groups",
      available: true,
    },
    {
      id: "chat",
      icon: "💬",
      label: "Chat",
      path: "/chat",
      available: false,
    },
    {
      id: "notes",
      icon: "📝",
      label: "Notes",
      path: "/notes",
      available: false,
    },
    {
      id: "tasks",
      icon: "✅",
      label: "Tasks",
      path: "/tasks",
      available: false,
    },
  ];

  const handleNavigation = (item) => {
    if (item.available) {
      navigate(item.path);
    }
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
            className={`sidebar-item ${isActive(item.path) ? "active" : ""} ${
              !item.available ? "disabled" : ""
            }`}
            onClick={() => handleNavigation(item)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
            {!item.available && <span className="coming-soon-tag">Soon</span>}
          </div>
        ))}
      </nav>
    </div>
  );
}

export default Sidebar;

import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Groups from "./pages/Groups";
import GroupDetail from "./pages/GroupDetail";
import Profile from "./pages/Profile";
import Friends from "./pages/Friends";
import ErrorBoundary from "./components/ErrorBoundary";
import NetworkStatus from "./components/NetworkStatus";

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <NetworkStatus />
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
          <Route path="/groups" element={<ErrorBoundary><Groups /></ErrorBoundary>} />
          <Route path="/groups/:groupId" element={<ErrorBoundary><GroupDetail /></ErrorBoundary>} />
          <Route path="/profile" element={<ErrorBoundary><Profile /></ErrorBoundary>} />
          <Route path="/friends" element={<ErrorBoundary><Friends /></ErrorBoundary>} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;

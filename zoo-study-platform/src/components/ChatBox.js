import React, { useState, useEffect, useRef } from "react";
import { auth } from "../firebase";
import { sendMessage, subscribeToMessages } from "../services/messages";
import "./ChatBox.css";

function ChatBox({ groupId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const user = auth.currentUser;

  // Subscribe to real-time messages
  useEffect(() => {
    if (!groupId) return;

    setError(null);

    const unsubscribe = subscribeToMessages(
      groupId,
      (fetchedMessages) => {
        setMessages(fetchedMessages);
      },
      (subscriptionError) => {
        setError(subscriptionError.message || "Unable to load messages");
      },
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [groupId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!user || !newMessage.trim()) return;

    setSending(true);

    const result = await sendMessage(
      groupId,
      user.uid,
      user.displayName || "Anonymous",
      newMessage,
    );

    if (result.success) {
      setNewMessage(""); // Clear input
      setError(null);
    } else {
      setError("Failed to send message: " + result.error);
    }

    setSending(false);
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp.seconds * 1000);
    const now = new Date();
    const diff = now - date;

    // Less than 1 minute
    if (diff < 60000) {
      return "Just now";
    }

    // Less than 1 hour
    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return `${mins} ${mins === 1 ? "minute" : "minutes"} ago`;
    }

    // Today
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    // This week
    if (diff < 604800000) {
      return date.toLocaleDateString("en-US", {
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    // Older
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="chat-box">
      <div className="messages-container">
        {error && (
          <div className="no-messages">
            <p>⚠️ {error}</p>
          </div>
        )}
        {!error && messages.length === 0 ? (
          <div className="no-messages">
            <p>💬 No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.userId === user.uid ? "own-message" : "other-message"}`}
            >
              <div className="message-header">
                <span className="message-sender">{message.userName}</span>
                {message.userId === user.uid && (
                  <span className="you-badge">You</span>
                )}
                <span className="message-time">
                  {formatTimestamp(message.timestamp)}
                </span>
              </div>
              <div className="message-text">{message.text}</div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          className="message-input"
          placeholder={user ? "Type your message..." : "Sign in to chat"}
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          disabled={sending || !user}
        />
        <button
          type="submit"
          className="send-button"
          disabled={sending || !newMessage.trim() || !user}
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
      {!user && (
        <div className="no-messages" style={{ padding: "15px" }}>
          <p>⚠️ Sign in to view and send chat messages.</p>
        </div>
      )}
    </div>
  );
}

export default ChatBox;

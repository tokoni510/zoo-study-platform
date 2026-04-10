import React, { useState, useEffect, useRef } from "react";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  sendDirectMessage,
  subscribeToDirectMessages,
} from "../services/directMessages";
import { getUserProfile } from "../services/users";
import "./DirectMessageChat.css";

function DirectMessageChat({ friendId, friendName, onClose }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [friendData, setFriendData] = useState(null);
  const [user, setUser] = useState(auth.currentUser);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
    return unsubscribe;
  }, []);

  // Load friend data
  useEffect(() => {
    const loadFriendData = async () => {
      const result = await getUserProfile(friendId);
      if (result.success) {
        setFriendData(result.user);
      }
    };
    loadFriendData();
  }, [friendId]);

  // Subscribe to messages
  useEffect(() => {
    if (!user || !friendId) return;

    const unsubscribe = subscribeToDirectMessages(
      user.uid,
      friendId,
      (fetchedMessages) => {
        setMessages(fetchedMessages);
      },
    );

    return () => unsubscribe();
  }, [user, friendId]);

  // Auto-scroll
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !user) return;

    setSending(true);

    const result = await sendDirectMessage(user.uid, friendId, newMessage);

    if (result.success) {
      setNewMessage("");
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

    if (diff < 60000) {
      return "Just now";
    }

    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return `${mins}m ago`;
    }

    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="direct-message-chat">
      <div className="chat-header">
        <div className="chat-header-info">
          <div className="chat-avatar">
            {friendName?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <p className="chat-name">{friendName}</p>
            <p className="chat-email">{friendData?.email}</p>
          </div>
        </div>
        <button className="close-chat-btn" onClick={onClose}>
          ✕
        </button>
      </div>

      {error && <div className={`inline-message error`}>{error}</div>}

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="no-messages">
            <p>💬 No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.senderId === user?.uid ? "own-message" : "other-message"}`}
            >
              <div className="message-bubble">
                <p className="message-text">{message.text}</p>
                <span className="message-time">
                  {formatTimestamp(message.timestamp)}
                </span>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          className="message-input"
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          disabled={sending}
        />
        <button
          type="submit"
          className="send-button"
          disabled={sending || !newMessage.trim()}
        >
          {sending ? "⏳" : "📤"}
        </button>
      </form>
    </div>
  );
}

export default DirectMessageChat;

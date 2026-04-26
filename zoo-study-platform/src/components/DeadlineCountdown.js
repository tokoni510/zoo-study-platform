import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { addDeadline, getDeadlines, deleteDeadline } from '../services/deadlines';
import './DeadlineCountdown.css';

function DeadlineCountdown({ groupId, isCreator }) {
  const [deadlines, setDeadlines] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const user = auth.currentUser;

  useEffect(() => {
    loadDeadlines();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const loadDeadlines = async () => {
    const result = await getDeadlines(groupId);
    if (result.success) setDeadlines(result.deadlines);
  };

  const handleAdd = async () => {
    if (!title.trim() || !date) return;
    setLoading(true);
    const result = await addDeadline(groupId, title, date, user.uid, user.displayName);
    if (result.success) {
      setTitle('');
      setDate('');
      setShowForm(false);
      await loadDeadlines();
    }
    setLoading(false);
  };

  const handleDelete = async (deadlineId) => {
    await deleteDeadline(groupId, deadlineId);
    await loadDeadlines();
  };

  const getCountdown = (date) => {
    const diff = date - new Date();
    if (diff < 0) return { label: 'Passed', state: 'passed' };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days === 0 && hours === 0) return { label: 'Due now!', state: 'urgent' };
    if (days === 0) return { label: `${hours}h left`, state: 'urgent' };
    if (days < 3) return { label: `${days}d ${hours}h left`, state: 'urgent' };
    if (days < 7) return { label: `${days} days left`, state: 'soon' };
    return { label: `${days} days left`, state: 'normal' };
  };

  const minDate = new Date().toISOString().slice(0, 16);

  if (deadlines.length === 0 && !isCreator) return null;

  return (
    <div className="deadline-section">
      <div className="deadline-header">
        <h3>📅 Deadlines & Exams</h3>
        {isCreator && (
          <button
            className="add-deadline-btn"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Cancel' : '+ Add'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="deadline-form">
          <input
            type="text"
            placeholder="e.g. Final Exam, Coursework 2..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="deadline-input"
            maxLength={60}
          />
          <input
            type="datetime-local"
            value={date}
            min={minDate}
            onChange={(e) => setDate(e.target.value)}
            className="deadline-input"
          />
          <div className="deadline-form-btns">
            <button
              onClick={handleAdd}
              disabled={loading || !title.trim() || !date}
              className="deadline-save-btn"
            >
              {loading ? 'Saving...' : 'Add Deadline'}
            </button>
          </div>
        </div>
      )}

      {deadlines.length === 0 && isCreator && !showForm && (
        <p className="deadline-empty">No deadlines yet. Click + Add to set one.</p>
      )}

      <div className="deadline-list">
        {deadlines.map((deadline) => {
          const countdown = getCountdown(deadline.date);
          return (
            <div key={deadline.id} className={`deadline-card ${countdown.state}`}>
              <div className="deadline-info">
                <span className="deadline-title">{deadline.title}</span>
                <span className="deadline-date">
                  {deadline.date.toLocaleDateString(undefined, {
                    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
                  })}
                </span>
              </div>
              <div className="deadline-right">
                <span className="deadline-countdown">{countdown.label}</span>
                {isCreator && (
                  <button
                    className="deadline-delete-btn"
                    onClick={() => handleDelete(deadline.id)}
                    title="Remove deadline"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DeadlineCountdown;

import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { saveAvailability, getGroupAvailability } from '../services/availability';
import './AvailabilityScheduler.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PERIODS = [
  { id: 'morning',   label: 'Morning',   time: '8am–12pm' },
  { id: 'afternoon', label: 'Afternoon', time: '12pm–5pm' },
  { id: 'evening',   label: 'Evening',   time: '5pm–10pm' },
];

function AvailabilityScheduler({ groupId, memberCount }) {
  const [mySlots, setMySlots] = useState(new Set());
  const [allAvailability, setAllAvailability] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const user = auth.currentUser;

  useEffect(() => {
    loadAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const loadAvailability = async () => {
    const result = await getGroupAvailability(groupId);
    if (result.success) {
      setAllAvailability(result.availability);
      const mine = result.availability.find((a) => a.userId === user?.uid);
      if (mine) setMySlots(new Set(mine.slots));
    }
  };

  const toggleSlot = (day, periodId) => {
    const key = `${day.toLowerCase()}-${periodId}`;
    setMySlots((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setDirty(true);
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    await saveAvailability(groupId, user.uid, user.displayName, Array.from(mySlots));
    await loadAvailability();
    setSaving(false);
    setSaved(true);
    setDirty(false);
    setTimeout(() => setSaved(false), 2500);
  };

  const getSlotCount = (day, periodId) => {
    const key = `${day.toLowerCase()}-${periodId}`;
    return allAvailability.filter((a) => a.slots?.includes(key)).length;
  };

  const getIntensity = (count) => {
    if (count === 0) return '';
    if (count === 1) return 'av-low';
    if (count < Math.ceil((memberCount || 2) / 2)) return 'av-medium';
    return 'av-high';
  };

  return (
    <div className="availability-section">
      <div className="availability-header">
        <div>
          <h3>🗓 Weekly Availability</h3>
          <p className="availability-hint">Click cells to mark when you're free</p>
        </div>
        <button
          className={`av-save-btn ${saved ? 'saved' : ''}`}
          onClick={handleSave}
          disabled={saving || !dirty}
        >
          {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save'}
        </button>
      </div>

      <div className="availability-scroll">
        <div className="availability-grid">
          {/* Corner */}
          <div className="av-cell av-corner" />
          {/* Day headers */}
          {DAYS.map((day) => (
            <div key={day} className="av-cell av-day-header">{day}</div>
          ))}

          {/* Period rows */}
          {PERIODS.map((period) => (
            <React.Fragment key={period.id}>
              <div className="av-cell av-period-header">
                <span className="av-period-label">{period.label}</span>
                <span className="av-period-time">{period.time}</span>
              </div>
              {DAYS.map((day) => {
                const key = `${day.toLowerCase()}-${period.id}`;
                const isSelected = mySlots.has(key);
                const count = getSlotCount(day, period.id);
                const intensity = getIntensity(count);
                return (
                  <div
                    key={key}
                    className={`av-cell av-slot ${isSelected ? 'av-selected' : ''} ${intensity}`}
                    onClick={() => toggleSlot(day, period.id)}
                    title={`${count} member${count !== 1 ? 's' : ''} free`}
                  >
                    {count > 0 && <span className="av-count">{count}</span>}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="av-legend">
        <span className="av-legend-item">
          <span className="av-dot av-selected" /> You're free
        </span>
        <span className="av-legend-item">
          <span className="av-dot av-low" /> 1 member
        </span>
        <span className="av-legend-item">
          <span className="av-dot av-medium" /> Some members
        </span>
        <span className="av-legend-item">
          <span className="av-dot av-high" /> Many members
        </span>
      </div>
    </div>
  );
}

export default AvailabilityScheduler;

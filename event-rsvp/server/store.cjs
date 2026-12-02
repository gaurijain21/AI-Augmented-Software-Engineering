const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

let db = { events: [], rsvps: [] };

function load() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (!Array.isArray(db.events)) db.events = [];
      if (!Array.isArray(db.rsvps)) db.rsvps = [];
    } catch {
      db = { events: [], rsvps: [] };
    }
  }
}

let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  }, 50);
}

load();

module.exports = {
  listEvents() {
    return db.events;
  },
  getEvent(id) {
    return db.events.find((e) => e.id === id) || null;
  },
  createEvent({ title, description, location, date, capacity }) {
    const event = {
      id: crypto.randomUUID(),
      title,
      description,
      location,
      date,
      capacity: Number(capacity),
      createdAt: new Date().toISOString(),
    };
    db.events.push(event);
    save();
    return event;
  },
  updateEvent(id, { title, description, location, date, capacity }) {
    const event = db.events.find((e) => e.id === id);
    if (!event) return null;
    Object.assign(event, {
      title,
      description,
      location,
      date,
      capacity: Number(capacity),
    });
    save();
    return event;
  },
  deleteEvent(id) {
    const before = db.events.length;
    db.events = db.events.filter((e) => e.id !== id);
    if (db.events.length === before) return false;
    db.rsvps = db.rsvps.filter((r) => r.eventId !== id);
    save();
    return true;
  },
  listRsvps(eventId) {
    return db.rsvps
      .filter((r) => r.eventId === eventId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  getRsvpByEmail(eventId, email) {
    return (
      db.rsvps.find((r) => r.eventId === eventId && r.email === email) || null
    );
  },
  createRsvp(eventId, { name, email, status }) {
    const rsvp = {
      id: crypto.randomUUID(),
      eventId,
      name,
      email,
      status,
      createdAt: new Date().toISOString(),
    };
    db.rsvps.push(rsvp);
    save();
    return rsvp;
  },
  updateRsvp(eventId, rsvpId, { name, email, status }) {
    const rsvp = db.rsvps.find((r) => r.id === rsvpId && r.eventId === eventId);
    if (!rsvp) return null;
    Object.assign(rsvp, { name, email, status });
    save();
    return rsvp;
  },
  yesCount(eventId) {
    return db.rsvps.filter((r) => r.eventId === eventId && r.status === 'yes')
      .length;
  },
};

const express = require('express');
const store = require('./store.cjs');

const api = express.Router();
api.use(express.json());

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidDate(v) {
  return typeof v === 'string' && v.length > 0 && !Number.isNaN(new Date(v).getTime());
}

function validateEvent(body) {
  const errors = {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const capacityRaw = body.capacity;
  const capacity = typeof capacityRaw === 'string' && capacityRaw.trim() !== ''
    ? Number(capacityRaw)
    : capacityRaw;

  if (!title) errors.title = 'Title is required.';
  if (!isValidDate(body.date)) errors.date = 'A valid date and time is required.';
  if (!location) errors.location = 'Location is required.';
  if (
    capacity === undefined ||
    capacity === null ||
    capacity === '' ||
    !Number.isInteger(capacity) ||
    capacity <= 0
  ) {
    errors.capacity = 'Capacity must be a positive whole number.';
  }

  return {
    errors,
    values: { title, description, location, date: body.date, capacity },
  };
}

function validateRsvp(body) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const status = body.status;

  if (!name) errors.name = 'Name is required.';
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
  if (status !== 'yes' && status !== 'no') errors.status = 'Please choose Yes or No.';

  return { errors, values: { name, email, status } };
}

// Events CRUD
api.get('/events', (req, res) => {
  const events = store.listEvents();
  res.json({
    events: events.map((e) => ({ ...e, yesCount: store.yesCount(e.id) })),
  });
});

api.get('/events/:id', (req, res) => {
  const event = store.getEvent(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  res.json({ event: { ...event, yesCount: store.yesCount(event.id) } });
});

api.post('/events', (req, res) => {
  const { errors, values } = validateEvent(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  const event = store.createEvent(values);
  res.status(201).json({ event: { ...event, yesCount: 0 } });
});

api.put('/events/:id', (req, res) => {
  const event = store.getEvent(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  const { errors, values } = validateEvent(req.body || {});
  const yesCount = store.yesCount(event.id);
  if (
    !errors.capacity &&
    Number(values.capacity) < yesCount
  ) {
    errors.capacity = `Capacity cannot be lower than the current ${yesCount} yes RSVP(s).`;
  }
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  const updated = store.updateEvent(event.id, values);
  res.json({ event: { ...updated, yesCount } });
});

api.delete('/events/:id', (req, res) => {
  const deleted = store.deleteEvent(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Event not found.' });
  res.status(204).end();
});

// RSVPs
api.post('/events/:id/rsvps', (req, res) => {
  const event = store.getEvent(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  const { errors, values } = validateRsvp(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ errors });

  const existing = store.getRsvpByEmail(event.id, values.email);

  // Capacity check applies when this RSVP would become (or stay) a "yes".
  const becomesYes = values.status === 'yes' && (!existing || existing.status !== 'yes');
  if (becomesYes && store.yesCount(event.id) >= event.capacity) {
    return res.status(409).json({ error: 'Event full' });
  }

  const rsvp = existing
    ? store.updateRsvp(event.id, existing.id, values)
    : store.createRsvp(event.id, values);
  res.status(existing ? 200 : 201).json({
    rsvp,
    yesCount: store.yesCount(event.id),
    capacity: event.capacity,
  });
});

api.get('/events/:id/rsvps', (req, res) => {
  const event = store.getEvent(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  res.json({ rsvps: store.listRsvps(event.id) });
});

// Unknown API routes return JSON 404 rather than falling through to the SPA.
api.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Use an Express app as the Vite middleware so responses keep Express helpers
// such as res.status() and res.json(). Connect's raw ServerResponse lacks them.
const apiApp = express();
apiApp.use(api);

module.exports = { api: apiApp, router: api };

# Event RSVP

A small full-stack event RSVP app generated with Bolt and then evaluated and corrected. Create and manage events, let visitors RSVP yes or no, and see how many yes responses an event has against its capacity.

## Features

- Create, view, edit, and delete events.
- Event details include a title, description, date and time, location, and positive-integer capacity.
- Visitors RSVP with their name, email, and yes/no status.
- The API blocks yes responses when an event is full. No responses do not use capacity. Changing a no to yes checks capacity again.
- Reusing an email on the same event updates that attendee's response instead of creating a duplicate.
- Required fields, email, date/time, and capacity are validated with readable errors.
- Events and RSVPs persist in a local JSON file; no cloud database or API key is needed.

## Prerequisites

- Node.js 20.19+ (or 22.12+)
- npm

## Install

From this directory, run:

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The Vite plugin mounts the Express API app under `/api` in the same server, so the UI and API share one port during development.

For a production-style local run:

```bash
npm run build
npm start
```

Then open `http://localhost:3001` (or the port printed by the server). The production server serves the built UI and API together.

## Environment

No environment variables are required. `PORT` optionally changes the production server port (default `3001`). `DATA_FILE` optionally changes where the JSON database is stored (default `server/data.json`). The data file is created when the app first saves an event or RSVP.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/events` | List events with yes counts |
| `POST` | `/api/events` | Create an event |
| `GET` | `/api/events/:id` | Read an event |
| `PUT` | `/api/events/:id` | Update an event |
| `DELETE` | `/api/events/:id` | Delete an event and its RSVPs |
| `GET` | `/api/events/:id/rsvps` | List an event's RSVPs |
| `POST` | `/api/events/:id/rsvps` | Create or update an RSVP |

Validation errors return `400`; missing resources and routes return JSON `404`; a yes RSVP that would exceed capacity returns `409` with `{"error":"Event full"}`.

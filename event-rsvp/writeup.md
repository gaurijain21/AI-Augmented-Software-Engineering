# Week 9 — Generate and Critique

## Prompts and iterations

I used Bolt to generate one Event RSVP app. It took three prompts total: the first prompt generated the app, and I sent two follow-up prompts to diagnose and correct the development startup and API routing.

### Prompt 1 — Initial app

> Build a small Event RSVP web app with a clean, simple, accessible interface.
>
> **Entities**
> - Event: title, description, date/time, location, capacity (positive integer).
> - RSVP: attendee name, email, status (yes/no), linked to an event.
>
> **Features**
> - Create, view, edit, and delete events (CRUD).
> - On an event page, visitors can RSVP yes or no with their name and email.
> - Enforce capacity: block new yes RSVPs once full and show “Event full”. A no RSVP must not consume capacity. If a previous no RSVP changes to yes, check capacity again.
> - Show the current count of yes RSVPs versus capacity.
> - Validate required fields, valid email, positive integer capacity, and date/time. Provide friendly errors.
>
> **Implementation**
> - Use React with a small Node/Express API. Persist events and RSVPs in a local JSON file; do not require cloud services, paid hosting, API keys, or external databases.
> - Include setup, install, local run, and environment instructions in README.md.
> - Keep the app focused on this assignment; no authentication or unrelated features.

### Prompt 2 — Development startup fix

> The Event RSVP preview renders, but it shows “Could not load events. Is the API server running?” Please diagnose and fix the local development startup so the Express API is available when I open the Vite preview. Keep JSON-file persistence and do not add cloud services. Then verify that the preview loads events and RSVP routes work. Keep the change focused.

### Prompt 3 — API routing fix

> The latest fix caused Bolt's preview to open the Express server on port 3001, which fails with ENOENT for dist/index.html. The preview must continue serving the React app through Vite. Please fix the integration so /api routes work in Vite dev without exposing a competing Express preview port (prefer mounting only the API middleware with correct /api path handling, or another Bolt-compatible approach). Keep local JSON persistence, no cloud. Then reload the actual preview and verify both the Events page and API-backed event list. Do not claim success unless the preview renders correctly.

## Issues I found and fixed

1. **The generated preview could not load events.** Vite was serving the React page, but the Express API was not available to the preview. My first follow-up tried to start a separate Express process; that caused the preview to open port 3001 and fail because the production server expected a built `dist/index.html`. I asked Bolt to correct the integration by mounting the API router into Vite's middleware stack, so development uses one port and does not need the production static-file handler.

2. **An API request returned HTML instead of JSON.** Testing the new mount showed that `POST /api/events` returned the SPA page. The routes still included the `/api` prefix even though the router was mounted under `/api`, so they did not match. I asked Bolt to move the routes into a prefix-free Express router, mount it at `/api`, and return a JSON 404 for unknown API paths.

3. **The Vite-mounted API returned a 500 error.** A real local HTTP request showed `res.json is not a function`. The earlier route simulation had mocked an Express response, but Vite passes a plain Node response to middleware. I fixed this by wrapping the routes in an Express app and mounting that app at `/api`, so Express supplies the response helpers the handlers use.

4. **The README described the old server setup.** It still referred to the deleted `server/index.cjs` and said Vite started a separate API server. I updated it to match the final files and explain the Vite middleware setup, production run, prerequisites, and optional environment variables.

## Verification

Bolt reported that all 16 simulated API checks passed, including JSON responses for event routes, CRUD status codes, and capacity behavior (blocking an over-capacity yes RSVP while allowing no RSVPs). My local typecheck and production build both passed. A local HTTP request then caught the response-object bug the simulation missed; I fixed it and verified that the Vite-mounted API returned JSON, rejected an over-capacity yes RSVP with `409`, accepted a no RSVP, and returned a JSON `404` for an unknown API route.

The Bolt preview itself still showed the earlier port error after I reloaded it. Bolt had run out of free tokens, so I did not upgrade or spend money to restart its preview. I verified the React page and the API through a local Vite run instead of Bolt's live preview.

## What I learned

Generating the app gave me a working UI and most of the event and RSVP behavior much faster than I could build every screen by hand. I still had to inspect what it produced, because a successful build did not prove that the preview's API routes were connected correctly. A self-improving app could break first by accepting a change that passes isolated API tests but fails in the real runtime or sends the wrong response to the UI. I would require end-to-end checks against the actual dev and production entry points, keep a human approval step before applying generated changes, and roll back automatically when those checks fail.

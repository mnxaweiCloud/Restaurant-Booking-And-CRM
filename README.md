# TablePulse Bistro CRM (MERN)

Full-stack Restaurant Reservation & Table Management CRM built with MongoDB, Express.js, React (Vite), and Node.js.

## Quick Start

1. **Seed the database** (uses `MONGO_URI` in `server/.env` if running, or automatically starts an embedded MongoDB persisted in `server/.mongodb-data`):
   ```bash
   npm run seed
   ```
2. **Start the API server** (`http://localhost:5000`):
   ```bash
   npm run server
   ```
3. **Start the React client** (`http://localhost:5173`):
   ```bash
   npm run client
   ```

## Demo Credentials & Public Routes
- **One-Click Demo Host / Demo Manager** buttons are available directly on `/login`.
- Host Login: `host@tablepulse.io` / `demo1234`
- Manager (Admin) Login: `manager@tablepulse.io` / `demo1234`
- Public Customer Booking (no login required): `/book`
- Public Booking Lookup & Self-Service Modify/Cancel: `/lookup` (demo code: `TP-4829`)

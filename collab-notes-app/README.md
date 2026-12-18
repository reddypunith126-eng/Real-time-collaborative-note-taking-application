# Collaborative Note-Taking App

A React + Express + Socket.IO full-stack notes app for the AI Assisted Software Development Lab assignment.

## Features
- Create, read, update and delete notes (REST API)
- Colour-coded masonry note cards
- Pin notes, search notes, filter by tags
- Markdown editor and preview
- Live updates across browser tabs using Socket.IO
- Export all notes to a `.md` file
- Export/print notes to PDF using the browser print dialog

## Run locally in VS Code

Requirements: Node.js 18 or newer.

1. Extract this ZIP and open the `collab-notes-app` folder in VS Code.
2. Open Terminal in that folder and run:

   ```bash
   npm install
   npm install --prefix client
   npm install --prefix server
   npm run dev
   ```

3. Open `http://localhost:5173`.
4. The Express API runs at `http://localhost:5000`.
5. To test live sync, open the app in two browser tabs and create/edit a note in one tab.

## Deploy

### Backend (Render)
1. Push the project to GitHub.
2. In Render, create a **New Web Service** connected to the repository.
3. Set **Root Directory** to `server`.
4. Build command: `npm install`
5. Start command: `npm start`
6. Add environment variable `CLIENT_URL` with your Vercel frontend URL (for example `https://your-app.vercel.app`).
7. Deploy and copy the backend URL, for example `https://your-notes-api.onrender.com`.

### Frontend (Vercel)
1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `client` (or keep repository root and use the included `vercel.json`).
3. Add environment variable `VITE_API_URL` = your Render backend URL, with no trailing slash.
4. Deploy/redeploy.

Note: Vercel is suitable for hosting the React frontend. This project runs the persistent Express + Socket.IO server separately (for example on Render), because a normal Vercel serverless deployment is not a suitable always-on Socket.IO server. The included JSON-file storage is intended for a quick lab/demo. For durable production storage, replace it with MongoDB or another hosted database; Render's local filesystem may be ephemeral unless a persistent disk is configured.

## API endpoints
- `GET /api/health`
- `GET /api/notes`
- `POST /api/notes` — JSON body: `{ "title": "Title", "content": "Text", "tags": ["work"], "color": "#fff2b8" }`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`

Socket.IO event: `notes:changed` is broadcast whenever a note is created, updated or deleted.

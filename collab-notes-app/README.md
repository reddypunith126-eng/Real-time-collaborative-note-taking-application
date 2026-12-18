# Collaborative Note-Taking App

A React notes app with a local Express API and Vercel Functions deployment.

## Features
- Create, read, update and delete notes (REST API)
- Colour-coded masonry note cards
- Pin notes, search notes, filter by tags
- Markdown editor and preview
- Live updates across browser tabs using periodic refresh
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

### Deploy the complete app on Vercel
1. Push the project to GitHub and import the repository into Vercel.
2. When Vercel detects multiple applications, import **client** as a standalone project. Its `api` directory contains the Vercel Functions; do not import the old `server` app.
3. In the Vercel project, open **Storage**, create a **private Blob** store, and connect it to the project. This supplies the Blob credentials used by the API.
4. Deploy the project. The frontend and API are served from the same Vercel URL.
5. To test locally, install the client dependencies and start the existing local server and Vite client as described above. Local API requests are proxied to port 5000.

The Vercel API stores each note in private Blob storage. Since Vercel Functions cannot host a persistent Socket.IO server, the client refreshes notes every three seconds instead. For local development, the existing Express server still stores notes in `server/notes.json`.

### Express backend CORS
The Express server allows `https://collab-notes-delta.vercel.app` and `http://localhost:5173` by default. To allow additional origins, set `CORS_ALLOWED_ORIGINS` to a comma-separated list. The existing `CLIENT_URL` variable is also supported.

## API endpoints
- `GET /api/health`
- `GET /api/notes`
- `POST /api/notes` — JSON body: `{ "title": "Title", "content": "Text", "tags": ["work"], "color": "#fff2b8" }`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`

Socket.IO event: `notes:changed` is broadcast whenever a note is created, updated or deleted.

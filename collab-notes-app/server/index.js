import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'notes.json');
const app = express();
const server = createServer(app);
const defaultAllowedOrigins = [
  'https://collab-notes-delta.vercel.app',
  'http://localhost:5173',
];
const configuredOrigins = [process.env.CORS_ALLOWED_ORIGINS, process.env.CLIENT_URL]
  .filter(Boolean)
  .flatMap(value => value.split(','))
  .map(origin => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...configuredOrigins])];
const corsOptions = {
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};
app.options('*', cors(corsOptions));
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
const io = new Server(server, { cors: { origin: allowedOrigins, credentials: true, methods: ['GET', 'POST', 'PUT', 'DELETE'] } });

function readNotes() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}
let notes = readNotes();
function saveNotes() { fs.writeFileSync(DATA_FILE, JSON.stringify(notes, null, 2)); }
function notifyClients() { io.emit('notes:changed'); }

app.get('/api/health', (_req, res) => res.json({ status: 'ok', message: 'Collaborative Notes API is running' }));
app.get('/api/notes', (_req, res) => res.json([...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt))));
app.post('/api/notes', (req, res) => {
  const { title, content = '', tags = [], color = '#fff2b8' } = req.body;
  if (!title || !String(title).trim()) return res.status(400).json({ error: 'Title is required' });
  const now = new Date().toISOString();
  const note = { id: randomUUID(), title: String(title).trim(), content: String(content), tags: Array.isArray(tags) ? tags : [], color, pinned: false, createdAt: now, updatedAt: now };
  notes.push(note); saveNotes(); notifyClients(); res.status(201).json(note);
});
app.put('/api/notes/:id', (req, res) => {
  const index = notes.findIndex(n => n.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Note not found' });
  const old = notes[index];
  notes[index] = { ...old, ...req.body, id: old.id, createdAt: old.createdAt, updatedAt: new Date().toISOString() };
  saveNotes(); notifyClients(); res.json(notes[index]);
});
app.delete('/api/notes/:id', (req, res) => {
  const before = notes.length; notes = notes.filter(n => n.id !== req.params.id);
  if (notes.length === before) return res.status(404).json({ error: 'Note not found' });
  saveNotes(); notifyClients(); res.json({ message: 'Note deleted' });
});

io.on('connection', socket => { socket.emit('connected', { message: 'Connected to live notes' }); });
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Notes API running on port ${PORT}`));

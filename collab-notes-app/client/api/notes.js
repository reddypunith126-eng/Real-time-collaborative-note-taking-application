import { randomUUID } from 'node:crypto';
import { listNotes, saveNote } from '../lib/notes-store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      return res.status(200).json(await listNotes());
    } catch (error) {
      console.error('Failed to list notes:', error);
      return res.status(500).json({ error: 'Failed to load notes' });
    }
  }

  if (req.method === 'POST') {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'A JSON request body is required' });
    }
    if (!body.title || !String(body.title).trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const now = new Date().toISOString();
    const note = {
      id: randomUUID(),
      title: String(body.title).trim(),
      content: String(body.content ?? ''),
      tags: Array.isArray(body.tags) ? body.tags : [],
      color: body.color || '#fff2b8',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveNote(note);
      return res.status(201).json(note);
    } catch (error) {
      console.error('Failed to create note:', error);
      return res.status(500).json({ error: 'Failed to save note' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}

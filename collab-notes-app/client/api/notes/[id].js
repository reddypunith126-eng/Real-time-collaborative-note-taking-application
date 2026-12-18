import { getNote, saveNote, deleteNote } from '../../lib/notes-store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!/^[\da-f-]{36}$/i.test(id)) {
    return res.status(400).json({ error: 'Invalid note ID' });
  }

  if (req.method === 'PUT') {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'A JSON request body is required' });
    }

    try {
      const current = await getNote(id);
      if (!current) return res.status(404).json({ error: 'Note not found' });
      const updated = {
        ...current,
        ...body,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      };
      await saveNote(updated);
      return res.status(200).json(updated);
    } catch (error) {
      console.error('Failed to update note:', error);
      return res.status(500).json({ error: 'Failed to update note' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const deleted = await deleteNote(id);
      if (!deleted) return res.status(404).json({ error: 'Note not found' });
      return res.status(200).json({ message: 'Note deleted' });
    } catch (error) {
      console.error('Failed to delete note:', error);
      return res.status(500).json({ error: 'Failed to delete note' });
    }
  }

  res.setHeader('Allow', 'PUT, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
}

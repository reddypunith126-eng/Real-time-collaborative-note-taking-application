import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import ReactMarkdown from 'react-markdown';
import { Plus, Search, Pin, Pencil, Trash2, X, FileDown, FileText, Eye, Edit3, Wifi, WifiOff } from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const api = axios.create({ baseURL: `${API}/api` });
const colors = ['#fff2b8', '#dff4e7', '#e5e9ff', '#ffe2dc', '#f1e2ff', '#dff3fa'];

export default function App() {
  const [notes, setNotes] = useState([]);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(false);
  const [online, setOnline] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', tags: '', color: colors[0] });
  const [error, setError] = useState('');

  async function loadNotes() {
    try { const { data } = await api.get('/notes'); setNotes(data); setError(''); }
    catch { setError('Cannot connect to the API. Check that the backend is running.'); }
  }

  useEffect(() => {
    loadNotes();
    const socket = io(API || window.location.origin, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => setOnline(true));
    socket.on('disconnect', () => setOnline(false));
    socket.on('notes:changed', loadNotes);
    return () => socket.disconnect();
  }, []);

  const allTags = useMemo(() => ['All', ...new Set(notes.flatMap(n => n.tags || []))], [notes]);
  const visibleNotes = useMemo(() => notes
    .filter(n => tag === 'All' || (n.tags || []).includes(tag))
    .filter(n => `${n.title} ${n.content} ${(n.tags || []).join(' ')}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt)), [notes, tag, query]);

  function openNew() {
    setEditing(null); setForm({ title: '', content: '', tags: '', color: colors[Math.floor(Math.random() * colors.length)] });
    setPreview(false); setModal(true);
  }
  function openEdit(note) {
    setEditing(note); setForm({ title: note.title, content: note.content, tags: (note.tags || []).join(', '), color: note.color || colors[0] });
    setPreview(false); setModal(true);
  }
  async function saveNote(e) {
    e.preventDefault();
    const payload = { title: form.title.trim(), content: form.content, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean), color: form.color };
    if (!payload.title) return;
    try {
      if (editing) await api.put(`/notes/${editing.id}`, payload);
      else await api.post('/notes', payload);
      setModal(false); await loadNotes();
    } catch { setError('Could not save the note. Please check the backend.'); }
  }
  async function removeNote(id) {
    if (!window.confirm('Delete this note?')) return;
    try { await api.delete(`/notes/${id}`); await loadNotes(); }
    catch { setError('Could not delete the note.'); }
  }
  async function togglePin(note) {
    try { await api.put(`/notes/${note.id}`, { ...note, pinned: !note.pinned }); await loadNotes(); }
    catch { setError('Could not update the note.'); }
  }
  function exportMarkdown() {
    const text = notes.map(n => `# ${n.title}\n\n${n.content}\n\nTags: ${(n.tags || []).join(', ')}\n\n---\n`).join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
    const a = document.createElement('a'); a.href = url; a.download = 'my-notes.md'; a.click(); URL.revokeObjectURL(url);
  }
  function exportPDF() { window.print(); }

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-icon">✦</div><div><h1>Collab Notes</h1><p>Your ideas, together.</p></div></div>
      <div className="header-actions"><span className={`connection ${online ? 'connected' : ''}`}>{online ? <Wifi size={15}/> : <WifiOff size={15}/>} {online ? 'Live sync' : 'Connecting'}</span><button className="secondary" onClick={exportMarkdown}><FileDown size={16}/> Export .md</button><button className="secondary" onClick={exportPDF}><FileText size={16}/> Export PDF</button><button className="primary" onClick={openNew}><Plus size={18}/> New note</button></div>
    </header>
    <section className="intro"><div><p className="eyebrow">YOUR WORKSPACE</p><h2>All your thoughts in one place.</h2><p className="subtext">Create, organize and share notes with your team in real time.</p></div><div className="note-count"><strong>{notes.length}</strong><span>{notes.length === 1 ? 'NOTE' : 'NOTES'}</span></div></section>
    {error && <div className="error">{error}</div>}
    <section className="toolbar"><div className="search"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search notes, content or tags..." /></div><div className="filters">{allTags.map(t => <button key={t} className={tag === t ? 'filter active' : 'filter'} onClick={() => setTag(t)}>{t}</button>)}</div></section>
    {visibleNotes.length ? <section className="notes-grid">{visibleNotes.map(note => <article className="note-card" key={note.id} style={{ background: note.color || colors[0] }}>
      <div className="card-top"><span className="date">{new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><div className="card-actions"><button title={note.pinned ? 'Unpin' : 'Pin'} onClick={() => togglePin(note)} className={note.pinned ? 'pinned' : ''}><Pin size={16}/></button><button title="Edit" onClick={() => openEdit(note)}><Pencil size={16}/></button><button title="Delete" onClick={() => removeNote(note.id)}><Trash2 size={16}/></button></div></div>
      <h3>{note.title}</h3><div className="note-content"><ReactMarkdown>{note.content || '*No content yet*'}</ReactMarkdown></div>
      <div className="card-footer"><div className="tags">{(note.tags || []).map(t => <span key={t}>#{t}</span>)}</div>{note.pinned && <span className="pin-label"><Pin size={12}/> Pinned</span>}</div>
    </article>)}</section> : <div className="empty"><div className="empty-icon">✎</div><h3>{query || tag !== 'All' ? 'No matching notes' : 'Your workspace is empty'}</h3><p>{query || tag !== 'All' ? 'Try another search or tag.' : 'Create your first note and get your ideas flowing.'}</p>{!query && tag === 'All' && <button className="primary" onClick={openNew}><Plus size={17}/> Create a note</button>}</div>}
    <footer>Made for teamwork <span>•</span> Changes sync across connected browsers</footer>
    {modal && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal(false)}><form className="modal" onSubmit={saveNote}>
      <div className="modal-head"><div><p className="eyebrow">NOTE EDITOR</p><h2>{editing ? 'Edit note' : 'Create a note'}</h2></div><button type="button" className="close" onClick={() => setModal(false)}><X/></button></div>
      <label>Title<input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Give your note a title" required /></label>
      <div className="editor-label"><label>Content</label><div className="mode-switch"><button type="button" className={!preview ? 'selected' : ''} onClick={() => setPreview(false)}><Edit3 size={14}/> Edit</button><button type="button" className={preview ? 'selected' : ''} onClick={() => setPreview(true)}><Eye size={14}/> Preview</button></div></div>
      {preview ? <div className="markdown-preview"><ReactMarkdown>{form.content || '*Nothing to preview yet*'}</ReactMarkdown></div> : <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder={'Write your note...\n\nMarkdown supported: **bold**, *italic*, # Heading, - list'} rows="8"/>}
      <label>Tags <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="work, ideas, personal (comma separated)" /></label>
      <label>Card colour<div className="color-options">{colors.map(c => <button type="button" key={c} aria-label="Choose note colour" className={form.color === c ? 'color-dot chosen' : 'color-dot'} style={{ background: c }} onClick={() => setForm({ ...form, color: c })}/>)}</div></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setModal(false)}>Cancel</button><button className="primary" type="submit">{editing ? 'Save changes' : 'Create note'}</button></div>
    </form></div>}
  </main>;
}

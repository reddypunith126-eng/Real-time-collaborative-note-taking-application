import { del, get, list, put } from '@vercel/blob';

const NOTES_PREFIX = 'notes/';

function pathnameFor(id) {
  return `${NOTES_PREFIX}${id}.json`;
}

async function findBlob(pathname) {
  let cursor;
  do {
    const page = await list({
      prefix: pathname,
      limit: 1000,
      ...(cursor ? { cursor } : {}),
    });
    const match = page.blobs.find(blob => blob.pathname === pathname);
    if (match) return match;
    cursor = page.cursor;
    if (!page.hasMore) break;
  } while (cursor);
  return null;
}

async function readBlob(blob) {
  const result = await get(blob.url, { access: 'private' });
  if (!result) return null;
  return new Response(result.stream).json();
}

export async function listNotes() {
  const blobs = [];
  let cursor;

  do {
    const page = await list({
      prefix: NOTES_PREFIX,
      limit: 1000,
      ...(cursor ? { cursor } : {}),
    });
    blobs.push(...page.blobs);
    cursor = page.cursor;
    if (!page.hasMore) break;
  } while (cursor);

  const notes = await Promise.all(blobs.map(readBlob));
  return notes
    .filter(Boolean)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function getNote(id) {
  const blob = await findBlob(pathnameFor(id));
  return blob ? readBlob(blob) : null;
}

export async function saveNote(note) {
  await put(pathnameFor(note.id), JSON.stringify(note), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export async function deleteNote(id) {
  const blob = await findBlob(pathnameFor(id));
  if (!blob) return false;
  await del(blob.url);
  return true;
}

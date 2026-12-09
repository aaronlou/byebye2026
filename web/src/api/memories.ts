import type { FilterKind, Memory, MemoryPage } from '../types/memory';
import { requestJson } from './client';

const PAGE_SIZE = 12;

export interface FetchMemoriesParams {
  kind: FilterKind;
  cursor?: string;
  signal?: AbortSignal;
}

export function fetchMemories({ kind, cursor, signal }: FetchMemoriesParams): Promise<MemoryPage> {
  const search = new URLSearchParams({ limit: String(PAGE_SIZE) });
  if (kind !== 'all') {
    search.set('kind', kind);
  }
  if (cursor) {
    search.set('cursor', cursor);
  }
  return requestJson<MemoryPage>(`/api/memories?${search.toString()}`, { signal });
}

export function createNote(input: { content: string; authorName?: string }): Promise<{ memory: Memory }> {
  return requestJson<{ memory: Memory }>('/api/memories/note', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export function createBook(input: {
  title: string;
  bookAuthor?: string;
  content: string;
  authorName?: string;
}): Promise<{ memory: Memory }> {
  const body: { title: string; content: string; bookAuthor?: string; authorName?: string } = {
    title: input.title,
    content: input.content,
  };
  if (input.bookAuthor) {
    body.bookAuthor = input.bookAuthor;
  }
  if (input.authorName) {
    body.authorName = input.authorName;
  }
  return requestJson<{ memory: Memory }>('/api/memories/book', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function createPhotoMemory(input: {
  photos: File[];
  captions: string[];
  authorName?: string;
}): Promise<{ memory: Memory }> {
  const form = new FormData();
  for (const photo of input.photos) {
    form.append('photos', photo);
  }
  for (const caption of input.captions) {
    form.append('captions', caption);
  }
  if (input.authorName) {
    form.append('authorName', input.authorName);
  }
  return requestJson<{ memory: Memory }>('/api/memories/photos', { method: 'POST', body: form });
}

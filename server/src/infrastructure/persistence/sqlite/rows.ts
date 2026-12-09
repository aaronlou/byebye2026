import type { MemoryKind } from '../../../domain/memory/Memory.js';

export interface MemoryRow {
  id: string;
  kind: MemoryKind;
  author_name: string | null;
  content: string | null;
  book_title: string | null;
  book_author: string | null;
  created_at: string;
}

export interface PhotoRow {
  id: string;
  memory_id: string;
  position: number;
  url: string;
  width: number;
  height: number;
  preview_url: string | null;
  preview_width: number | null;
  preview_height: number | null;
  preview_size_bytes: number | null;
  placeholder_color: string;
  size_bytes: number;
  caption: string;
}

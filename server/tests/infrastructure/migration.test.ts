import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import Database from 'better-sqlite3';
import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../src/infrastructure/persistence/sqlite/openDatabase.js';

/** 升级前的结构：kind 只允许 note / photos，没有书的字段。 */
const LEGACY_SCHEMA = `
CREATE TABLE memories (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('note', 'photos')),
  author_name TEXT,
  content     TEXT,
  created_at  TEXT NOT NULL
);

CREATE INDEX idx_memories_created_at ON memories (created_at DESC, id DESC);
CREATE INDEX idx_memories_kind_created_at ON memories (kind, created_at DESC, id DESC);

CREATE TABLE photos (
  id               TEXT PRIMARY KEY,
  memory_id        TEXT NOT NULL REFERENCES memories (id) ON DELETE CASCADE,
  position         INTEGER NOT NULL,
  url              TEXT NOT NULL,
  width            INTEGER NOT NULL,
  height           INTEGER NOT NULL,
  placeholder_color TEXT NOT NULL,
  size_bytes       INTEGER NOT NULL,
  caption          TEXT NOT NULL,
  UNIQUE (memory_id, position)
);

CREATE INDEX idx_photos_memory_id ON photos (memory_id, position);
`;

let tempDir: string | null = null;

afterEach(() => {
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

function createLegacyDatabase(): string {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'byebye2026-migrate-'));
  const file = path.join(tempDir, 'legacy.sqlite');
  const legacy = new Database(file);
  legacy.exec(LEGACY_SCHEMA);

  legacy
    .prepare('INSERT INTO memories (id, kind, author_name, content, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(
      '11111111-1111-4111-8111-111111111111',
      'photos',
      '阿树',
      null,
      '2026-12-01T10:00:00.000Z',
    );
  legacy
    .prepare(
      `INSERT INTO photos (id, memory_id, position, url, width, height, placeholder_color, size_bytes, caption)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      '22222222-2222-4222-8222-222222222222',
      '11111111-1111-4111-8111-111111111111',
      0,
      '/uploads/a.webp',
      1200,
      800,
      '#d8c9b8',
      1024,
      '海边的清晨',
    );
  legacy.pragma('user_version = 0');
  legacy.close();
  return file;
}

describe('SQLite 迁移', () => {
  it('旧库升级后保留原有留念与摄影，并允许写入一本书', () => {
    const file = createLegacyDatabase();
    const database = openDatabase(file);

    expect(database.pragma('user_version', { simple: true })).toBe(3);

    const columns = (database.prepare('PRAGMA table_info(memories)').all() as Array<{ name: string }>).map(
      (column) => column.name,
    );
    expect(columns).toContain('book_title');
    expect(columns).toContain('book_author');

    const memory = database
      .prepare('SELECT id, kind, author_name, content, book_title, book_author FROM memories WHERE id = ?')
      .get('11111111-1111-4111-8111-111111111111') as Record<string, unknown>;
    expect(memory).toMatchObject({
      id: '11111111-1111-4111-8111-111111111111',
      kind: 'photos',
      author_name: '阿树',
      content: null,
      book_title: null,
      book_author: null,
    });
    expect(database.prepare('SELECT COUNT(*) AS count FROM photos').get()).toEqual({ count: 1 });

    const photoColumns = (database.prepare('PRAGMA table_info(photos)').all() as Array<{ name: string }>).map(
      (column) => column.name,
    );
    expect(photoColumns).toContain('preview_url');
    expect(photoColumns).toContain('preview_size_bytes');

    const photo = database
      .prepare(
        'SELECT preview_url, preview_width, preview_height, preview_size_bytes FROM photos WHERE id = ?',
      )
      .get('22222222-2222-4222-8222-222222222222') as Record<string, unknown>;
    expect(photo).toEqual({
      preview_url: '/uploads/a.webp',
      preview_width: 1200,
      preview_height: 800,
      preview_size_bytes: 1024,
    });
    expect(database.pragma('foreign_key_check')).toEqual([]);

    database
      .prepare(
        `INSERT INTO memories (id, kind, author_name, content, book_title, book_author, created_at)
         VALUES (?, 'book', ?, ?, ?, ?, ?)`,
      )
      .run(
        '33333333-3333-4333-8333-333333333333',
        null,
        '一场下了很多年的雨。',
        '百年孤独',
        '加西亚·马尔克斯',
        '2026-12-02T10:00:00.000Z',
      );

    const book = database
      .prepare('SELECT kind, content, book_title, book_author FROM memories WHERE id = ?')
      .get('33333333-3333-4333-8333-333333333333') as Record<string, unknown>;
    expect(book).toEqual({
      kind: 'book',
      content: '一场下了很多年的雨。',
      book_title: '百年孤独',
      book_author: '加西亚·马尔克斯',
    });
    database.close();
  });

  it('全新数据库直接带上支持一本书与图片预览的结构', () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'byebye2026-fresh-'));
    const file = path.join(tempDir, 'fresh.sqlite');
    const database = openDatabase(file);

    expect(database.pragma('user_version', { simple: true })).toBe(3);
    const columns = (database.prepare('PRAGMA table_info(memories)').all() as Array<{ name: string }>).map(
      (column) => column.name,
    );
    expect(columns).toContain('book_title');
    expect(columns).toContain('book_author');

    const photoColumns = (database.prepare('PRAGMA table_info(photos)').all() as Array<{ name: string }>).map(
      (column) => column.name,
    );
    expect(photoColumns).toContain('preview_url');
    expect(photoColumns).toContain('preview_width');
    expect(photoColumns).toContain('preview_height');
    expect(photoColumns).toContain('preview_size_bytes');

    database
      .prepare(
        `INSERT INTO memories (id, kind, author_name, content, book_title, book_author, created_at)
         VALUES (?, 'book', NULL, ?, ?, NULL, ?)`,
      )
      .run(
        '44444444-4444-4444-8444-444444444444',
        '把日子过成自己的。',
        '我与地坛',
        '2026-12-03T10:00:00.000Z',
      );
    expect(database.prepare('SELECT COUNT(*) AS count FROM memories').get()).toEqual({ count: 1 });
    database.close();
  });
});

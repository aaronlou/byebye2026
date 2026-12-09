import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS memories (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('note', 'photos')),
  author_name TEXT,
  content     TEXT,
  created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memories_created_at ON memories (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_memories_kind_created_at ON memories (kind, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS photos (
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

CREATE INDEX IF NOT EXISTS idx_photos_memory_id ON photos (memory_id, position);
`;

export type SqliteDatabase = Database.Database;

/** 打开数据库并建表。数据目录不存在时自动创建。 */
export function openDatabase(filePath: string): SqliteDatabase {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const database = new Database(filePath);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');
  database.pragma('busy_timeout = 5000');
  database.exec(SCHEMA);
  return database;
}

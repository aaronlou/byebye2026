import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

/** 当前数据结构版本：3 起为摄影作品保存「预览图 + 高清图」两级资源。 */
const LATEST_SCHEMA_VERSION = 3;

const LATEST_SCHEMA = `
CREATE TABLE IF NOT EXISTS memories (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('note', 'photos', 'book')),
  author_name TEXT,
  content     TEXT,
  book_title  TEXT,
  book_author TEXT,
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
  preview_url      TEXT,
  preview_width    INTEGER,
  preview_height   INTEGER,
  preview_size_bytes INTEGER,
  placeholder_color TEXT NOT NULL,
  size_bytes       INTEGER NOT NULL,
  caption          TEXT NOT NULL,
  UNIQUE (memory_id, position)
);

CREATE INDEX IF NOT EXISTS idx_photos_memory_id ON photos (memory_id, position);
`;

export type SqliteDatabase = Database.Database;

/** 打开数据库并迁移到最新结构。数据目录不存在时自动创建。 */
export function openDatabase(filePath: string): SqliteDatabase {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const database = new Database(filePath);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');
  database.pragma('busy_timeout = 5000');
  migrate(database);
  return database;
}

/**
 * 迁移策略：
 *   - 全新数据库：直接建最新结构；
 *   - 旧数据库（无 user_version 或版本较旧）：重建 memories 表，
 *     放宽 kind 的 CHECK 并补上书的字段，原有留念与摄影数据原样保留。
 */
function migrate(database: SqliteDatabase): void {
  const version = readUserVersion(database);

  if (!tableExists(database, 'memories')) {
    database.exec(LATEST_SCHEMA);
    writeUserVersion(database, LATEST_SCHEMA_VERSION);
    return;
  }

  if (!columnExists(database, 'memories', 'book_title')) {
    rebuildMemoriesForBooks(database);
  }

  if (tableExists(database, 'photos') && !columnExists(database, 'photos', 'preview_url')) {
    addPhotoPreviewColumns(database);
  }

  if (version < LATEST_SCHEMA_VERSION) {
    writeUserVersion(database, LATEST_SCHEMA_VERSION);
  }
}

/**
 * 旧摄影数据只有一张图。升级时补上 preview_* 字段，并让预览图先回退到
 * 原地址；这样历史数据仍然能正常显示，新上传的作品才会生成真正的预览图。
 */
function addPhotoPreviewColumns(database: SqliteDatabase): void {
  const add = database.transaction(() => {
    database.exec(`
      ALTER TABLE photos ADD COLUMN preview_url TEXT;
      ALTER TABLE photos ADD COLUMN preview_width INTEGER;
      ALTER TABLE photos ADD COLUMN preview_height INTEGER;
      ALTER TABLE photos ADD COLUMN preview_size_bytes INTEGER;

      UPDATE photos
         SET preview_url = url,
             preview_width = width,
             preview_height = height,
             preview_size_bytes = size_bytes
       WHERE preview_url IS NULL;
    `);
  });
  add();
}

/**
 * SQLite 无法直接修改 CHECK 约束，只能按官方推荐的方式重建表。
 * 重建期间关闭外键，让 photos 的引用在表改名后继续成立。
 */
function rebuildMemoriesForBooks(database: SqliteDatabase): void {
  database.pragma('foreign_keys = OFF');
  try {
    const rebuild = database.transaction(() => {
      database.exec(`
        CREATE TABLE memories_v2 (
          id          TEXT PRIMARY KEY,
          kind        TEXT NOT NULL CHECK (kind IN ('note', 'photos', 'book')),
          author_name TEXT,
          content     TEXT,
          book_title  TEXT,
          book_author TEXT,
          created_at  TEXT NOT NULL
        );

        INSERT INTO memories_v2 (id, kind, author_name, content, book_title, book_author, created_at)
          SELECT id, kind, author_name, content, NULL, NULL, created_at FROM memories;

        DROP TABLE memories;
        ALTER TABLE memories_v2 RENAME TO memories;

        CREATE INDEX IF NOT EXISTS idx_memories_created_at ON memories (created_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_memories_kind_created_at ON memories (kind, created_at DESC, id DESC);
      `);
    });
    rebuild();
  } finally {
    database.pragma('foreign_keys = ON');
  }

  const violations = database.pragma('foreign_key_check') as unknown[];
  if (violations.length > 0) {
    throw new Error('数据库迁移后外键校验失败');
  }
}

function readUserVersion(database: SqliteDatabase): number {
  return database.pragma('user_version', { simple: true }) as number;
}

function writeUserVersion(database: SqliteDatabase, version: number): void {
  database.pragma(`user_version = ${version}`);
}

function tableExists(database: SqliteDatabase, table: string): boolean {
  const row = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  return row !== undefined;
}

function columnExists(database: SqliteDatabase, table: string, column: string): boolean {
  const rows = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === column);
}

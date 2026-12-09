import { ImageAsset } from '../../../domain/memory/ImageAsset.js';
import { Memory, type MemoryKind } from '../../../domain/memory/Memory.js';
import { MemoryCursor } from '../../../domain/memory/MemoryCursor.js';
import { MemoryId } from '../../../domain/memory/MemoryId.js';
import { Photo } from '../../../domain/memory/Photo.js';
import type {
  MemoryPage,
  MemoryPageQuery,
  MemoryRepository,
  MemoryStats,
} from '../../../domain/memory/MemoryRepository.js';
import type { SqliteDatabase } from './openDatabase.js';
import type { MemoryRow, PhotoRow } from './rows.js';

/** SQLite 版留念仓储：把领域聚合与数据表互相转换。 */
export class SqliteMemoryRepository implements MemoryRepository {
  constructor(private readonly database: SqliteDatabase) {}

  save(memory: Memory): void {
    const primitives = memory.toPrimitives();
    const insertMemory = this.database.prepare(`
      INSERT INTO memories (id, kind, author_name, content, book_title, book_author, created_at)
      VALUES (@id, @kind, @authorName, @content, @bookTitle, @bookAuthor, @createdAt)
      ON CONFLICT (id) DO UPDATE SET
        kind = excluded.kind,
        author_name = excluded.author_name,
        content = excluded.content,
        book_title = excluded.book_title,
        book_author = excluded.book_author
    `);
    const deletePhotos = this.database.prepare('DELETE FROM photos WHERE memory_id = ?');
    const insertPhoto = this.database.prepare(`
      INSERT INTO photos (
        id, memory_id, position, url, width, height,
        preview_url, preview_width, preview_height, preview_size_bytes,
        placeholder_color, size_bytes, caption
      )
      VALUES (
        @id, @memoryId, @position, @url, @width, @height,
        @previewUrl, @previewWidth, @previewHeight, @previewSizeBytes,
        @placeholderColor, @sizeBytes, @caption
      )
    `);

    const persist = this.database.transaction(() => {
      insertMemory.run({
        id: primitives.id,
        kind: primitives.kind,
        authorName: primitives.authorName,
        content: primitives.content,
        bookTitle: primitives.book?.title ?? null,
        bookAuthor: primitives.book?.author ?? null,
        createdAt: primitives.createdAt,
      });
      deletePhotos.run(primitives.id);
      for (const photo of primitives.photos) {
        insertPhoto.run({ ...photo, memoryId: primitives.id });
      }
    });
    persist();
  }

  findById(id: MemoryId): Memory | null {
    const row = this.database
      .prepare('SELECT id, kind, author_name, content, book_title, book_author, created_at FROM memories WHERE id = ?')
      .get(id.value) as MemoryRow | undefined;
    if (!row) {
      return null;
    }
    return this.toDomain(row, this.findPhotos([row.id]));
  }

  findPage(query: MemoryPageQuery): MemoryPage {
    const conditions: string[] = [];
    const parameters: unknown[] = [];

    if (query.kind) {
      conditions.push('kind = ?');
      parameters.push(query.kind);
    }
    if (query.cursor) {
      conditions.push('(created_at < ? OR (created_at = ? AND id < ?))');
      parameters.push(query.cursor.createdAt.toISOString(), query.cursor.createdAt.toISOString(), query.cursor.id.value);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    // 多取一条，用来判断是否还有下一页。
    const rows = this.database
      .prepare(
        `SELECT id, kind, author_name, content, book_title, book_author, created_at
         FROM memories ${where}
         ORDER BY created_at DESC, id DESC
         LIMIT ?`,
      )
      .all(...parameters, query.limit + 1) as MemoryRow[];

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const photos = this.findPhotos(pageRows.map((row) => row.id));

    const items = pageRows.map((row) => this.toDomain(row, photos));
    const last = pageRows.at(-1);
    const nextCursor = hasMore && last ? MemoryCursor.encode(new Date(last.created_at), MemoryId.of(last.id)) : null;

    return { items, nextCursor };
  }

  countByKind(): MemoryStats {
    const rows = this.database
      .prepare('SELECT kind, COUNT(*) AS count FROM memories GROUP BY kind')
      .all() as Array<{ kind: MemoryKind; count: number }>;

    const stats: MemoryStats = { total: 0, notes: 0, photoSets: 0, books: 0 };
    for (const row of rows) {
      stats.total += row.count;
      if (row.kind === 'note') {
        stats.notes = row.count;
      } else if (row.kind === 'photos') {
        stats.photoSets = row.count;
      } else {
        stats.books = row.count;
      }
    }
    return stats;
  }

  private findPhotos(memoryIds: readonly string[]): Map<string, PhotoRow[]> {
    const grouped = new Map<string, PhotoRow[]>();
    if (memoryIds.length === 0) {
      return grouped;
    }
    const placeholders = memoryIds.map(() => '?').join(', ');
    const rows = this.database
      .prepare(
        `SELECT id, memory_id, position, url, width, height,
                preview_url, preview_width, preview_height, preview_size_bytes,
                placeholder_color, size_bytes, caption
         FROM photos WHERE memory_id IN (${placeholders}) ORDER BY memory_id, position`,
      )
      .all(...memoryIds) as PhotoRow[];

    for (const row of rows) {
      const list = grouped.get(row.memory_id) ?? [];
      list.push(row);
      grouped.set(row.memory_id, list);
    }
    return grouped;
  }

  private toDomain(row: MemoryRow, photos: Map<string, PhotoRow[]>): Memory {
    return Memory.restore({
      id: row.id,
      kind: row.kind,
      authorName: row.author_name,
      content: row.content,
      book: row.book_title ? { title: row.book_title, author: row.book_author } : null,
      photos: (photos.get(row.id) ?? []).map((photo) => {
        const preview =
          photo.preview_url !== null &&
          photo.preview_width !== null &&
          photo.preview_height !== null &&
          photo.preview_size_bytes !== null
            ? ImageAsset.of({
                url: photo.preview_url,
                width: photo.preview_width,
                height: photo.preview_height,
                placeholderColor: photo.placeholder_color,
                sizeBytes: photo.preview_size_bytes,
              })
            : undefined;

        return Photo.restore({
          id: photo.id,
          position: photo.position,
          asset: ImageAsset.of({
            url: photo.url,
            width: photo.width,
            height: photo.height,
            placeholderColor: photo.placeholder_color,
            sizeBytes: photo.size_bytes,
          }),
          preview,
          caption: photo.caption,
        });
      }),
      createdAt: new Date(row.created_at),
    });
  }
}

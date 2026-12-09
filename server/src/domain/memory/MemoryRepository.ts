import { Memory } from './Memory.js';
import { MemoryCursor } from './MemoryCursor.js';
import { MemoryId } from './MemoryId.js';
import type { MemoryKind } from './Memory.js';

export interface MemoryPageQuery {
  kind?: MemoryKind;
  cursor?: MemoryCursor;
  /** 每页条数，由应用层负责限制上限。 */
  limit: number;
}

export interface MemoryPage {
  items: Memory[];
  /** 下一页游标；为 null 表示已经没有更多。 */
  nextCursor: string | null;
}

export interface MemoryStats {
  total: number;
  notes: number;
  photoSets: number;
  books: number;
}

/**
 * 留念仓储（端口）。
 *
 * 领域层只声明「需要什么能力」，具体用 SQLite 还是别的存储由基础设施层决定。
 */
export interface MemoryRepository {
  save(memory: Memory): void;
  findById(id: MemoryId): Memory | null;
  findPage(query: MemoryPageQuery): MemoryPage;
  countByKind(): MemoryStats;
}

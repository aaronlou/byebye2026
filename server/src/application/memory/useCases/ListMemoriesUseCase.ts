import { DomainError } from '../../../shared/domain/DomainError.js';
import type { MemoryKind } from '../../../domain/memory/Memory.js';
import { MEMORY_KINDS } from '../../../domain/memory/Memory.js';
import { MemoryCursor } from '../../../domain/memory/MemoryCursor.js';
import type { MemoryRepository, MemoryStats } from '../../../domain/memory/MemoryRepository.js';
import { toMemoryView, type MemoryView } from '../dto/MemoryView.js';

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 30;

export interface ListMemoriesInput {
  kind?: string;
  cursor?: string;
  limit?: number;
}

export interface ListMemoriesOutput {
  items: MemoryView[];
  nextCursor: string | null;
  stats: MemoryStats;
}

/** 用例：按时间倒序分页浏览留念，可按形态筛选。 */
export class ListMemoriesUseCase {
  constructor(private readonly repository: MemoryRepository) {}

  execute(input: ListMemoriesInput): ListMemoriesOutput {
    const kind = parseKind(input.kind);
    const limit = normalizeLimit(input.limit);
    const cursor = input.cursor ? MemoryCursor.decode(input.cursor) : undefined;

    const page = this.repository.findPage({ kind, cursor, limit });
    return {
      items: page.items.map(toMemoryView),
      nextCursor: page.nextCursor,
      stats: this.repository.countByKind(),
    };
  }
}

function parseKind(raw: string | undefined): MemoryKind | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  if (!MEMORY_KINDS.includes(raw as MemoryKind)) {
    throw new DomainError('INVALID_KIND', '未知的留念类型', 'kind');
  }
  return raw as MemoryKind;
}

function normalizeLimit(raw: number | undefined): number {
  if (raw === undefined || Number.isNaN(raw)) {
    return DEFAULT_PAGE_SIZE;
  }
  return Math.min(Math.max(Math.trunc(raw), 1), MAX_PAGE_SIZE);
}

import { DomainError } from '../../shared/domain/DomainError.js';
import { MemoryId } from './MemoryId.js';

/**
 * 列表分页游标（值对象）。
 *
 * 游标由「创建时间 + 标识」组成，保证在时间戳相同的情况下分页依然稳定。
 * 对外是不透明的字符串，客户端不应解析它。
 */
export class MemoryCursor {
  private constructor(
    readonly createdAt: Date,
    readonly id: MemoryId,
  ) {}

  static encode(createdAt: Date, id: MemoryId): string {
    return Buffer.from(`${createdAt.toISOString()}|${id.value}`, 'utf8').toString('base64url');
  }

  static decode(raw: string): MemoryCursor {
    let decoded: string;
    try {
      decoded = Buffer.from(raw, 'base64url').toString('utf8');
    } catch {
      throw new DomainError('INVALID_CURSOR', '分页游标无效', 'cursor');
    }
    const separator = decoded.lastIndexOf('|');
    if (separator <= 0) {
      throw new DomainError('INVALID_CURSOR', '分页游标无效', 'cursor');
    }
    const createdAt = new Date(decoded.slice(0, separator));
    if (Number.isNaN(createdAt.getTime())) {
      throw new DomainError('INVALID_CURSOR', '分页游标无效', 'cursor');
    }
    return new MemoryCursor(createdAt, MemoryId.of(decoded.slice(separator + 1)));
  }
}

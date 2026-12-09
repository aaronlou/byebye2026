import { DomainError } from '../../shared/domain/DomainError.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 留念的唯一标识（值对象）。 */
export class MemoryId {
  private constructor(readonly value: string) {}

  static of(value: string): MemoryId {
    if (!UUID_PATTERN.test(value)) {
      throw new DomainError('INVALID_MEMORY_ID', '留念标识格式不正确', 'id');
    }
    return new MemoryId(value.toLowerCase());
  }

  equals(other: MemoryId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

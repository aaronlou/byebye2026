import type { Clock } from '../../../shared/domain/Clock.js';
import { Author } from '../../../domain/memory/Author.js';
import { Book } from '../../../domain/memory/Book.js';
import { BookShare } from '../../../domain/memory/BookShare.js';
import { Memory } from '../../../domain/memory/Memory.js';
import type { MemoryRepository } from '../../../domain/memory/MemoryRepository.js';
import { toMemoryView, type MemoryView } from '../dto/MemoryView.js';

export interface CreateBookInput {
  title: string;
  bookAuthor?: string | null;
  content: string;
  authorName?: string | null;
}

/** 用例：分享 2026 年读过的一本书，写上书名与几句想说的话。 */
export class CreateBookUseCase {
  constructor(
    private readonly repository: MemoryRepository,
    private readonly clock: Clock,
  ) {}

  execute(input: CreateBookInput): MemoryView {
    const memory = Memory.createBook({
      author: Author.of(input.authorName),
      book: Book.of({ title: input.title, author: input.bookAuthor }),
      share: BookShare.of(input.content),
      createdAt: this.clock.now(),
    });
    this.repository.save(memory);
    return toMemoryView(memory);
  }
}

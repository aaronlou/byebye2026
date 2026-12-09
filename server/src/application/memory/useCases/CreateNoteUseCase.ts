import type { Clock } from '../../../shared/domain/Clock.js';
import { Author } from '../../../domain/memory/Author.js';
import { Memory } from '../../../domain/memory/Memory.js';
import { NoteContent } from '../../../domain/memory/NoteContent.js';
import type { MemoryRepository } from '../../../domain/memory/MemoryRepository.js';
import { toMemoryView, type MemoryView } from '../dto/MemoryView.js';

export interface CreateNoteInput {
  content: string;
  authorName?: string | null;
}

/** 用例：写下一句话（可匿名，可署名）。 */
export class CreateNoteUseCase {
  constructor(
    private readonly repository: MemoryRepository,
    private readonly clock: Clock,
  ) {}

  execute(input: CreateNoteInput): MemoryView {
    const memory = Memory.createNote({
      author: Author.of(input.authorName),
      content: NoteContent.of(input.content),
      createdAt: this.clock.now(),
    });
    this.repository.save(memory);
    return toMemoryView(memory);
  }
}

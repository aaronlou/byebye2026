import type { Memory } from '../types/memory';
import { formatDateTime } from '../utils/format';

interface NoteEntryProps {
  memory: Memory;
}

export function NoteEntry({ memory }: NoteEntryProps) {
  return (
    <article className="entry entry--note">
      <span className="entry__mark" aria-hidden="true" />
      <p className="entry__quote">{memory.content}</p>
      <p className="entry__meta">
        <span>{memory.authorName ?? '匿名'}</span>
        <span className="entry__dot" aria-hidden="true">
          ·
        </span>
        <time dateTime={memory.createdAt}>{formatDateTime(memory.createdAt)}</time>
      </p>
    </article>
  );
}

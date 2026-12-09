import type { Memory } from '../types/memory';
import { formatDateTime } from '../utils/format';

function BookIcon() {
  return (
    <svg
      className="book-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 6.4C10 5.1 7.6 4.5 4.5 4.5v13.2c3.1 0 5.5.6 7.5 1.9 2-1.3 4.4-1.9 7.5-1.9V4.5c-3.1 0-5.5.6-7.5 1.9Z" />
      <path d="M12 6.4v13.2" />
    </svg>
  );
}

interface BookEntryProps {
  memory: Memory;
}

/** 「一本书」的留念：像一张夹在纸页里的藏书票。 */
export function BookEntry({ memory }: BookEntryProps) {
  const book = memory.book;
  if (!book) {
    return null;
  }

  return (
    <article className="entry entry--book">
      <div className="book-card">
        <span className="book-card__spine" aria-hidden="true" />
        <div className="book-card__inner">
          <header className="book-card__head">
            <BookIcon />
            <span className="book-card__kicker">二〇二六 · 读过</span>
          </header>

          <h2 className="book-card__title">{book.title}</h2>
          {book.author ? <p className="book-card__author">{book.author}</p> : null}

          <span className="book-card__rule" aria-hidden="true" />

          {memory.content ? <blockquote className="book-card__quote">{memory.content}</blockquote> : null}
        </div>
      </div>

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

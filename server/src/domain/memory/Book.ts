import { DomainError, countCharacters, stripControlCharacters } from '../../shared/domain/DomainError.js';

export const BOOK_TITLE_MAX_LENGTH = 60;
export const BOOK_AUTHOR_MAX_LENGTH = 40;

/**
 * 一本书（值对象）。
 *
 * title 必填；author 指「这本书的作者」，可以留空——
 * 有人只记得书名，也值得把这本书留下。分享者自己的署名另由 Author 表达。
 */
export class Book {
  private constructor(
    readonly title: string,
    readonly author: string | null,
  ) {}

  static of(props: { title: string; author?: string | null }): Book {
    const title = toSingleLine(props.title);
    if (title.length === 0) {
      throw new DomainError('BOOK_TITLE_EMPTY', '写下书名吧', 'bookTitle');
    }
    if (countCharacters(title) > BOOK_TITLE_MAX_LENGTH) {
      throw new DomainError('BOOK_TITLE_TOO_LONG', `书名最多 ${BOOK_TITLE_MAX_LENGTH} 个字`, 'bookTitle');
    }

    const author = toSingleLine(props.author ?? '');
    if (countCharacters(author) > BOOK_AUTHOR_MAX_LENGTH) {
      throw new DomainError(
        'BOOK_AUTHOR_TOO_LONG',
        `书的作者最多 ${BOOK_AUTHOR_MAX_LENGTH} 个字`,
        'bookAuthor',
      );
    }

    return new Book(title, author.length > 0 ? author : null);
  }
}

function toSingleLine(raw: string): string {
  return stripControlCharacters(raw.replace(/\r?\n/g, ' '), { allowNewline: false })
    .replace(/\s+/g, ' ')
    .trim();
}

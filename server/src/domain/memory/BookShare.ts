import { DomainError, countCharacters, stripControlCharacters } from '../../shared/domain/DomainError.js';

export const BOOK_SHARE_MAX_LENGTH = 200;

/**
 * 「一本书」频道的分享语（值对象）。
 *
 * 形式与一句话相似，但语义不同：它是推荐这本书的理由，
 * 因此单独建模，错误提示也能说得更像「分享」而不是「留念」。
 */
export class BookShare {
  private constructor(readonly value: string) {}

  static of(raw: string): BookShare {
    const text = stripControlCharacters(raw, { allowNewline: true }).trim();
    if (text.length === 0) {
      throw new DomainError('BOOK_SHARE_EMPTY', '写几句分享的话吧', 'content');
    }
    if (countCharacters(text) > BOOK_SHARE_MAX_LENGTH) {
      throw new DomainError(
        'BOOK_SHARE_TOO_LONG',
        `分享的话最多 ${BOOK_SHARE_MAX_LENGTH} 个字`,
        'content',
      );
    }
    return new BookShare(text);
  }
}

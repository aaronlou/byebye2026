import { DomainError, countCharacters, stripControlCharacters } from '../../shared/domain/DomainError.js';

export const AUTHOR_NAME_MAX_LENGTH = 24;

/**
 * 署名（值对象）。
 *
 * 留念允许匿名：此时 name 为 null。匿名与署名在领域里是同一个概念的两态，
 * 因此不引入「空字符串」这类模糊表达。
 */
export class Author {
  private constructor(readonly name: string | null) {}

  static anonymous(): Author {
    return new Author(null);
  }

  static of(raw: string | null | undefined): Author {
    if (raw === null || raw === undefined) {
      return Author.anonymous();
    }

    const name = stripControlCharacters(raw, { allowNewline: false }).replace(/\s+/g, ' ').trim();
    if (name.length === 0) {
      return Author.anonymous();
    }
    if (countCharacters(name) > AUTHOR_NAME_MAX_LENGTH) {
      throw new DomainError(
        'AUTHOR_NAME_TOO_LONG',
        `署名最多 ${AUTHOR_NAME_MAX_LENGTH} 个字`,
        'authorName',
      );
    }
    return new Author(name);
  }

  get isAnonymous(): boolean {
    return this.name === null;
  }
}

import { DomainError, countCharacters, stripControlCharacters } from '../../shared/domain/DomainError.js';

export const NOTE_MAX_LENGTH = 200;

/** 「一句话」的内容（值对象）：非空，且不超过 200 字。 */
export class NoteContent {
  private constructor(readonly value: string) {}

  static of(raw: string): NoteContent {
    const text = stripControlCharacters(raw, { allowNewline: true }).trim();
    if (text.length === 0) {
      throw new DomainError('NOTE_EMPTY', '写下一句话吧', 'content');
    }
    if (countCharacters(text) > NOTE_MAX_LENGTH) {
      throw new DomainError('NOTE_TOO_LONG', `一句话最多 ${NOTE_MAX_LENGTH} 个字`, 'content');
    }
    return new NoteContent(text);
  }
}

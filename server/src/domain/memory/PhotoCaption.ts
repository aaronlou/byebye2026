import { DomainError, countCharacters, stripControlCharacters } from '../../shared/domain/DomainError.js';

export const PHOTO_CAPTION_MAX_LENGTH = 80;

/** 摄影作品的介绍（值对象）：每张照片必须配一句话。 */
export class PhotoCaption {
  private constructor(readonly value: string) {}

  static of(raw: string, position: number): PhotoCaption {
    const text = stripControlCharacters(raw, { allowNewline: false }).replace(/\s+/g, ' ').trim();
    if (text.length === 0) {
      throw new DomainError(
        'PHOTO_CAPTION_EMPTY',
        `第 ${position + 1} 张照片还没有写介绍`,
        `captions.${position}`,
      );
    }
    if (countCharacters(text) > PHOTO_CAPTION_MAX_LENGTH) {
      throw new DomainError(
        'PHOTO_CAPTION_TOO_LONG',
        `第 ${position + 1} 张照片的介绍最多 ${PHOTO_CAPTION_MAX_LENGTH} 个字`,
        `captions.${position}`,
      );
    }
    return new PhotoCaption(text);
  }
}

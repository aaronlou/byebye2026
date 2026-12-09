import { Memory, type MemoryKind } from '../../../domain/memory/Memory.js';

/** 面向界面的留念视图：只包含前端需要知道的字段。 */
export interface MemoryView {
  id: string;
  kind: MemoryKind;
  authorName: string | null;
  /** 一句话的内容，或一本书的分享语。 */
  content: string | null;
  book: { title: string; author: string | null } | null;
  photos: Array<{
    id: string;
    url: string;
    width: number;
    height: number;
    /** 列表用的压缩预览图；灯箱仍使用 url。 */
    previewUrl: string;
    previewWidth: number;
    previewHeight: number;
    placeholderColor: string;
    caption: string;
  }>;
  createdAt: string;
}

export function toMemoryView(memory: Memory): MemoryView {
  const primitives = memory.toPrimitives();
  return {
    id: primitives.id,
    kind: primitives.kind,
    authorName: primitives.authorName,
    content: primitives.content,
    book: primitives.book,
    photos: primitives.photos.map(
      ({ id, url, width, height, previewUrl, previewWidth, previewHeight, placeholderColor, caption }) => ({
        id,
        url,
        width,
        height,
        previewUrl,
        previewWidth,
        previewHeight,
        placeholderColor,
        caption,
      }),
    ),
    createdAt: primitives.createdAt,
  };
}

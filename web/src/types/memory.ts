export type MemoryKind = 'note' | 'photos' | 'book';

export type FilterKind = 'all' | MemoryKind;

export interface BookView {
  title: string;
  /** 书的作者；分享者自己的署名是 authorName。 */
  author: string | null;
}

export interface PhotoView {
  id: string;
  /** 灯箱用高清图。 */
  url: string;
  width: number;
  height: number;
  /** 列表用压缩预览图。 */
  previewUrl: string;
  previewWidth: number;
  previewHeight: number;
  placeholderColor: string;
  caption: string;
}

export interface Memory {
  id: string;
  kind: MemoryKind;
  authorName: string | null;
  /** 一句话的内容，或一本书的分享语。 */
  content: string | null;
  book: BookView | null;
  photos: PhotoView[];
  createdAt: string;
}

export interface MemoryStats {
  total: number;
  notes: number;
  photoSets: number;
  books: number;
}

export interface MemoryPage {
  items: Memory[];
  nextCursor: string | null;
  stats: MemoryStats;
}

/** 与领域规则保持一致的前端约束，仅用于即时提示；真正的校验在后端。 */
export const LIMITS = {
  noteMaxLength: 200,
  authorNameMaxLength: 24,
  captionMaxLength: 80,
  bookTitleMaxLength: 60,
  bookAuthorMaxLength: 40,
  bookShareMaxLength: 200,
  maxPhotos: 3,
  maxPhotoBytes: 12 * 1024 * 1024,
  acceptedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
} as const;

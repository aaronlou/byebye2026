export type MemoryKind = 'note' | 'photos';

export type FilterKind = 'all' | MemoryKind;

export interface PhotoView {
  id: string;
  url: string;
  width: number;
  height: number;
  placeholderColor: string;
  caption: string;
}

export interface Memory {
  id: string;
  kind: MemoryKind;
  authorName: string | null;
  content: string | null;
  photos: PhotoView[];
  createdAt: string;
}

export interface MemoryStats {
  total: number;
  notes: number;
  photoSets: number;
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
  maxPhotos: 3,
  maxPhotoBytes: 12 * 1024 * 1024,
  acceptedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
} as const;

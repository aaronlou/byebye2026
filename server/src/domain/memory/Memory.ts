import { randomUUID } from 'node:crypto';

import { DomainError } from '../../shared/domain/DomainError.js';
import { Author } from './Author.js';
import { Book } from './Book.js';
import { BookShare } from './BookShare.js';
import { MemoryId } from './MemoryId.js';
import { NoteContent } from './NoteContent.js';
import { Photo } from './Photo.js';

export type MemoryKind = 'note' | 'photos' | 'book';

export const MEMORY_KINDS: readonly MemoryKind[] = ['note', 'photos', 'book'];
export const MIN_PHOTOS = 1;
export const MAX_PHOTOS = 3;

export interface MemoryBook {
  title: string;
  /** 书的作者；与分享者的署名（authorName）是两件事。 */
  author: string | null;
}

export interface MemoryPrimitives {
  id: string;
  kind: MemoryKind;
  authorName: string | null;
  /** 一句话的内容，或一本书的分享语。 */
  content: string | null;
  book: MemoryBook | null;
  photos: Array<{
    id: string;
    position: number;
    url: string;
    width: number;
    height: number;
    previewUrl: string;
    previewWidth: number;
    previewHeight: number;
    previewSizeBytes: number;
    placeholderColor: string;
    sizeBytes: number;
    caption: string;
  }>;
  createdAt: string;
}

/**
 * 留念（聚合根）。
 *
 * 三种形态是同一个聚合的不同构造方式：
 *   - 一句话：note 存在、photos 为空、book 为空；
 *   - 摄影：photos 为 1~3 张、note 与 book 为空；
 *   - 一本书：book 与分享语（content）存在、photos 为空。
 *
 * 不变量全部在构造时校验，外部无法造出「既没有句子也没有照片也没有书」的留念。
 */
export class Memory {
  private constructor(
    readonly id: MemoryId,
    readonly kind: MemoryKind,
    readonly author: Author,
    private readonly note: NoteContent | null,
    private readonly photoList: readonly Photo[],
    private readonly bookInfo: Book | null,
    private readonly bookShare: BookShare | null,
    readonly createdAt: Date,
  ) {}

  static createNote(props: { author: Author; content: NoteContent; createdAt: Date }): Memory {
    return new Memory(
      MemoryId.of(randomUUID()),
      'note',
      props.author,
      props.content,
      [],
      null,
      null,
      props.createdAt,
    );
  }

  static createPhotos(props: { author: Author; photos: readonly Photo[]; createdAt: Date }): Memory {
    const photos = [...props.photos];
    if (photos.length < MIN_PHOTOS || photos.length > MAX_PHOTOS) {
      throw new DomainError('INVALID_PHOTO_COUNT', `请上传 ${MIN_PHOTOS}~${MAX_PHOTOS} 张照片`, 'photos');
    }
    photos.forEach((photo, index) => {
      if (photo.position !== index) {
        throw new DomainError('INVALID_PHOTO_ORDER', '照片顺序不连续', 'photos');
      }
    });
    return new Memory(
      MemoryId.of(randomUUID()),
      'photos',
      props.author,
      null,
      photos,
      null,
      null,
      props.createdAt,
    );
  }

  static createBook(props: {
    author: Author;
    book: Book;
    share: BookShare;
    createdAt: Date;
  }): Memory {
    return new Memory(
      MemoryId.of(randomUUID()),
      'book',
      props.author,
      null,
      [],
      props.book,
      props.share,
      props.createdAt,
    );
  }

  /** 供仓储从持久化数据重建聚合（不重新生成标识）。 */
  static restore(props: {
    id: string;
    kind: MemoryKind;
    authorName: string | null;
    content: string | null;
    book: MemoryBook | null;
    photos: readonly Photo[];
    createdAt: Date;
  }): Memory {
    const author = Author.of(props.authorName);
    if (props.kind === 'note') {
      if (props.content === null) {
        throw new DomainError('CORRUPTED_MEMORY', '留念数据缺少内容', 'content');
      }
      return new Memory(
        MemoryId.of(props.id),
        'note',
        author,
        NoteContent.of(props.content),
        [],
        null,
        null,
        props.createdAt,
      );
    }
    if (props.kind === 'photos') {
      return Memory.createPhotosWithId(props.id, author, props.photos, props.createdAt);
    }
    if (props.kind === 'book') {
      if (props.content === null || props.book === null) {
        throw new DomainError('CORRUPTED_MEMORY', '一本书缺少书名或分享的话', 'book');
      }
      return new Memory(
        MemoryId.of(props.id),
        'book',
        author,
        null,
        [],
        Book.of(props.book),
        BookShare.of(props.content),
        props.createdAt,
      );
    }
    throw new DomainError('CORRUPTED_MEMORY', '未知的留念类型', 'kind');
  }

  private static createPhotosWithId(
    id: string,
    author: Author,
    photos: readonly Photo[],
    createdAt: Date,
  ): Memory {
    if (photos.length < MIN_PHOTOS || photos.length > MAX_PHOTOS) {
      throw new DomainError('CORRUPTED_MEMORY', '留念数据中的照片数量不合法', 'photos');
    }
    return new Memory(MemoryId.of(id), 'photos', author, null, [...photos], null, null, createdAt);
  }

  /** 一句话的内容，或一本书的分享语。 */
  get content(): string | null {
    return this.note?.value ?? this.bookShare?.value ?? null;
  }

  get photos(): readonly Photo[] {
    return this.photoList;
  }

  get book(): MemoryBook | null {
    return this.bookInfo ? { title: this.bookInfo.title, author: this.bookInfo.author } : null;
  }

  get authorName(): string | null {
    return this.author.name;
  }

  get isAnonymous(): boolean {
    return this.author.isAnonymous;
  }

  toPrimitives(): MemoryPrimitives {
    return {
      id: this.id.value,
      kind: this.kind,
      authorName: this.authorName,
      content: this.content,
      book: this.book,
      photos: this.photoList.map((photo) => ({
        id: photo.id,
        position: photo.position,
        url: photo.asset.url,
        width: photo.asset.width,
        height: photo.asset.height,
        previewUrl: photo.previewAsset.url,
        previewWidth: photo.previewAsset.width,
        previewHeight: photo.previewAsset.height,
        previewSizeBytes: photo.previewAsset.sizeBytes,
        placeholderColor: photo.asset.placeholderColor,
        sizeBytes: photo.asset.sizeBytes,
        caption: photo.caption.value,
      })),
      createdAt: this.createdAt.toISOString(),
    };
  }
}

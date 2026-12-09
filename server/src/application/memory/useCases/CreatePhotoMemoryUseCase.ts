import { randomUUID } from 'node:crypto';

import type { Clock } from '../../../shared/domain/Clock.js';
import { DomainError } from '../../../shared/domain/DomainError.js';
import { Author } from '../../../domain/memory/Author.js';
import { ImageAsset } from '../../../domain/memory/ImageAsset.js';
import { MAX_PHOTOS, MIN_PHOTOS, Memory } from '../../../domain/memory/Memory.js';
import { Photo } from '../../../domain/memory/Photo.js';
import { PhotoCaption } from '../../../domain/memory/PhotoCaption.js';
import type { MemoryRepository } from '../../../domain/memory/MemoryRepository.js';
import { toMemoryView, type MemoryView } from '../dto/MemoryView.js';
import type { ImageProcessor, UploadedImage } from '../ports/ImageProcessor.js';
import type { ImageStorage } from '../ports/ImageStorage.js';

export interface CreatePhotoMemoryInput {
  authorName?: string | null;
  photos: Array<{ file: UploadedImage; caption: string }>;
}

/**
 * 用例：上传 1~3 张摄影作品，并为每张写一句介绍。
 *
 * 顺序很重要：先校验数量与介绍（不合法就立刻失败，不浪费图片处理），
 * 再处理图片、落盘，最后构造聚合入库。图片地址来自存储层，
 * 因此领域层始终只持有「已存在的资源」。
 */
export class CreatePhotoMemoryUseCase {
  constructor(
    private readonly repository: MemoryRepository,
    private readonly imageProcessor: ImageProcessor,
    private readonly imageStorage: ImageStorage,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreatePhotoMemoryInput): Promise<MemoryView> {
    if (input.photos.length < MIN_PHOTOS || input.photos.length > MAX_PHOTOS) {
      throw new DomainError(
        'INVALID_PHOTO_COUNT',
        `请上传 ${MIN_PHOTOS}~${MAX_PHOTOS} 张照片`,
        'photos',
      );
    }

    const captions = input.photos.map((photo, index) => PhotoCaption.of(photo.caption, index));
    const author = Author.of(input.authorName);

    const photos: Photo[] = [];
    for (const [index, photo] of input.photos.entries()) {
      const processed = await this.imageProcessor.process(photo.file);
      const photoId = randomUUID();

      // 两个版本分开落盘：列表只请求 preview，灯箱才请求 large。
      const largeUrl = await this.imageStorage.save(
        `${photoId}.webp`,
        processed.large.buffer,
        processed.large.mimeType,
      );
      const previewUrl = await this.imageStorage.save(
        `${photoId}-preview.webp`,
        processed.preview.buffer,
        processed.preview.mimeType,
      );

      photos.push(
        Photo.create({
          id: photoId,
          position: index,
          asset: ImageAsset.of({
            url: largeUrl,
            width: processed.large.width,
            height: processed.large.height,
            placeholderColor: processed.large.placeholderColor,
            sizeBytes: processed.large.sizeBytes,
          }),
          preview: ImageAsset.of({
            url: previewUrl,
            width: processed.preview.width,
            height: processed.preview.height,
            placeholderColor: processed.preview.placeholderColor,
            sizeBytes: processed.preview.sizeBytes,
          }),
          caption: captions[index]!.value,
        }),
      );
    }

    const memory = Memory.createPhotos({ author, photos, createdAt: this.clock.now() });
    this.repository.save(memory);
    return toMemoryView(memory);
  }
}

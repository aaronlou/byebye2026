import sharp from 'sharp';

import type {
  ImageProcessor,
  ImageVariant,
  ProcessedImage,
  UploadedImage,
} from '../../application/memory/ports/ImageProcessor.js';
import { ImageProcessingError, UnsupportedImageError } from '../../shared/application/ApplicationError.js';

const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/**
 * 灯箱用高清图：长边 3000px，足够大屏查看细节，但又不至于把原图
 * 的几十 MB 直接塞给浏览器。
 */
const LARGE_MAX_EDGE = 3000;
const LARGE_WEBP_QUALITY = 86;

/** 列表用预览图：长边 1200px，首屏和摄影流只需要这个尺寸。 */
const PREVIEW_MAX_EDGE = 1200;
const PREVIEW_WEBP_QUALITY = 72;

/** 超过这个像素数的图片直接拒绝，避免解码时耗尽内存。 */
const MAX_INPUT_PIXELS = 80_000_000;

/**
 * 基于 sharp 的图片处理：
 * 修正 EXIF 方向 → 生成高清图与预览图 → 统一编码为 WebP → 提取主色作为占位色。
 *
 * 两个版本都从原图重新渲染，保证预览图的清晰度；处理是串行的，
 * 避免一张超大图同时占用两份解码内存。
 */
export class SharpImageProcessor implements ImageProcessor {
  async process(image: UploadedImage): Promise<ProcessedImage> {
    if (!SUPPORTED_MIME_TYPES.has(image.mimeType)) {
      throw new UnsupportedImageError();
    }

    try {
      const large = await this.render(image, LARGE_MAX_EDGE, LARGE_WEBP_QUALITY);
      const preview = await this.render(image, PREVIEW_MAX_EDGE, PREVIEW_WEBP_QUALITY);
      const { dominant } = await sharp(preview.buffer).stats();
      const placeholderColor = toHexColor(dominant);

      return {
        large: { ...large, placeholderColor },
        preview: { ...preview, placeholderColor },
      };
    } catch (error) {
      if (error instanceof UnsupportedImageError) {
        throw error;
      }
      throw new ImageProcessingError();
    }
  }

  private async render(
    image: UploadedImage,
    maxEdge: number,
    quality: number,
  ): Promise<Omit<ImageVariant, 'placeholderColor'>> {
    const { data, info } = await sharp(image.buffer, {
      failOn: 'error',
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .rotate()
      .resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      mimeType: 'image/webp',
      width: info.width,
      height: info.height,
      sizeBytes: info.size,
    };
  }
}

function toHexColor(color: { r: number; g: number; b: number }): string {
  const channel = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`;
}

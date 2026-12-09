import sharp from 'sharp';

import type { ImageProcessor, ProcessedImage, UploadedImage } from '../../application/memory/ports/ImageProcessor.js';
import { ImageProcessingError, UnsupportedImageError } from '../../shared/application/ApplicationError.js';

const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
/** 长边上限：足够在高分屏上全屏欣赏，又不至于让首屏加载太慢。 */
const MAX_EDGE = 1800;
const WEBP_QUALITY = 82;
/** 超过这个像素数的图片直接拒绝，避免解码时耗尽内存。 */
const MAX_INPUT_PIXELS = 80_000_000;

/**
 * 基于 sharp 的图片处理：
 * 修正 EXIF 方向 → 限制长边 → 统一编码为 WebP → 提取主色作为占位色。
 */
export class SharpImageProcessor implements ImageProcessor {
  async process(image: UploadedImage): Promise<ProcessedImage> {
    if (!SUPPORTED_MIME_TYPES.has(image.mimeType)) {
      throw new UnsupportedImageError();
    }

    try {
      const { data, info } = await sharp(image.buffer, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS })
        .rotate()
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 4 })
        .toBuffer({ resolveWithObject: true });

      const { dominant } = await sharp(data).stats();

      return {
        buffer: data,
        mimeType: 'image/webp',
        width: info.width,
        height: info.height,
        placeholderColor: toHexColor(dominant),
        sizeBytes: info.size,
      };
    } catch (error) {
      if (error instanceof UnsupportedImageError) {
        throw error;
      }
      throw new ImageProcessingError();
    }
  }
}

function toHexColor(color: { r: number; g: number; b: number }): string {
  const channel = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`;
}

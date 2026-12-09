/** 应用层错误：领域规则之外的失败（图片无法处理、存储失败等）。 */
export class ApplicationError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = 'ApplicationError';
  }
}

export class UnsupportedImageError extends ApplicationError {
  constructor(message = '只支持 JPG、PNG、WebP、AVIF 格式的图片') {
    super('UNSUPPORTED_IMAGE', message, 'photos');
    this.name = 'UnsupportedImageError';
  }
}

export class ImageProcessingError extends ApplicationError {
  constructor(message = '这张图片无法被处理，请换一张试试') {
    super('IMAGE_PROCESSING_FAILED', message, 'photos');
    this.name = 'ImageProcessingError';
  }
}

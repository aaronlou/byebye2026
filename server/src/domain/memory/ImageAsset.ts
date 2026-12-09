import { DomainError } from '../../shared/domain/DomainError.js';

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

/**
 * 处理完成后的图片资源（值对象）。
 *
 * 只描述「一张可展示的图片」这个事实：地址、尺寸与占位色。
 * 字节本身由基础设施层落盘，领域层不持有 Buffer。
 */
export class ImageAsset {
  private constructor(
    readonly url: string,
    readonly width: number,
    readonly height: number,
    /** 图片主色，用于加载完成前的占位，避免页面闪烁。 */
    readonly placeholderColor: string,
    readonly sizeBytes: number,
  ) {}

  static of(props: {
    url: string;
    width: number;
    height: number;
    placeholderColor: string;
    sizeBytes: number;
  }): ImageAsset {
    if (!props.url.startsWith('/') && !/^https?:\/\//.test(props.url)) {
      throw new DomainError('INVALID_IMAGE_URL', '图片地址不合法', 'url');
    }
    if (!Number.isInteger(props.width) || !Number.isInteger(props.height) || props.width <= 0 || props.height <= 0) {
      throw new DomainError('INVALID_IMAGE_SIZE', '图片尺寸不合法', 'image');
    }
    if (!HEX_COLOR_PATTERN.test(props.placeholderColor)) {
      throw new DomainError('INVALID_PLACEHOLDER_COLOR', '图片占位色不合法', 'image');
    }
    if (!Number.isInteger(props.sizeBytes) || props.sizeBytes <= 0) {
      throw new DomainError('INVALID_IMAGE_BYTES', '图片大小不合法', 'image');
    }
    return new ImageAsset(
      props.url,
      props.width,
      props.height,
      props.placeholderColor.toLowerCase(),
      props.sizeBytes,
    );
  }
}

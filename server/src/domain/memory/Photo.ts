import { randomUUID } from 'node:crypto';

import { DomainError } from '../../shared/domain/DomainError.js';
import { ImageAsset } from './ImageAsset.js';
import { PhotoCaption } from './PhotoCaption.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 摄影作品（实体）。
 *
 * 它归属于某条留念，拥有自己的标识、位置与介绍。
 * 每张照片保存两级资源：列表用预览图，灯箱用高清图。
 */
export class Photo {
  private constructor(
    readonly id: string,
    readonly position: number,
    readonly asset: ImageAsset,
    readonly previewAsset: ImageAsset,
    readonly caption: PhotoCaption,
  ) {}

  /**
   * @param props.id 可显式传入标识（图片先落盘再组装时需要）；缺省时自动生成。
   * @param props.preview 预览图；旧数据没有预览图时回退到高清图，避免图片丢失。
   */
  static create(props: {
    id?: string;
    position: number;
    asset: ImageAsset;
    preview?: ImageAsset;
    caption: string;
  }): Photo {
    const id = props.id ?? randomUUID();
    if (!UUID_PATTERN.test(id)) {
      throw new DomainError('INVALID_PHOTO_ID', '照片标识格式不正确', 'photoId');
    }
    return new Photo(
      id,
      props.position,
      props.asset,
      props.preview ?? props.asset,
      PhotoCaption.of(props.caption, props.position),
    );
  }

  static restore(props: {
    id: string;
    position: number;
    asset: ImageAsset;
    preview?: ImageAsset;
    caption: string;
  }): Photo {
    return Photo.create(props);
  }
}

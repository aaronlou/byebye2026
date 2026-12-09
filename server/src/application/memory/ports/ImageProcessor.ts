/** 用户上传的原始图片。 */
export interface UploadedImage {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

/** 一个已编码、可直接落盘的图片版本。 */
export interface ImageVariant {
  buffer: Buffer;
  mimeType: string;
  width: number;
  height: number;
  placeholderColor: string;
  sizeBytes: number;
}

/** 一次处理得到的两个版本：灯箱高清图 + 列表预览图。 */
export interface ProcessedImage {
  large: ImageVariant;
  preview: ImageVariant;
}

/** 图片处理（端口）：把任意上传图片变成适合展示的版本。 */
export interface ImageProcessor {
  process(image: UploadedImage): Promise<ProcessedImage>;
}

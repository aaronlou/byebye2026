/** 用户上传的原始图片。 */
export interface UploadedImage {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

/** 规范化后的图片：已修正方向、限制尺寸并统一编码。 */
export interface ProcessedImage {
  buffer: Buffer;
  mimeType: string;
  width: number;
  height: number;
  placeholderColor: string;
  sizeBytes: number;
}

/** 图片处理（端口）：把任意上传图片变成适合展示的版本。 */
export interface ImageProcessor {
  process(image: UploadedImage): Promise<ProcessedImage>;
}

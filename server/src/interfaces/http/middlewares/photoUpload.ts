import multer from 'multer';

export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
export const MAX_PHOTOS_PER_REQUEST = 3;

/** 图片先放在内存里，由图片处理服务统一转码后再落盘。 */
export const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: MAX_PHOTOS_PER_REQUEST,
    fileSize: MAX_PHOTO_BYTES,
    fieldSize: 8 * 1024,
    fields: 8,
  },
});

/** 图片存储（端口）：保存字节并返回可访问的地址。 */
export interface ImageStorage {
  /**
   * @param key 文件名（不含目录），例如 `2f1c....webp`
   * @returns 可直接用于前端展示的地址
   */
  save(key: string, data: Buffer, mimeType: string): Promise<string>;
}

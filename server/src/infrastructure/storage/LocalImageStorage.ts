import fs from 'node:fs/promises';
import path from 'node:path';

import type { ImageStorage } from '../../application/memory/ports/ImageStorage.js';

/**
 * 本地磁盘图片存储。
 *
 * 部署时把目录挂载成卷即可持久化；将来若换成对象存储，
 * 只需实现同一个端口，应用层与领域层无需改动。
 */
export class LocalImageStorage implements ImageStorage {
  constructor(
    private readonly directory: string,
    private readonly publicBasePath = '/uploads',
  ) {}

  async save(key: string, data: Buffer): Promise<string> {
    const fileName = path.basename(key);
    await fs.mkdir(this.directory, { recursive: true });
    await fs.writeFile(path.join(this.directory, fileName), data);
    return `${this.publicBasePath}/${fileName}`;
  }
}

import fs from 'node:fs';
import path from 'node:path';

import { CreateBookUseCase } from './application/memory/useCases/CreateBookUseCase.js';
import { CreateNoteUseCase } from './application/memory/useCases/CreateNoteUseCase.js';
import { CreatePhotoMemoryUseCase } from './application/memory/useCases/CreatePhotoMemoryUseCase.js';
import { ListMemoriesUseCase } from './application/memory/useCases/ListMemoriesUseCase.js';
import { loadEnv } from './infrastructure/config/env.js';
import { SharpImageProcessor } from './infrastructure/imaging/SharpImageProcessor.js';
import { openDatabase } from './infrastructure/persistence/sqlite/openDatabase.js';
import { SqliteMemoryRepository } from './infrastructure/persistence/sqlite/SqliteMemoryRepository.js';
import { LocalImageStorage } from './infrastructure/storage/LocalImageStorage.js';
import { SystemClock } from './infrastructure/time/SystemClock.js';
import { MemoryController } from './interfaces/http/controllers/MemoryController.js';
import { createApp } from './interfaces/http/createApp.js';

/**
 * 组合根：唯一知道「具体用哪个实现」的地方。
 * 其余各层只依赖接口，因此替换存储、图片处理方式都不会波及领域模型。
 */
function bootstrap() {
  const env = loadEnv();

  const database = openDatabase(path.join(env.DATA_DIR, 'byebye2026.sqlite'));
  const repository = new SqliteMemoryRepository(database);
  const clock = new SystemClock();
  const imageProcessor = new SharpImageProcessor();
  const imageStorage = new LocalImageStorage(path.join(env.DATA_DIR, 'uploads'));

  const memoryController = new MemoryController(
    new CreateNoteUseCase(repository, clock),
    new CreateBookUseCase(repository, clock),
    new CreatePhotoMemoryUseCase(repository, imageProcessor, imageStorage, clock),
    new ListMemoriesUseCase(repository),
  );

  const app = createApp({
    memoryController,
    uploadsDirectory: path.join(env.DATA_DIR, 'uploads'),
    webDistDirectory: resolveWebDistDirectory(env.WEB_DIST_DIR),
    trustProxy: env.TRUST_PROXY,
    writeRateLimitPerHour: env.WRITE_RATE_LIMIT_PER_HOUR,
    enableRequestLog: env.NODE_ENV !== 'test',
  });

  const server = app.listen(env.PORT, () => {
    console.log(`留念 2026 · 服务已启动  http://localhost:${env.PORT}`);
    console.log(`数据目录：${env.DATA_DIR}`);
  });

  const shutdown = (signal: string) => {
    console.log(`收到 ${signal}，正在关闭服务…`);
    server.close(() => {
      database.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

/** 未显式指定时，尝试托管同级目录下的前端构建产物。 */
function resolveWebDistDirectory(configured: string | undefined): string | undefined {
  if (configured) {
    return configured;
  }
  const fallback = path.resolve(process.cwd(), '../web/dist');
  return fs.existsSync(path.join(fallback, 'index.html')) ? fallback : undefined;
}

bootstrap();

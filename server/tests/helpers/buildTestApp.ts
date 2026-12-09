import os from 'node:os';
import path from 'node:path';

import sharp from 'sharp';
import type { Express } from 'express';
import request from 'supertest';

import { CreateBookUseCase } from '../../src/application/memory/useCases/CreateBookUseCase.js';
import { CreateNoteUseCase } from '../../src/application/memory/useCases/CreateNoteUseCase.js';
import { CreatePhotoMemoryUseCase } from '../../src/application/memory/useCases/CreatePhotoMemoryUseCase.js';
import { ListMemoriesUseCase } from '../../src/application/memory/useCases/ListMemoriesUseCase.js';
import { SharpImageProcessor } from '../../src/infrastructure/imaging/SharpImageProcessor.js';
import { openDatabase } from '../../src/infrastructure/persistence/sqlite/openDatabase.js';
import { SqliteMemoryRepository } from '../../src/infrastructure/persistence/sqlite/SqliteMemoryRepository.js';
import { LocalImageStorage } from '../../src/infrastructure/storage/LocalImageStorage.js';
import type { Clock } from '../../src/shared/domain/Clock.js';
import { MemoryController } from '../../src/interfaces/http/controllers/MemoryController.js';
import { createApp } from '../../src/interfaces/http/createApp.js';

export interface TestApp {
  app: Express;
  uploadsDirectory: string;
}

/** 每次调用前进一秒的时钟，让测试里的「先后顺序」稳定可断言。 */
class SteppingClock implements Clock {
  private tick = 0;

  constructor(private readonly start = new Date('2026-12-09T10:00:00.000Z')) {}

  now(): Date {
    this.tick += 1;
    return new Date(this.start.getTime() + this.tick * 1000);
  }
}

/** 用内存数据库与临时上传目录搭一个完整的 HTTP 应用。 */
export function buildTestApp(): TestApp {
  const database = openDatabase(':memory:');
  const repository = new SqliteMemoryRepository(database);
  const clock = new SteppingClock();
  const uploadsDirectory = path.join(os.tmpdir(), `byebye2026-test-${Date.now()}`);
  const imageStorage = new LocalImageStorage(uploadsDirectory);

  const controller = new MemoryController(
    new CreateNoteUseCase(repository, clock),
    new CreateBookUseCase(repository, clock),
    new CreatePhotoMemoryUseCase(repository, new SharpImageProcessor(), imageStorage, clock),
    new ListMemoriesUseCase(repository),
  );

  const app = createApp({
    memoryController: controller,
    uploadsDirectory,
    trustProxy: false,
    writeRateLimitPerHour: 10_000,
    enableRequestLog: false,
  });

  return { app, uploadsDirectory };
}

/** 生成一张纯色渐变图片，用于测试上传。 */
export async function createTestImage(width = 1600, height = 1200, color = '#c98f6b'): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: color },
  })
    .png()
    .toBuffer();
}

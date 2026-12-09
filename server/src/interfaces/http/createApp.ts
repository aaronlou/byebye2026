import fs from 'node:fs';
import path from 'node:path';

import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

import type { MemoryController } from './controllers/MemoryController.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createHealthRoutes } from './routes/healthRoutes.js';
import { createMemoryRoutes } from './routes/memoryRoutes.js';

export interface AppDependencies {
  memoryController: MemoryController;
  uploadsDirectory: string;
  webDistDirectory?: string;
  trustProxy: boolean;
  writeRateLimitPerHour: number;
  enableRequestLog: boolean;
}

/**
 * 组装 HTTP 应用：中间件、路由、静态资源与错误处理。
 * 依赖全部由外部注入，因此测试里可以换掉任何一层。
 */
export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', dependencies.trustProxy ? 1 : false);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
          // 去掉 helmet 默认的 upgrade-insecure-requests：
          // 它会把 http 部署下的静态资源强制升级为 https，导致页面加载失败。
          upgradeInsecureRequests: null,
        },
      },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );

  if (dependencies.enableRequestLog) {
    app.use(requestLogger);
  }

  app.use('/api', express.json({ limit: '64kb' }));

  const writeLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: dependencies.writeRateLimitPerHour,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: '今天写得太多了，稍后再来吧' } },
  });

  app.use('/api/health', createHealthRoutes());
  app.use(
    '/api/memories',
    (req, res, next) => (req.method === 'POST' ? writeLimiter(req, res, next) : next()),
    createMemoryRoutes(dependencies.memoryController),
  );
  app.use('/api', notFoundHandler);

  // 图片文件名是随机 UUID，内容永不改变，可以放心长期缓存。
  app.use(
    '/uploads',
    express.static(dependencies.uploadsDirectory, { maxAge: '365d', immutable: true, fallthrough: false }),
  );

  const indexHtml = dependencies.webDistDirectory
    ? path.join(dependencies.webDistDirectory, 'index.html')
    : undefined;
  if (dependencies.webDistDirectory && indexHtml && fs.existsSync(indexHtml)) {
    app.use(express.static(dependencies.webDistDirectory, { index: false, maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}

function requestLogger(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
  });
  next();
}

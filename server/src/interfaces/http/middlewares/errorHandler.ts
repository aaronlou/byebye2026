import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';

import { ApplicationError } from '../../../shared/application/ApplicationError.js';
import { DomainError } from '../../../shared/domain/DomainError.js';
import { MAX_PHOTO_BYTES } from './photoUpload.js';

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    field?: string;
  };
}

/** 包装异步处理器，让抛出的错误能进入 Express 错误中间件。 */
export function asyncHandler(handler: (req: Request, res: Response) => Promise<void> | void): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: '没有找到这个地址' },
  } satisfies ErrorBody);
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const body = toErrorBody(error);
  if (body.status >= 500) {
    console.error('[error]', error);
  }
  res.status(body.status).json({ error: body.payload } satisfies ErrorBody);
}

function toErrorBody(error: unknown): { status: number; payload: ErrorBody['error'] } {
  if (error instanceof DomainError) {
    return {
      status: 400,
      payload: { code: error.code, message: error.message, ...(error.field ? { field: error.field } : {}) },
    };
  }

  if (error instanceof ApplicationError) {
    const status = error.code === 'UNSUPPORTED_IMAGE' ? 415 : 422;
    return {
      status,
      payload: { code: error.code, message: error.message, ...(error.field ? { field: error.field } : {}) },
    };
  }

  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return {
      status: 400,
      payload: {
        code: 'INVALID_REQUEST',
        message: issue?.message ?? '请求参数有误',
        ...(issue && issue.path.length > 0 ? { field: issue.path.join('.') } : {}),
      },
    };
  }

  if (error instanceof multer.MulterError) {
    return { status: multerErrorStatus(error), payload: multerErrorPayload(error) };
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return { status: 400, payload: { code: 'INVALID_JSON', message: '请求体不是合法的 JSON' } };
  }

  // express.static 在 fallthrough: false 时抛出的「文件不存在」错误
  if (typeof (error as { status?: unknown }).status === 'number' && (error as { status: number }).status === 404) {
    return { status: 404, payload: { code: 'NOT_FOUND', message: '没有找到这个地址' } };
  }

  return { status: 500, payload: { code: 'INTERNAL_ERROR', message: '服务器开小差了，请稍后再试' } };
}

function multerErrorStatus(error: multer.MulterError): number {
  return error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
}

function multerErrorPayload(error: multer.MulterError): ErrorBody['error'] {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return {
        code: 'PHOTO_TOO_LARGE',
        message: `单张照片不能超过 ${Math.round(MAX_PHOTO_BYTES / 1024 / 1024)} MB`,
        field: 'photos',
      };
    case 'LIMIT_FILE_COUNT':
    case 'LIMIT_UNEXPECTED_FILE':
      return { code: 'TOO_MANY_PHOTOS', message: '最多上传 3 张照片', field: 'photos' };
    default:
      return { code: 'INVALID_UPLOAD', message: '上传内容有误', field: 'photos' };
  }
}

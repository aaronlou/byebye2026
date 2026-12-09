import type { Request, Response } from 'express';

import type { CreateBookUseCase } from '../../../application/memory/useCases/CreateBookUseCase.js';
import type { CreateNoteUseCase } from '../../../application/memory/useCases/CreateNoteUseCase.js';
import type { CreatePhotoMemoryUseCase } from '../../../application/memory/useCases/CreatePhotoMemoryUseCase.js';
import type { ListMemoriesUseCase } from '../../../application/memory/useCases/ListMemoriesUseCase.js';
import type { UploadedImage } from '../../../application/memory/ports/ImageProcessor.js';
import { DomainError } from '../../../shared/domain/DomainError.js';
import {
  createBookSchema,
  createNoteSchema,
  listMemoriesQuerySchema,
  toOptionalString,
  toStringArray,
} from '../validation/schemas.js';

/**
 * HTTP 控制器：把请求翻译成用例的输入，再把用例结果翻译成响应。
 * 这里不包含任何业务规则。
 */
export class MemoryController {
  constructor(
    private readonly createNoteUseCase: CreateNoteUseCase,
    private readonly createBookUseCase: CreateBookUseCase,
    private readonly createPhotoMemoryUseCase: CreatePhotoMemoryUseCase,
    private readonly listMemoriesUseCase: ListMemoriesUseCase,
  ) {}

  list = (req: Request, res: Response): void => {
    const query = listMemoriesQuerySchema.parse(req.query);
    res.json(this.listMemoriesUseCase.execute(query));
  };

  createNote = (req: Request, res: Response): void => {
    const body = createNoteSchema.parse(req.body);
    const memory = this.createNoteUseCase.execute(body);
    res.status(201).json({ memory });
  };

  createBook = (req: Request, res: Response): void => {
    const body = createBookSchema.parse(req.body);
    const memory = this.createBookUseCase.execute({
      title: body.title,
      bookAuthor: body.bookAuthor,
      content: body.content,
      authorName: body.authorName,
    });
    res.status(201).json({ memory });
  };

  createPhotos = async (req: Request, res: Response): Promise<void> => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const captions = toStringArray(req.body?.captions);

    if (files.length !== captions.length) {
      throw new DomainError(
        'CAPTION_COUNT_MISMATCH',
        '每张照片都需要配一句介绍',
        'captions',
      );
    }

    const photos = files.map((file, index) => ({
      file: {
        originalName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      } satisfies UploadedImage,
      caption: captions[index] ?? '',
    }));

    const memory = await this.createPhotoMemoryUseCase.execute({
      authorName: toOptionalString(req.body?.authorName),
      photos,
    });
    res.status(201).json({ memory });
  };
}

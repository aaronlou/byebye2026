import { Router } from 'express';

import type { MemoryController } from '../controllers/MemoryController.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { photoUpload } from '../middlewares/photoUpload.js';

export function createMemoryRoutes(controller: MemoryController): Router {
  const router = Router();

  router.get('/', asyncHandler(controller.list));
  router.post('/note', asyncHandler(controller.createNote));
  router.post('/book', asyncHandler(controller.createBook));
  router.post('/photos', photoUpload.array('photos', 3), asyncHandler(controller.createPhotos));

  return router;
}

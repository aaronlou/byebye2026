import { Router } from 'express';

export function createHealthRoutes(): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });
  return router;
}

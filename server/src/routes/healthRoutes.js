import { Router } from 'express';
import { createHealthController } from '../controllers/healthController.js';

export function createHealthRouter({ getDatabaseStatus } = {}) {
  const router = Router();
  router.get('/health', createHealthController(getDatabaseStatus));
  return router;
}

export default createHealthRouter();

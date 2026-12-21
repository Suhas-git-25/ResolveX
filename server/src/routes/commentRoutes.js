import { Router } from 'express';
import { deleteCommentController } from '../controllers/interactionController.js';
import { requireAuth, requireSameOrigin } from '../middleware/auth.js';

const asyncRoute = handler => (request, response, next) => Promise.resolve(handler(request, response)).catch(next);

const router = Router();
router.delete('/:commentId', requireAuth, requireSameOrigin, asyncRoute(deleteCommentController));

export default router;

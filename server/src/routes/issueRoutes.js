import { Router } from 'express';
import { createIssueController, deleteIssueController, getIssueController, listIssuesController, listMyIssuesController, updateIssueController } from '../controllers/issueController.js';
import { requireAuth, requireSameOrigin } from '../middleware/auth.js';
import { createCommentController, getVotesController, listActivityController, listCommentsController, toggleVoteController } from '../controllers/interactionController.js';

const asyncRoute = handler => (request, response, next) => Promise.resolve(handler(request, response)).catch(next);

export function createIssueRouter() {
  const router = Router();
  router.get('/', asyncRoute(listIssuesController));
  router.get('/mine', requireAuth, asyncRoute(listMyIssuesController));
  router.get('/:id/votes', requireAuth, asyncRoute(getVotesController));
  router.post('/:id/vote', requireAuth, requireSameOrigin, asyncRoute(toggleVoteController));
  router.get('/:id/comments', asyncRoute(listCommentsController));
  router.post('/:id/comments', requireAuth, requireSameOrigin, asyncRoute(createCommentController));
  router.get('/:id/activity', requireAuth, asyncRoute(listActivityController));
  router.get('/:id', asyncRoute(getIssueController));
  router.post('/', requireAuth, requireSameOrigin, asyncRoute(createIssueController));
  router.patch('/:id', requireAuth, requireSameOrigin, asyncRoute(updateIssueController));
  router.delete('/:id', requireAuth, requireSameOrigin, asyncRoute(deleteIssueController));
  return router;
}

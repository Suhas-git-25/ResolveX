import { Router } from 'express';
import {
  assignIssueController,
  getAdminIssueController,
  getDashboardController,
  listAdminIssuesController,
  listUsersController,
  updateDepartmentController,
  updatePriorityController,
  updateStatusController,
} from '../controllers/adminController.js';
import { requireAuth, requireRole, requireSameOrigin } from '../middleware/auth.js';

const asyncRoute = handler => (request, response, next) => Promise.resolve(handler(request, response)).catch(next);

export function createAdminRouter() {
  const router = Router();
  router.use(requireAuth, requireRole('admin'));
  router.get('/dashboard', asyncRoute(getDashboardController));
  router.get('/issues', asyncRoute(listAdminIssuesController));
  router.get('/issues/:id', asyncRoute(getAdminIssueController));
  router.patch('/issues/:id/status', requireSameOrigin, asyncRoute(updateStatusController));
  router.patch('/issues/:id/priority', requireSameOrigin, asyncRoute(updatePriorityController));
  router.patch('/issues/:id/assign', requireSameOrigin, asyncRoute(assignIssueController));
  router.patch('/issues/:id/department', requireSameOrigin, asyncRoute(updateDepartmentController));
  router.get('/users', asyncRoute(listUsersController));
  return router;
}

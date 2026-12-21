import { Router } from 'express';
import { loginController, logoutController, meController, registerController } from '../controllers/authController.js';
import { requireAuth, requireSameOrigin } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiters.js';

const asyncRoute = handler => (request, response, next) => Promise.resolve(handler(request, response)).catch(next);

export function createAuthRouter() {
  const router = Router();
  router.use(requireSameOrigin);
  router.post('/register', authRateLimiter, asyncRoute(registerController));
  router.post('/login', authRateLimiter, asyncRoute(loginController));
  router.get('/me', requireAuth, meController);
  router.post('/logout', requireAuth, logoutController);
  return router;
}

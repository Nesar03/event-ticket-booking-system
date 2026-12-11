import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorizeAdmin } from '../middlewares/admin.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), register);
router.post('/login', validateRequest(loginSchema), login);
router.get('/me', authenticate, getCurrentUser);
router.get('/admin-check', authenticate, authorizeAdmin, (_req, res) =>
  sendSuccess(res, { message: 'Admin access verified', data: { isAdmin: true } })
);

export default router;

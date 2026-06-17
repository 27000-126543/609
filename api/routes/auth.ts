import { Router } from 'express';
import { login, logout, getCurrentUser } from '../src/controllers/authController.js';
import { requireAuth } from '../src/middleware/auth.js';

const router = Router();

router.post('/login', login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;

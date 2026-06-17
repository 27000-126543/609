import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../src/controllers/userController.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireRole('admin'), getUsers);
router.post('/', requireAuth, requireRole('admin'), createUser);
router.put('/:id', requireAuth, requireRole('admin'), updateUser);
router.delete('/:id', requireAuth, requireRole('admin'), deleteUser);

export default router;

import { Router } from 'express';
import {
  getGrades,
  createGrade,
  updateGrade,
} from '../controllers/gradeController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getGrades);
router.post('/', requireAuth, requireRole('instructor', 'admin'), createGrade);
router.put('/:id', requireAuth, requireRole('instructor', 'admin'), updateGrade);

export default router;

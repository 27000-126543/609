import { Router } from 'express';
import { getGrades, createGrade, updateGrade } from '../src/controllers/gradeController.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getGrades);
router.post('/', requireAuth, requireRole('instructor', 'admin'), createGrade);
router.put('/:id', requireAuth, requireRole('instructor', 'admin'), updateGrade);

export default router;

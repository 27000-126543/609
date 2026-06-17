import { Router } from 'express';
import {
  getAssignments,
  createAssignment,
  submitAssignment,
  gradeAssignment,
} from '../controllers/assignmentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getAssignments);
router.post('/', requireAuth, requireRole('instructor'), createAssignment);
router.post('/:id/submit', requireAuth, requireRole('student'), submitAssignment);
router.post('/submissions/:submissionId/grade', requireAuth, requireRole('instructor'), gradeAssignment);

export default router;

import { Router } from 'express';
import {
  getEnrollments,
  enroll,
  updateEnrollmentStatus,
  cancelEnrollment,
} from '../controllers/enrollmentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getEnrollments);
router.post('/', requireAuth, requireRole('student'), enroll);
router.put('/:id', requireAuth, requireRole('admin'), updateEnrollmentStatus);
router.delete('/:id', requireAuth, requireRole('student'), cancelEnrollment);

export default router;

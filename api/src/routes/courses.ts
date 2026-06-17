import { Router } from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  publishCourse,
  deleteCourse,
} from '../controllers/courseController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getCourses);
router.get('/:id', requireAuth, getCourseById);
router.post('/', requireAuth, requireRole('admin'), createCourse);
router.put('/:id', requireAuth, requireRole('admin'), updateCourse);
router.post('/:id/publish', requireAuth, requireRole('admin'), publishCourse);
router.delete('/:id', requireAuth, requireRole('admin'), deleteCourse);

export default router;

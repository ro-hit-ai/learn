import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import {
  getLesson, progressSchema, submitAssignment, submitSchema, updateProgress,
} from '../controllers/lessonController.js';

const router = Router();
router.get('/:slug', getLesson);
router.patch('/:slug/progress', validateBody(progressSchema), updateProgress);
router.post('/:slug/submit', validateBody(submitSchema), submitAssignment);
export default router;

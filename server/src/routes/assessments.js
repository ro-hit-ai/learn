import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import {
  attemptSchema, getAssessment, getAttempt, listAttempts, submitAttempt,
} from '../controllers/assessmentController.js';

const router = Router();
router.get('/:id', getAssessment);
router.post('/:id/attempt', validateBody(attemptSchema), submitAttempt);
router.get('/:id/attempts', listAttempts);
router.get('/:id/attempts/:attemptId', getAttempt);
export default router;

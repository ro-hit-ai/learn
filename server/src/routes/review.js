import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { answerReview, listDue, reviewAnswerSchema } from '../controllers/reviewController.js';

const router = Router();
router.get('/', listDue);
router.post('/:id/answer', validateBody(reviewAnswerSchema), answerReview);
export default router;

import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { dayChecksSchema, getPlan, updateDayChecks } from '../controllers/planController.js';

const router = Router();
router.get('/', getPlan);
router.patch('/:day', validateBody(dayChecksSchema), updateDayChecks);
export default router;

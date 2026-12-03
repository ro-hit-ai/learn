import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { getProject, projectSchema, saveProject } from '../controllers/projectController.js';

const router = Router();
router.get('/:moduleSlug', getProject);
router.put('/:moduleSlug', validateBody(projectSchema), saveProject);
export default router;

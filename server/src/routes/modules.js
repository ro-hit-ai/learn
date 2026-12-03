import { Router } from 'express';
import { getModule, listModules } from '../controllers/moduleController.js';

const router = Router();
router.get('/', listModules);
router.get('/:slug', getModule);
export default router;

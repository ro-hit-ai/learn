import { Router } from 'express';
import { listNotes } from '../controllers/noteController.js';

const router = Router();
router.get('/', listNotes);
export default router;

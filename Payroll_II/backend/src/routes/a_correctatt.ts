import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { ACorrectattController as controller } from '../controllers/a_correctatt.controller';

const router = Router();

// Load attendance dates, employees, and paired punches
router.get('/options', requireScreen('a_correctatt'), wrap(controller.options));
router.get('/display', requireScreen('a_correctatt'), wrap(controller.display));

// Save corrected In/Out punches
router.post('/save', requireScreen('a_correctatt', 'amend'), wrap(controller.save));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PPtrenter1Controller as controller } from '../controllers/p_ptrenter1.controller';

const router = Router();

// Load filter options and dynamic employee list
router.get('/options', requireScreen('p_ptrenter1'), wrap(controller.options));
router.get('/employees', requireScreen('p_ptrenter1'), wrap(controller.employees));

// Transfer permanent transactions to monthly payroll
router.post('/transfer', requireScreen('p_ptrenter1'), wrap(controller.transfer));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

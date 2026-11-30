import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PTrfenterController as controller } from '../controllers/p_trfenter.controller';

const router = Router();

// Load filter options and dynamic employee list
router.get('/options', requireScreen('p_trfenter'), wrap(controller.options));
router.get('/employees', requireScreen('p_trfenter'), wrap(controller.employees));

// Transfer fixed/added/deducted amount to monthly payroll
router.post('/transfer', requireScreen('p_trfenter'), wrap(controller.transfer));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

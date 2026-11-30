import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PLonenterController as controller } from '../controllers/p_lonenter.controller';

const router = Router();

// Load filter options and dynamic employee list
router.get('/options', requireScreen('p_lonenter'), wrap(controller.options));
router.get('/employees', requireScreen('p_lonenter'), wrap(controller.employees));

// Transfer loans to monthly transactions
router.post('/transfer', requireScreen('p_lonenter'), wrap(controller.transfer));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

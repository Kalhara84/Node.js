import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PPtrenterController as controller } from '../controllers/p_ptrenter.controller';

const router = Router();

// Filter dropdown options, dynamic employee list, and permanent transaction grid
router.get('/options', requireScreen('p_ptrenter'), wrap(controller.options));
router.get('/employees', requireScreen('p_ptrenter'), wrap(controller.employees));
router.get('/display', requireScreen('p_ptrenter'), wrap(controller.display));

// Save permanent transactions
router.post('/save', requireScreen('p_ptrenter'), wrap(controller.save));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PLonmController as controller } from '../controllers/p_lonm.controller';

const router = Router();

// Filter dropdown options and dynamic employee list
router.get('/options', requireScreen('p_lonm'), wrap(controller.options));
router.get('/employees', requireScreen('p_lonm'), wrap(controller.employees));

// List, create, update, and delete loan master records
router.get('/', requireScreen('p_lonm'), wrap(controller.list));
router.post('/', requireScreen('p_lonm', 'add'), wrap(controller.create));
router.put('/:id', requireScreen('p_lonm', 'amend'), wrap(controller.update));
router.delete('/:id', requireScreen('p_lonm', 'delete'), wrap(controller.remove));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

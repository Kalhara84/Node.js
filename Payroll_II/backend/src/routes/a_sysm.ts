import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { ASysmController as controller } from '../controllers/a_sysm.controller';

const router = Router();

// List all parameter master records
router.get('/', requireScreen('a_sysm'), wrap(controller.list));

// Create, update, and delete parameter master records
router.post('/', requireScreen('a_sysm', 'add'), wrap(controller.create));
router.put('/:id', requireScreen('a_sysm', 'amend'), wrap(controller.update));
router.delete('/:id', requireScreen('a_sysm', 'delete'), wrap(controller.remove));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

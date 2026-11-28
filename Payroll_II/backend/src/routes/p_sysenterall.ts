import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PSysenterallController as controller } from '../controllers/p_sysenterall.controller';

const router = Router();

// Load distinct record types and display rows for a type
router.get('/options', requireScreen('p_sysenterall'), wrap(controller.options));
router.get('/display', requireScreen('p_sysenterall'), wrap(controller.display));

// Bulk save (insert, update, delete) rows
router.post('/save', requireScreen('p_sysenterall'), wrap(controller.save));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

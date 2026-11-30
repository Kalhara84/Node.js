import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { UpdtrnExcelController as controller } from '../controllers/updtrn_excel.controller';

const router = Router();

// Load transaction types, validate Excel rows, and save selected rows
router.get('/options', requireScreen('updtrn_excel'), wrap(controller.options));
router.post('/check', requireScreen('updtrn_excel'), wrap(controller.check));
router.post('/save', requireScreen('updtrn_excel'), wrap(controller.save));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

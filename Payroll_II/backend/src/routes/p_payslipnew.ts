import { Router } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { PPayslipnewController as controller } from '../controllers/p_payslipnew.controller';

const router = Router();

// Load filter options, dynamic employee list, and pay slip print data
router.get('/options', requireScreen('p_payslipnew'), wrap(controller.options));
router.get('/employees', requireScreen('p_payslipnew'), wrap(controller.employees));
router.get('/print', requireScreen('p_payslipnew'), wrap(controller.printData));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

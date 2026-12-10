import { PSysmController } from './p_sysm.controller';
import { PDisppayslpAllLangEmpAllController } from './p_disppayslpAllLangEmpAll.controller';
import { NewPayslipController } from './new_payslip.controller';
import { PDisppayslpController } from './p_disppayslp.controller';
import { PPayrolshtController } from './p_payrolsht.controller';
import { PPtrenterallController } from './p_ptrenterall.controller';
import { HstnewPayslipController } from './hstnew_payslip.controller';
import { Router, json } from 'express';
import { UsrEnterController } from './usrenter.controller';
import { ProgramController } from './program.controller';
import { AttendanceController } from './attendance.controller';
import { HolidayController } from './holiday.controller';
import { DepmController } from './depm.controller';
import { NoptrnController } from './noptrn.controller';
import { PNoptrnController } from './p_noptrn.controller';
import { DisppaysController } from './disppays.controller';
import { SysenterController } from './p_sysenter.controller';
import { PSysenterallController } from './p_sysenterall.controller';
import { ASysmController } from './a_sysm.controller';
import { PLonmController } from './p_lonm.controller';
import { PLonmAllController } from './p_lonm_all.controller';
import { PPtrenterController } from './p_ptrenter.controller';
import { PTrnenterController } from './p_trnenter.controller';
import { PPclcmnController } from './p_pclcmn.controller';
import { ATransfernopController } from './a_transfernop.controller';
import { PMenenterController } from './p_menenter.controller';
import { AAttInqController } from './a_att_inq.controller';
import { ADlymController } from './a_dlym.controller';
import { ANiginqController } from './a_niginq.controller';
import { PIncworkdayController } from './p_incworkday.controller';
import { ACorrectattController } from './a_correctatt.controller';
import { ATransfnigattController } from './a_transfnigatt.controller';
import { ATransferotpayController } from './a_transferotpay.controller';
import { PPayslipnewController } from './p_payslipnew.controller';
import { PLonenterController } from './p_lonenter.controller';
import { PPtrenter1Controller } from './p_ptrenter1.controller';
import { PTrfenterController } from './p_trfenter.controller';
import { AUploadattsController } from './a_uploadatts.controller';
import { UpdtrnExcelController } from './updtrn_excel.controller';
import { requireActiveAccount, requireEmployee, requireScreen } from './permissions';
import { requireAuth, wrap } from './middleware';
import { AuthController } from './auth.controller';
import { DashboardController } from './dashboard.controller';
import { EmployeeController, LookupController } from './employee.controller';

const router = Router();

// Public login
router.post('/auth/login', wrap(AuthController.login));

// Require an authenticated, active account for all routes below
router.use(requireAuth);
router.use(requireActiveAccount);

// Account password and profile
router.post('/auth/password', wrap(AuthController.changePassword));
router.get('/auth/me', AuthController.me);

// User rights selection and updates
router.get('/program/usrenter/users', requireScreen('rights'), wrap(UsrEnterController.users));
router.get('/program/usrenter', requireScreen('rights'), wrap(UsrEnterController.check));
router.post('/program/usrenter', requireScreen('rights'), (req, res, next) => {
    requireScreen('rights', req.body?.delete === true ? 'delete' : 'amend')(req, res, next);
}, wrap(UsrEnterController.apply));

// Programs, user accounts, and permissions
router.get('/program/lookups', requireScreen(['programs', 'users', 'rights']), wrap(ProgramController.lookups));
router.post('/program/lookups', requireScreen('programs', 'add'), wrap(ProgramController.addLookup));
router.get('/program/programs', requireScreen('programs'), wrap(ProgramController.programs));
router.post('/program/programs', requireScreen('programs', 'add'), wrap(ProgramController.createProgram));
router.put('/program/programs/:id', requireScreen('programs', 'amend'), wrap(ProgramController.updateProgram));
router.delete('/program/programs/:id', requireScreen('programs', 'delete'), wrap(ProgramController.deleteProgram));
router.get('/program/users', requireScreen('users'), wrap(ProgramController.users));
router.post('/program/users', requireScreen('users', 'add'), wrap(ProgramController.createUser));
router.put('/program/users/:id', requireScreen('users', 'amend'), wrap(ProgramController.updateUser));
router.get('/program/rights/:id', requireScreen('rights'), wrap(ProgramController.rights));
router.put('/program/rights/:id', (req, res, next) => {
    requireScreen('rights', req.body?.clear === true ? 'delete' : 'amend')(req, res, next);
}, wrap(ProgramController.saveRights));

// Employee attendance
router.get('/attendance/employees', requireScreen('a_inqempatt'), wrap(AttendanceController.employees));
router.get('/attendance', requireScreen('a_inqempatt'), wrap(AttendanceController.list));
router.post('/attendance', requireScreen('a_inqempatt', 'add'), wrap(AttendanceController.create));
router.put('/attendance/:id', requireScreen('a_inqempatt', 'amend'), wrap(AttendanceController.update));
router.delete('/attendance/:id', requireScreen('a_inqempatt', 'delete'), wrap(AttendanceController.remove));

// Holiday calendar
router.get('/holidays/types', requireScreen('a_holm'), wrap(HolidayController.types));
router.get('/holidays/range', requireScreen('a_holm'), wrap(HolidayController.range));
router.get('/holidays', requireScreen('a_holm'), wrap(HolidayController.list));
router.post('/holidays/bulk', requireScreen('a_holm', 'add'), wrap(HolidayController.bulkSave));
router.post('/holidays', requireScreen('a_holm', 'add'), wrap(HolidayController.create));
router.put('/holidays/:id', requireScreen('a_holm', 'amend'), wrap(HolidayController.update));
router.delete('/holidays/:id', requireScreen('a_holm', 'delete'), wrap(HolidayController.remove));

// Department master
router.get('/depm', requireScreen('depm'), wrap(DepmController.list));
router.post('/depm', requireScreen('depm', 'add'), wrap(DepmController.create));
router.put('/depm/:id', requireScreen('depm', 'amend'), wrap(DepmController.update));
router.delete('/depm/:id', requireScreen('depm', 'delete'), wrap(DepmController.remove));

// Direct payroll transactions
router.get('/noptrn/options', requireScreen('noptrn'), wrap(NoptrnController.options));
router.get('/p_noptrn/options', requireScreen('p_noptrn'), wrap(PNoptrnController.options));
router.get('/p_noptrn/display', requireScreen('p_noptrn'), wrap(PNoptrnController.display));
router.post('/p_noptrn/save', requireScreen('p_noptrn'), wrap(PNoptrnController.save));
router.get('/noptrn/display', requireScreen('noptrn'), wrap(NoptrnController.display));
router.post('/noptrn/save', requireScreen('noptrn'), wrap(NoptrnController.save));

// Multilingual pay slips, with separate screen permissions
router.get('/p_disppayslpAllLangEmpAll/options', requireScreen('p_disppayslp_alllangempall'), wrap(PDisppayslpAllLangEmpAllController.options));
router.get('/p_disppayslpAllLangEmpAll/employees', requireScreen('p_disppayslp_alllangempall'), wrap(PDisppayslpAllLangEmpAllController.employees));
router.get('/p_disppayslpAllLangEmpAll/display', requireScreen('p_disppayslp_alllangempall'), wrap(PDisppayslpAllLangEmpAllController.display));

// Individual employee pay slip
router.get('/p_disppayslp/options', requireScreen('p_disppayslp'), wrap(PDisppayslpController.options));
router.get('/p_disppayslp/employees', requireScreen('p_disppayslp'), wrap(PDisppayslpController.employees));
router.get('/p_disppayslp/display', requireScreen('p_disppayslp'), wrap(PDisppayslpController.display));
router.get('/p_disppayslp/print', requireScreen('p_disppayslp'), wrap(PDisppayslpController.display));

// Pay slip display
router.get('/disppays/options', requireScreen('disppays'), wrap(DisppaysController.options));
router.get('/disppays/employees', requireScreen('disppays'), wrap(DisppaysController.employees));
router.get('/disppays/display', requireScreen('disppays'), wrap(DisppaysController.display));

// Parameter Master Maintenance: ADD / AMEND / ALL / DELETE
router.get('/p_sysm/all/options', requireScreen('p_sysm'), wrap(PSysmController.allOptions));
router.get('/p_sysm/all/display', requireScreen('p_sysm'), wrap(PSysmController.allDisplay));
router.post('/p_sysm/all/save', requireScreen('p_sysm'), wrap(PSysmController.saveAll));
router.get('/p_sysm', requireScreen('p_sysm'), wrap(PSysmController.list));
router.post('/p_sysm', requireScreen('p_sysm', 'add'), wrap(PSysmController.create));
router.put('/p_sysm/:id', requireScreen('p_sysm', 'amend'), wrap(PSysmController.update));
router.delete('/p_sysm/:id', requireScreen('p_sysm', 'delete'), wrap(PSysmController.remove));

// System master
router.get('/sysenter', requireScreen('sysenter'), wrap(SysenterController.list));
router.post('/sysenter', requireScreen('sysenter', 'add'), wrap(SysenterController.create));
router.put('/sysenter/:id', requireScreen('sysenter', 'amend'), wrap(SysenterController.update));
router.delete('/sysenter/:id', requireScreen('sysenter', 'delete'), wrap(SysenterController.remove));

// Bulk system master updates
router.get('/p_sysenterall/options', requireScreen('p_sysenterall'), wrap(PSysenterallController.options));
router.get('/p_sysenterall/display', requireScreen('p_sysenterall'), wrap(PSysenterallController.display));
router.post('/p_sysenterall/save', requireScreen('p_sysenterall'), wrap(PSysenterallController.save));

// Attendance parameters
router.get('/a_sysm', requireScreen('a_sysm'), wrap(ASysmController.list));
router.post('/a_sysm', requireScreen('a_sysm', 'add'), wrap(ASysmController.create));
router.put('/a_sysm/:id', requireScreen('a_sysm', 'amend'), wrap(ASysmController.update));
router.delete('/a_sysm/:id', requireScreen('a_sysm', 'delete'), wrap(ASysmController.remove));

// Loan master
router.get('/p_lonm_all', requireScreen('p_lonm_all'), wrap(PLonmAllController.list));
router.put('/p_lonm_all', requireScreen('p_lonm_all', 'amend'), wrap(PLonmAllController.save));
router.use('/p_lonm_all', PLonmAllController.handleError);
router.get('/p_lonm/options', requireScreen('p_lonm'), wrap(PLonmController.options));
router.get('/p_lonm/employees', requireScreen('p_lonm'), wrap(PLonmController.employees));
router.get('/p_lonm', requireScreen('p_lonm'), wrap(PLonmController.list));
router.post('/p_lonm', requireScreen('p_lonm', 'add'), wrap(PLonmController.create));
router.put('/p_lonm/:id', requireScreen('p_lonm', 'amend'), wrap(PLonmController.update));
router.delete('/p_lonm/:id', requireScreen('p_lonm', 'delete'), wrap(PLonmController.remove));

// Permanent transaction matrix for all active employees
router.get('/p_ptrenterall/options', requireScreen('p_ptrenterall'), wrap(PPtrenterallController.options));
router.get('/p_ptrenterall/display', requireScreen('p_ptrenterall'), wrap(PPtrenterallController.display));
router.post('/p_ptrenterall/save', requireScreen('p_ptrenterall'), wrap(PPtrenterallController.save));

// Permanent payroll transactions
router.get('/p_ptrenter/options', requireScreen('p_ptrenter'), wrap(PPtrenterController.options));
router.get('/p_ptrenter/employees', requireScreen('p_ptrenter'), wrap(PPtrenterController.employees));
router.get('/p_ptrenter/display', requireScreen('p_ptrenter'), wrap(PPtrenterController.display));
router.post('/p_ptrenter/save', requireScreen('p_ptrenter'), wrap(PPtrenterController.save));

// Monthly payroll transactions
router.get('/p_trnenter/options', requireScreen('p_trnenter'), wrap(PTrnenterController.options));
router.get('/p_trnenter/employees', requireScreen('p_trnenter'), wrap(PTrnenterController.employees));
router.get('/p_trnenter/display', requireScreen('p_trnenter'), wrap(PTrnenterController.display));
router.post('/p_trnenter/save', requireScreen('p_trnenter'), wrap(PTrnenterController.save));

// Pay calculation
router.get('/p_pclcmn/options', requireScreen('p_pclcmn'), wrap(PPclcmnController.options));
router.get('/p_pclcmn/employees', requireScreen('p_pclcmn'), wrap(PPclcmnController.employees));
router.post('/p_pclcmn/calculate', requireScreen('p_pclcmn'), wrap(PPclcmnController.calculate));

// Transfer nopay days to payroll
router.get('/a_transfernop/options', requireScreen('a_transfernop'), wrap(ATransfernopController.options));
router.get('/a_transfernop/check', requireScreen('a_transfernop'), wrap(ATransfernopController.check));
router.post('/a_transfernop/save', requireScreen('a_transfernop'), wrap(ATransfernopController.save));

// Month End Programme
router.get('/p_menenter/options', requireScreen('p_menenter'), wrap(PMenenterController.options));
router.post('/p_menenter/run', requireScreen('p_menenter'), wrap(PMenenterController.run));

// Attendance Inquiry
router.get('/a_att_inq/options', requireScreen('a_att_inq'), wrap(AAttInqController.options));
router.get('/a_att_inq/check', requireScreen('a_att_inq'), wrap(AAttInqController.check));

// Daily Shift (Working Hours Master)
router.get('/a_dlym/options', requireScreen('a_dlym'), wrap(ADlymController.options));
router.post('/a_dlym', requireScreen('a_dlym', 'add'), wrap(ADlymController.create));
router.put('/a_dlym/:id', requireScreen('a_dlym', 'amend'), wrap(ADlymController.update));
router.delete('/a_dlym/:id', requireScreen('a_dlym', 'delete'), wrap(ADlymController.remove));

// Inquire Night Data
router.get('/a_niginq/options', requireScreen('a_niginq'), wrap(ANiginqController.options));
router.get('/a_niginq/check', requireScreen('a_niginq'), wrap(ANiginqController.check));

// Department Wise Attendance Incentive Workingdays
router.get('/p_incworkday/options', requireScreen('p_incworkday'), wrap(PIncworkdayController.options));
router.get('/p_incworkday/display', requireScreen('p_incworkday'), wrap(PIncworkdayController.display));
router.post('/p_incworkday/save', requireScreen('p_incworkday'), wrap(PIncworkdayController.save));

// Attendance corrections
router.get('/a_transfnigatt/options', requireScreen('a_transfnigatt'), wrap(ATransfnigattController.options));
router.get('/a_transfnigatt/check', requireScreen('a_transfnigatt'), wrap(ATransfnigattController.check));
router.post('/a_transfnigatt/save', requireScreen('a_transfnigatt'), wrap(ATransfnigattController.save));
router.get('/a_transferotpay/options', requireScreen('a_transferotpay'), wrap(ATransferotpayController.options));
router.get('/a_transferotpay/check', requireScreen('a_transferotpay'), wrap(ATransferotpayController.check));
router.post('/a_transferotpay/save', requireScreen('a_transferotpay'), wrap(ATransferotpayController.save));
router.get('/a_correctatt/options', requireScreen('a_correctatt'), wrap(ACorrectattController.options));
router.get('/a_correctatt/display', requireScreen('a_correctatt'), wrap(ACorrectattController.display));
router.post('/a_correctatt/save', requireScreen('a_correctatt', 'amend'), wrap(ACorrectattController.save));

// Current-month payroll sheet
router.get('/p_payrolsht/options', requireScreen('p_payrolsht'), wrap(PPayrolshtController.options));
router.get('/p_payrolsht/employees', requireScreen('p_payrolsht'), wrap(PPayrolshtController.employees));
router.get('/p_payrolsht/display', requireScreen('p_payrolsht'), wrap(PPayrolshtController.display));
router.get('/p_payrolsht/print', requireScreen('p_payrolsht'), wrap(PPayrolshtController.display));

// Current payroll slips with Basic / B.R.A breakdown
router.get('/new_payslip/options', requireScreen('new_payslip'), wrap(NewPayslipController.options));
router.get('/new_payslip/employees', requireScreen('new_payslip'), wrap(NewPayslipController.employees));
router.get('/new_payslip/print', requireScreen('new_payslip'), wrap(NewPayslipController.printData));

// Pay slip printing
router.get('/p_payslipnew/options', requireScreen('p_payslipnew'), wrap(PPayslipnewController.options));
router.get('/p_payslipnew/employees', requireScreen('p_payslipnew'), wrap(PPayslipnewController.employees));
router.get('/p_payslipnew/print', requireScreen('p_payslipnew'), wrap(PPayslipnewController.printData));

// Historical pay slips
router.get('/hstnew_payslip/options', requireScreen('hstnew_payslip'), wrap(HstnewPayslipController.options));
router.get('/hstnew_payslip/employees', requireScreen('hstnew_payslip'), wrap(HstnewPayslipController.employees));
router.get('/hstnew_payslip/print', requireScreen('hstnew_payslip'), wrap(HstnewPayslipController.printData));

// Loan transfers
router.get('/p_lonenter/options', requireScreen('p_lonenter'), wrap(PLonenterController.options));
router.get('/p_lonenter/employees', requireScreen('p_lonenter'), wrap(PLonenterController.employees));
router.post('/p_lonenter/transfer', requireScreen('p_lonenter'), wrap(PLonenterController.transfer));

// Permanent transaction transfers
router.get('/p_ptrenter1/options', requireScreen('p_ptrenter1'), wrap(PPtrenter1Controller.options));
router.get('/p_ptrenter1/employees', requireScreen('p_ptrenter1'), wrap(PPtrenter1Controller.employees));
router.post('/p_ptrenter1/transfer', requireScreen('p_ptrenter1'), wrap(PPtrenter1Controller.transfer));

// Monthly payroll transfers
router.get('/p_trfenter/options', requireScreen('p_trfenter'), wrap(PTrfenterController.options));
router.get('/p_trfenter/employees', requireScreen('p_trfenter'), wrap(PTrfenterController.employees));
router.post('/p_trfenter/transfer', requireScreen('p_trfenter'), wrap(PTrfenterController.transfer));

// Attendance file validation and upload
router.use('/a_uploadatts', json({ limit: '10mb' }));
router.post('/a_uploadatts/validate', requireScreen('a_uploadatts'), wrap(AUploadattsController.validate));
router.post('/a_uploadatts/upload', requireScreen('a_uploadatts'), wrap(AUploadattsController.upload));

// Excel transaction validation and import
router.get('/updtrn_excel/options', requireScreen('updtrn_excel'), wrap(UpdtrnExcelController.options));
router.post('/updtrn_excel/check', requireScreen('updtrn_excel'), wrap(UpdtrnExcelController.check));
router.post('/updtrn_excel/save', requireScreen('updtrn_excel'), wrap(UpdtrnExcelController.save));

// Dashboard and shared lookups
router.get('/dashboard', requireScreen('dashboard'), wrap(DashboardController.summary));
router.get('/lookups', wrap(LookupController.all));

// Employee records
router.get('/employees', requireEmployee('view'), wrap(EmployeeController.list));

router.get('/employees/all', requireEmployee('view'), wrap(EmployeeController.all));

router.post('/employees', requireEmployee('add'), wrap(EmployeeController.create));

router.get('/employees/next-number', requireEmployee('add'), wrap(EmployeeController.nextNumber));

router.get('/employees/:id', requireEmployee('view'), wrap(EmployeeController.get));

router.put('/employees/:id', requireEmployee('amend'), wrap(EmployeeController.update));

router.delete('/employees/:id', requireEmployee('delete'), wrap(EmployeeController.remove));

// Handle errors with the matching screen controller.
router.use('/program', ProgramController.handleError);
router.use('/attendance', AttendanceController.handleError);
router.use('/holidays', HolidayController.handleError);
router.use('/depm', DepmController.handleError);
router.use('/noptrn', NoptrnController.handleError);
router.use('/p_noptrn', PNoptrnController.handleError);
router.use('/disppays', DisppaysController.handleError);
router.use('/sysenter', SysenterController.handleError);
router.use('/p_sysenterall', PSysenterallController.handleError);
router.use('/a_sysm', ASysmController.handleError);
router.use('/p_lonm', PLonmController.handleError);
router.use('/p_ptrenter', PPtrenterController.handleError);
router.use('/p_trnenter', PTrnenterController.handleError);
router.use('/p_pclcmn', PPclcmnController.handleError);
router.use('/a_transfernop', ATransfernopController.handleError);
router.use('/p_menenter', PMenenterController.handleError);
router.use('/a_att_inq', AAttInqController.handleError);
router.use('/a_dlym', ADlymController.handleError);
router.use('/a_niginq', ANiginqController.handleError);
router.use('/p_incworkday', PIncworkdayController.handleError);
router.use('/a_correctatt', ACorrectattController.handleError);
router.use('/a_transfnigatt', ATransfnigattController.handleError);
router.use('/a_transferotpay', ATransferotpayController.handleError);
router.use('/p_payslipnew', PPayslipnewController.handleError);
router.use('/p_lonenter', PLonenterController.handleError);
router.use('/p_ptrenter1', PPtrenter1Controller.handleError);
router.use('/p_trfenter', PTrfenterController.handleError);
router.use('/a_uploadatts', AUploadattsController.handleError);
router.use('/updtrn_excel', UpdtrnExcelController.handleError);

router.use('/hstnew_payslip', HstnewPayslipController.handleError);

router.use('/p_ptrenterall', PPtrenterallController.handleError);

router.use('/p_payrolsht', PPayrolshtController.handleError);

router.use('/p_disppayslp', PDisppayslpController.handleError);

router.use('/new_payslip', NewPayslipController.handleError);

router.use('/p_disppayslpAllLangEmpAll', PDisppayslpAllLangEmpAllController.handleError);

router.use('/p_sysm', PSysmController.handleError);

export default router;

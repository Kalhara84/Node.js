-- Register missing screens on an existing installation without resetting users or rights.
BEGIN;
-- Optional labels for multilingual slips; leave existing labels and translations untouched.
ALTER TABLE p_sysmast ADD COLUMN IF NOT EXISTS syssin varchar(30);
ALTER TABLE p_sysmast ADD COLUMN IF NOT EXISTS systam varchar(30);
SELECT pg_advisory_xact_lock(740219852);
LOCK TABLE a_sysmast, prgmast IN SHARE ROW EXCLUSIVE MODE;

SELECT setval(pg_get_serial_sequence('a_sysmast', 'syssno'),
    GREATEST(COALESCE(MAX(syssno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('a_sysmast', 'syssno')::regclass), 0), 1), true) FROM a_sysmast;
SELECT setval(pg_get_serial_sequence('prgmast', 'prgsno'),
    GREATEST(COALESCE(MAX(prgsno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('prgmast', 'prgsno')::regclass), 0), 1), true) FROM prgmast;

INSERT INTO a_sysmast(sysrtp, sysrno, sysdes) VALUES
    (32, 'WEBAPP', 'Payroll Web App'), (33, 'WEBPAGES', 'Application Pages')
ON CONFLICT DO NOTHING;

-- Keep the original ID so any assigned department rights remain attached.
UPDATE prgmast SET prgnam='depm'
WHERE prgapp='payroll-web' AND prgnam='departments'
AND NOT EXISTS (SELECT 1 FROM prgmast WHERE prgapp='payroll-web' AND prgnam='depm');

DO $$
DECLARE
    page record;
    module_id integer;
    submodule_id integer;
    free_order text;
BEGIN
    SELECT syssno INTO STRICT module_id FROM a_sysmast WHERE sysrtp=32 AND sysrno='WEBAPP';
    SELECT syssno INTO STRICT submodule_id FROM a_sysmast WHERE sysrtp=33 AND sysrno='WEBPAGES';
    FOR page IN SELECT * FROM (VALUES
        ('employees', 'Employee Master', 'M'),
        ('users', 'User Master', 'M'),
        ('a_inqempatt', 'Attendance Correction', 'M'),
        ('a_holm', 'Holiday Master', 'M'),
        ('dashboard', 'Dashboard', 'S'),
        ('programs', 'Program Master', 'M'),
        ('rights', 'User Rights', 'M'),
        ('depm', 'Department Master', 'M'),
        ('noptrn', 'Direct Transactions', 'M'),
        ('p_noptrn', 'Direct Transactions - All Employees', 'M'),
        ('disppays', 'Display Pay Slip', 'S'),
        ('p_disppayslp', 'Employee Pay Slip', 'S'),
        ('p_disppayslp_alllangempall', 'Multilingual Pay Slips', 'S'),
        ('sysenter', 'System Master', 'M'),
        ('p_sysm', 'Parameter Master Maintenance', 'M'),
        ('p_sysenterall', 'All Parameters', 'M'),
        ('a_sysm', 'Parameter Master', 'M'),
        ('p_lonm', 'Loan Master', 'M'),
        ('p_lonm_all', 'Loan Master - All', 'M'),
        ('p_ptrenter', 'Permanent Transactions', 'M'),
        ('p_ptrenterall', 'Permanent Transactions - All', 'M'),
        ('p_trnenter', 'Monthly Transactions', 'M'),
        ('p_pclcmn', 'Pay Calculation', 'M'),
        ('a_transfernop', 'Transfer Nopay Days Payroll', 'M'),
        ('p_menenter', 'Month End Programme', 'M'),
        ('a_att_inq', 'Attendance Inquiry', 'S'),
        ('a_dlym', 'Daily Shift', 'M'),
        ('a_niginq', 'Inquire Night Data', 'S'),
        ('p_incworkday', 'Department Wise Attendance Incentive Workingdays', 'M'),
        ('a_correctatt', 'Correct Capture In/Out', 'M'),
        ('a_transfnigatt', 'Transfer Night Attendance INC Payroll', 'M'),
        ('a_transferotpay', 'Transfer OT Payroll', 'M'),
        ('p_payslipnew', 'Pay Slip', 'S'),
        ('new_payslip', 'New Pay Slip', 'S'),
        ('p_payrolsht', 'Payroll Sheet', 'S'),
        ('hstnew_payslip', 'Historical Pay Slip', 'S'),
        ('p_lonenter', 'Transfer Loan', 'M'),
        ('p_ptrenter1', 'Transfer Permanent Transactions', 'M'),
        ('p_trfenter', 'Transfer Fixed Amount', 'M'),
        ('a_uploadatts', 'Upload Attendance Data To Cloud', 'M'),
        ('updtrn_excel', 'Upload Transactions Given Type', 'M')
    ) AS pages(name, description, level)
    LOOP
        IF NOT EXISTS (SELECT 1 FROM prgmast WHERE prgapp='payroll-web' AND prgnam=page.name) THEN
            -- Custom programs may already occupy the usual display order.
            SELECT lpad(n::text, GREATEST(3, length(n::text)), '0') INTO free_order
            FROM generate_series(1, 99999) AS numbers(n)
            WHERE NOT EXISTS (SELECT 1 FROM prgmast
                WHERE prgmodsno=module_id AND prgsmdsno=submodule_id
                AND prgorder=lpad(n::text, GREATEST(3, length(n::text)), '0'))
            ORDER BY n LIMIT 1;
            IF free_order IS NULL THEN
                RAISE EXCEPTION 'No free display order for program %', page.name;
            END IF;
            INSERT INTO prgmast(prgmodsno, prgsmdsno, prgorder, prglvl, prgnam, prgdes,
                prgapp, prgucdnew, prgentddt, prgenttime)
            VALUES(module_id, submodule_id, free_order, page.level, page.name, page.description,
                'payroll-web', 'web-setup', CURRENT_DATE, LOCALTIME);
        END IF;
    END LOOP;
END $$;
COMMIT;

-- Store payslip translations on payroll transaction parameters only.
ALTER TABLE p_sysmast ALTER COLUMN syssin TYPE varchar(50);
ALTER TABLE p_sysmast ALTER COLUMN systam TYPE varchar(50);
UPDATE p_sysmast AS p
SET syssin = t.syssin, systam = t.systam
FROM (VALUES
    ('001', 'මූලික වැටුප', 'அடிப்படை சம்பளம்'),
    ('002', 'අයවැය සහන දීමනාව', 'வரவு செலவு நிவாரண கொடுப்பனவு'),
    ('003', 'ප්‍රතිපූරණය', 'மீளளிப்பு'),
    ('005', 'සාමාන්‍ය අතිකාල', 'சாதாரண மேலதிக நேரம்'),
    ('006', 'ද්විත්ව අතිකාල', 'இரட்டிப்பு மேலதிக நேரம்'),
    ('007', 'ප්‍රසාද දීමනාව', 'போனஸ்'),
    ('008', 'පැමිණීමේ දිරි දීමනාව', 'வருகை ஊக்கத்தொகை'),
    ('009', 'ඵලදායිතා දිරි දීමනාව', 'உற்பத்தித்திறன் ஊக்கத்தொகை'),
    ('010', 'රාත්‍රී දිරි දීමනාව', 'இரவு ஊக்கத்தொகை'),
    ('011', 'ඉසීමේ දිරි දීමනාව', 'தெளிப்பு ஊக்கத்தொகை'),
    ('012', 'මිස්කැන්තස් දිරි දීමනාව', 'மிஸ்காந்தஸ் ஊக்கத்தொகை'),
    ('013', 'වෙනත් දිරි දීමනාව', 'பிற ஊக்கத்தொகை'),
    ('014', 'වැටුප් හිඟ මුදල්', 'சம்பள நிலுவை'),
    ('015', 'දිරි දීමනා හිඟ මුදල්', 'ஊக்கத்தொகை நிலுவை'),
    ('016', 'වැටුප් වැඩිවීම', 'சம்பள உயர்வு'),
    ('017', 'නිෂ්පාදන දිරි දීමනාව', 'உற்பத்தி ஊக்கத்தொகை'),
    ('018', 'අවම වැටුප් හිඟ කොටස', 'குறைந்தபட்ச சம்பள நிலுவை'),
    ('019', 'අයවැය සහන හිඟ කොටස', 'நிவாரண கொடுப்பனவு நிலுவை'),
    ('020', 'කණ්ඩායම් නායක දිරි දීමනාව', 'குழுத் தலைவர் ஊக்கத்தொகை'),
    ('045', 'ERO මුදල', 'ERO தொகை'),
    ('051', 'සේවක අර්ථසාධක 8%', 'ஊழியர் சேமலாப நிதி 8%'),
    ('054', 'වැටුප් රහිත නිවාඩු අඩුකිරීම', 'சம்பளமற்ற விடுமுறை கழிவு'),
    ('055', 'වැටුප් අත්තිකාරම්', 'சம்பள முற்பணம்'),
    ('056', 'වැඩපොළ අඩුකිරීම', 'பட்டறை கழிவு'),
    ('060', 'දඩ මුදල', 'அபராதம்'),
    ('061', 'උපයන විට ගෙවීමේ බද්ද', 'வருமான வரி'),
    ('062', 'වෙනත් අඩුකිරීම්', 'பிற கழிவுகள்'),
    ('063', 'ප්‍රමාද අඩුකිරීම', 'தாமதக் கழிவு'),
    ('064', 'මොබිටෙල් බිල', 'மொபிடெல் கட்டணம்'),
    ('065', 'විදුලි ගාස්තු', 'மின்சாரக் கட்டணம்'),
    ('066', 'ආහාර අඩුකිරීම', 'உணவுக் கழிவு'),
    ('070', 'ප්‍රවාහන අඩුකිරීම', 'போக்குவரத்துக் கழிவு'),
    ('080', 'උත්සව අත්තිකාරම්', 'பண்டிகை முற்பணம்'),
    ('081', 'සේවක ණය', 'பணியாளர் கடன்'),
    ('082', 'සණස ණය', 'சணச கடன்'),
    ('083', 'සිංගර් ණය', 'சிங்கர் கடன்'),
    ('084', 'වෙනත් ණය', 'பிற கடன்'),
    ('090', 'පසුගිය මාසයේ කාසි', 'கடந்த மாத சில்லறை'),
    ('091', 'මෙම මාසයේ කාසි', 'இம்மாத சில்லறை'),
    ('092', 'ශුද්ධ වැටුප', 'நிகர சம்பளம்'),
    ('093', 'සමාගම් සේවක භාරකාර 3%', 'நிறுவன நம்பிக்கை நிதி 3%'),
    ('094', 'සමාගම් අර්ථසාධක 12%', 'நிறுவன சேமலாப நிதி 12%'),
    ('101', 'අර්ථසාධක සඳහා දළ වැටුප', 'சேமலாப நிதிக்கான சம்பளம்'),
    ('102', 'නිත්‍ය බද්ද සඳහා දළ වැටුප', 'வழக்கமான வரிக்கான சம்பளம்'),
    ('103', 'එකවර බද්ද සඳහා දළ වැටුප', 'மொத்த வரிக்கான சம்பளம்'),
    ('105', 'බදු සහන', 'வரி நிவாரணம்'),
    ('110', 'සාමාන්‍ය අතිකාල මිනිත්තු', 'சாதாரண மேலதிக நேர நிமிடங்கள்'),
    ('111', 'ද්විත්ව අතිකාල මිනිත්තු', 'இரட்டிப்பு மேலதிக நேர நிமிடங்கள்'),
    ('112', 'වැටුප් රහිත දින', 'சம்பளமற்ற நாட்கள்'),
    ('114', 'වැටුප් රහිත පැය', 'சம்பளமற்ற மணிநேரங்கள்'),
    ('115', 'ප්‍රමාද මිනිත්තු', 'தாமத நிமிடங்கள்'),
    ('444', 'ERO පැය', 'ERO மணிநேரங்கள்')
) AS t(sysrno, syssin, systam)
WHERE p.sysrtp = 4 AND trim(p.sysrno) = t.sysrno;

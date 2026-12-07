BEGIN;
LOCK TABLE a_sysmast, prgmast IN SHARE ROW EXCLUSIVE MODE;
CREATE TABLE IF NOT EXISTS a_nigtran (
    nigsno SERIAL UNIQUE,
    nigempsno INTEGER NOT NULL DEFAULT 0,
    nigddt date,
    nigcoun INTEGER NOT NULL DEFAULT 0,
    nigtrfpay char(2) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS a_nigtran_period_employee ON a_nigtran(nigddt, nigempsno);
INSERT INTO a_sysmast(sysrtp, sysrno, sysdes) VALUES
    (32, 'WEBAPP', 'Payroll Web App'), (33, 'WEBPAGES', 'Application Pages') ON CONFLICT DO NOTHING;
INSERT INTO prgmast(prgmodsno, prgsmdsno, prgorder, prglvl, prgnam, prgdes, prgapp, prgucdnew, prgentddt, prgenttime)
SELECT m.syssno, s.syssno,
    (SELECT lpad(n::text, GREATEST(3, length(n::text)), '0') FROM generate_series(1,99999) AS numbers(n)
     WHERE NOT EXISTS (SELECT 1 FROM prgmast p WHERE p.prgmodsno=m.syssno AND p.prgsmdsno=s.syssno
         AND p.prgorder=lpad(n::text, GREATEST(3, length(n::text)), '0')) ORDER BY n LIMIT 1),
    'M', 'a_transfnigatt', 'Transfer Night Attendance INC Payroll', 'payroll-web', 'web-setup', CURRENT_DATE, LOCALTIME
FROM a_sysmast m CROSS JOIN a_sysmast s
WHERE m.sysrtp=32 AND m.sysrno='WEBAPP' AND s.sysrtp=33 AND s.sysrno='WEBPAGES'
AND NOT EXISTS (SELECT 1 FROM prgmast WHERE prgapp='payroll-web' AND prgnam='a_transfnigatt');
COMMIT;

-- Complete legacy schema and source seed data (38 tables).
-- RESET IMPORT: existing table data is replaced by the seed rows in this file.
-- All changes commit together; an error rolls back the entire import.
BEGIN;
SET standard_conforming_strings = on;
SELECT pg_advisory_xact_lock(740219852);

-- Reset only tables defined by this file, including their dependent objects.
DROP TABLE IF EXISTS "usrmast" CASCADE;
DROP TABLE IF EXISTS "usdmast" CASCADE;
DROP TABLE IF EXISTS "temp" CASCADE;
DROP TABLE IF EXISTS "s_locmast" CASCADE;
DROP TABLE IF EXISTS "prgmast" CASCADE;
DROP TABLE IF EXISTS "p_trnmast" CASCADE;
DROP TABLE IF EXISTS "p_telmast" CASCADE;
DROP TABLE IF EXISTS "p_taxmast" CASCADE;
DROP TABLE IF EXISTS "p_sysmast" CASCADE;
DROP TABLE IF EXISTS "p_ptrmast" CASCADE;
DROP TABLE IF EXISTS "p_mblmast" CASCADE;
DROP TABLE IF EXISTS "p_lonmast" CASCADE;
DROP TABLE IF EXISTS "p_logmast" CASCADE;
DROP TABLE IF EXISTS "p_hstmast" CASCADE;
DROP TABLE IF EXISTS "p_empmast" CASCADE;
DROP TABLE IF EXISTS "p_btxmast" CASCADE;
DROP TABLE IF EXISTS "p_depmast" CASCADE;
DROP TABLE IF EXISTS "bookings_states" CASCADE;
DROP TABLE IF EXISTS "bookings_last_update" CASCADE;
DROP TABLE IF EXISTS "bookings_items" CASCADE;
DROP TABLE IF EXISTS "bookings_config" CASCADE;
DROP TABLE IF EXISTS "bookings_admin_users" CASCADE;
DROP TABLE IF EXISTS "bookings" CASCADE;
DROP TABLE IF EXISTS "a_wosmast" CASCADE;
DROP TABLE IF EXISTS "a_wormast" CASCADE;
DROP TABLE IF EXISTS "a_sysmast" CASCADE;
DROP TABLE IF EXISTS "a_nigtran" CASCADE;
DROP TABLE IF EXISTS "a_logmast" CASCADE;
DROP TABLE IF EXISTS "a_levtran" CASCADE;
DROP TABLE IF EXISTS "a_incwormast" CASCADE;
DROP TABLE IF EXISTS "a_holmast" CASCADE;
DROP TABLE IF EXISTS "a_dlymast" CASCADE;
DROP TABLE IF EXISTS "a_deprate" CASCADE;
DROP TABLE IF EXISTS "a_denmast_tmp" CASCADE;
DROP TABLE IF EXISTS "a_denmast" CASCADE;
DROP TABLE IF EXISTS "a_atttran_test" CASCADE;
DROP TABLE IF EXISTS "a_atttran" CASCADE;
DROP TABLE IF EXISTS "a_absmast" CASCADE;


CREATE TABLE IF NOT EXISTS "a_absmast" (
  "abssno" SERIAL,
  "absdepsno" INTEGER NOT NULL default '0',
  "absdepdes" varchar(40) NOT NULL default '',
  "absddt" date  default NULL,
  "abslocsno" INTEGER NOT NULL default '0',
  "absaresno" INTEGER NOT NULL default '0',
  "abscount" INTEGER NOT NULL default '0',
  UNIQUE ("abssno")
);

-- a_absmast: 50 original source rows.
INSERT INTO "a_absmast" ("abssno","absdepsno","absdepdes","absddt","abslocsno","absaresno","abscount") VALUES
(1,9,E'CASUAL FIELD ASSISTANT',E'2013-01-29',1,41,2),
(2,37,E'CONTRACT',E'2013-01-29',1,41,0),
(3,5,E'DRIVERS',E'2013-01-29',1,41,3),
(4,34,E'GARDEN SUPERVISER',E'2013-01-29',1,41,1),
(5,3,E'LABOURERS',E'2013-01-29',1,41,6),
(6,7,E'MAINTENANCE',E'2013-01-29',1,41,0),
(7,35,E'MANAGER',E'2013-01-29',1,41,1),
(8,10,E'MASON BASS',E'2013-01-29',1,41,1),
(9,2,E'NURSERY STAFF',E'2013-01-29',1,41,0),
(10,29,E'TEMPARY',E'2013-01-29',1,41,25),
(11,36,E'TEMPARY-1',E'2013-01-29',1,41,0),
(12,9,E'CASUAL FIELD ASSISTANT',E'2013-01-31',4,41,1),
(13,5,E'DRIVERS',E'2013-01-31',4,41,0),
(14,34,E'GARDEN SUPERVISER',E'2013-01-31',4,41,0),
(15,3,E'LABOURERS',E'2013-01-31',4,41,2),
(16,10,E'MASON BASS',E'2013-01-31',4,41,0),
(17,2,E'NURSERY STAFF',E'2013-01-31',4,41,1),
(18,39,E'PRODUCTION MANAGER',E'2013-01-31',4,41,0),
(19,4,E'SECURITY',E'2013-01-31',4,41,0),
(20,9,E'CASUAL FIELD ASSISTANT',E'2013-01-23',1,41,3),
(21,37,E'CONTRACT',E'2013-01-23',1,41,0),
(22,5,E'DRIVERS',E'2013-01-23',1,41,1),
(23,34,E'GARDEN SUPERVISER',E'2013-01-23',1,41,2),
(24,3,E'LABOURERS',E'2013-01-23',1,41,10),
(25,7,E'MAINTENANCE',E'2013-01-23',1,41,0),
(26,35,E'MANAGER',E'2013-01-23',1,41,1),
(27,10,E'MASON BASS',E'2013-01-23',1,41,0),
(28,2,E'NURSERY STAFF',E'2013-01-23',1,41,0),
(29,29,E'TEMPARY',E'2013-01-23',1,41,24),
(30,36,E'TEMPARY-1',E'2013-01-23',1,41,0),
(31,9,E'CASUAL FIELD ASSISTANT',E'2013-02-07',1,41,3),
(32,37,E'CONTRACT',E'2013-02-07',1,41,0),
(33,5,E'DRIVERS',E'2013-02-07',1,41,0),
(34,34,E'GARDEN SUPERVISER',E'2013-02-07',1,41,1),
(35,3,E'LABOURERS',E'2013-02-07',1,41,5),
(36,7,E'MAINTENANCE',E'2013-02-07',1,41,1),
(37,35,E'MANAGER',E'2013-02-07',1,41,1),
(38,10,E'MASON BASS',E'2013-02-07',1,41,1),
(39,2,E'NURSERY STAFF',E'2013-02-07',1,41,0),
(40,29,E'TEMPARY',E'2013-02-07',1,41,10),
(41,36,E'TEMPARY-1',E'2013-02-07',1,41,0),
(42,9,E'CASUAL FIELD ASSISTANT',E'2013-02-02',1,41,0),
(43,37,E'CONTRACT',E'2013-02-02',1,41,1),
(44,5,E'DRIVERS',E'2013-02-02',1,41,0),
(45,34,E'GARDEN SUPERVISER',E'2013-02-02',1,41,0),
(46,3,E'LABOURERS',E'2013-02-02',1,41,3),
(47,7,E'MAINTENANCE',E'2013-02-02',1,41,0),
(48,35,E'MANAGER',E'2013-02-02',1,41,1),
(49,10,E'MASON BASS',E'2013-02-02',1,41,1),
(50,2,E'NURSERY STAFF',E'2013-02-02',1,41,0)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_absmast', 'abssno'),
  GREATEST(COALESCE(MAX("abssno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_absmast_abssno_seq'), 1)),
  MAX("abssno") IS NOT NULL) FROM "a_absmast";

CREATE TABLE IF NOT EXISTS "a_atttran" (
  "attsno" SERIAL,
  "attmacsno" varchar(20) NOT NULL default '0',
  "attcrdno" INTEGER NOT NULL default '0',
  "attddt" date  default NULL,
  "atttime" INTERVAL NOT NULL default '00:00:00',
  "attucdnew" varchar(30) NOT NULL default '',
  "attentddt" date  default NULL,
  "attenttime" time NOT NULL default '00:00:00',
  "attucdame" varchar(30) NOT NULL default '',
  "attameddt" date  default NULL,
  "attametime" time NOT NULL default '00:00:00',
  "attdelflg" char(1) NOT NULL default '',
  "atttrfflg" char(1) NOT NULL default '',
  "attnootflg" char(1) NOT NULL default '',
  "attapiyn" varchar(1) NOT NULL DEFAULT '',
  "attcheckingstatus" varchar(10) NOT NULL DEFAULT '',
  UNIQUE ("attsno")
);

CREATE INDEX IF NOT EXISTS "a_atttran_idx_a_atttran_attcrdno" ON "a_atttran" ("attcrdno");

-- a_atttran: 50 original source rows.
INSERT INTO "a_atttran" ("attsno","attmacsno","attcrdno","attddt","atttime","attucdnew","attentddt","attenttime","attucdame","attameddt","attametime","attdelflg","atttrfflg","attnootflg","attapiyn","attcheckingstatus") VALUES
(1,E'4',1016,E'2012-08-01',E'00:00:14',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(2,E'4',1000,E'2012-08-01',E'00:00:19',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(3,E'4',1021,E'2012-08-01',E'00:48:24',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(4,E'4',72,E'2012-08-01',E'06:57:17',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(5,E'4',1035,E'2012-08-01',E'07:39:42',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(6,E'4',1007,E'2012-08-01',E'07:39:51',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(7,E'4',88,E'2012-08-01',E'07:44:13',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(8,E'4',110,E'2012-08-01',E'07:44:39',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(9,E'4',45,E'2012-08-01',E'07:47:47',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(10,E'4',1023,E'2012-08-01',E'07:50:27',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(11,E'4',1006,E'2012-08-01',E'07:50:40',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(12,E'4',1022,E'2012-08-01',E'07:50:44',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(13,E'4',47,E'2012-08-01',E'07:52:08',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(14,E'4',1027,E'2012-08-01',E'07:53:30',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(15,E'4',121,E'2012-08-01',E'07:57:08',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(16,E'4',104,E'2012-08-01',E'07:59:26',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(17,E'4',101,E'2012-08-01',E'08:00:12',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(18,E'4',119,E'2012-08-01',E'08:00:18',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(19,E'4',118,E'2012-08-01',E'08:00:21',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(20,E'4',1016,E'2012-08-01',E'08:01:11',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(21,E'4',1013,E'2012-08-01',E'08:01:17',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(22,E'4',1037,E'2012-08-01',E'08:01:22',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(23,E'4',1017,E'2012-08-01',E'08:01:26',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(24,E'4',1000,E'2012-08-01',E'08:01:45',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(25,E'4',112,E'2012-08-01',E'08:01:59',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(26,E'4',1021,E'2012-08-01',E'08:02:10',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'D',E'',E'',E'',E''),
(27,E'4',1030,E'2012-08-01',E'08:03:32',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(28,E'4',74,E'2012-08-01',E'08:04:21',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(29,E'4',1031,E'2012-08-01',E'08:18:42',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(30,E'4',1033,E'2012-08-01',E'08:18:59',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(31,E'4',1032,E'2012-08-01',E'08:19:08',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(32,E'4',1013,E'2012-08-01',E'12:47:02',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(33,E'4',1032,E'2012-08-01',E'14:45:42',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(34,E'4',1030,E'2012-08-01',E'14:45:48',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(35,E'4',1033,E'2012-08-01',E'14:48:46',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(36,E'4',1035,E'2012-08-01',E'15:30:04',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(37,E'4',47,E'2012-08-01',E'16:09:52',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(38,E'4',45,E'2012-08-01',E'16:37:03',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(39,E'4',88,E'2012-08-01',E'16:46:32',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(40,E'4',1031,E'2012-08-01',E'17:00:02',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(41,E'4',101,E'2012-08-01',E'17:16:01',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(42,E'4',121,E'2012-08-01',E'17:20:09',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(43,E'4',104,E'2012-08-01',E'17:20:14',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(44,E'4',1017,E'2012-08-01',E'17:34:59',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(45,E'4',1023,E'2012-08-01',E'17:48:08',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(46,E'4',1022,E'2012-08-01',E'17:48:14',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(47,E'4',119,E'2012-08-01',E'18:00:00',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(48,E'4',1006,E'2012-08-01',E'18:01:55',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(49,E'4',1007,E'2012-08-01',E'18:16:29',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E''),
(50,E'4',1027,E'2012-08-01',E'18:45:08',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',E'',E'',E'',E'',E'')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_atttran', 'attsno'),
  GREATEST(COALESCE(MAX("attsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_atttran_attsno_seq'), 1)),
  MAX("attsno") IS NOT NULL) FROM "a_atttran";

CREATE TABLE IF NOT EXISTS "a_atttran_test" (
  "attsno" SERIAL,
  "attmacsno" varchar(20) NOT NULL default '0',
  "attcrdno" varchar(8) NOT NULL default '0',
  "attddt" date  default NULL,
  "atttime" time NOT NULL default '00:00:00',
  "attstreet" varchar(100) NOT NULL DEFAULT '',
  "attarea" varchar(100) NOT NULL DEFAULT '',
  "attcity" varchar(100) NOT NULL DEFAULT '',
  "attstate" varchar(100) NOT NULL DEFAULT '',
  "attcountry" varchar(100) NOT NULL DEFAULT '',
  "attlatitude" varchar(100) NOT NULL DEFAULT '',
  "attlongitude" varchar(100) NOT NULL DEFAULT '',
  "attlocation" varchar(250) NOT NULL DEFAULT '',
  "attandroidid" varchar(100) NOT NULL DEFAULT '',
  "attapiyn" varchar(1) NOT NULL DEFAULT '',
  "attcheckingstatus" varchar(10) NOT NULL DEFAULT '',
  "attucdnew" varchar(30) NOT NULL default '',
  "attentddt" date  default NULL,
  "attenttime" time NOT NULL default '00:00:00',
  "attucdame" varchar(30) NOT NULL default '',
  "attameddt" date  default NULL,
  "attametime" time NOT NULL default '00:00:00',
  "attdelflg" char(1) NOT NULL default '',
  "atttrfflg" char(1) NOT NULL default '',
  "attnootflg" char(1) NOT NULL default '',
  "attsftsno" INTEGER NOT NULL default '0',
  "attdensno" INTEGER NOT NULL default '0',
  UNIQUE ("attsno")
);

-- a_atttran_test: 50 original source rows.
INSERT INTO "a_atttran_test" ("attsno","attmacsno","attcrdno","attddt","atttime","attstreet","attarea","attcity","attstate","attcountry","attlatitude","attlongitude","attlocation","attandroidid","attapiyn","attcheckingstatus","attucdnew","attentddt","attenttime","attucdame","attameddt","attametime","attdelflg","atttrfflg","attnootflg","attsftsno","attdensno") VALUES
(92,E'001',E'002658',E'2025-03-02',E'07:56:47',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'',E'2000',E'2025-03-17',E'14:31:56',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(91,E'001',E'002658',E'2025-03-01',E'17:57:03',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'',E'2000',E'2025-03-17',E'14:29:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(90,E'001',E'002658',E'2025-03-01',E'07:56:47',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'',E'2000',E'2025-03-17',E'14:26:23',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(6,E'UEED244500067',E'30530',E'2025-03-12',E'13:13:47',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'13:13:47',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(7,E'UEED244500067',E'30530',E'2025-03-12',E'13:13:50',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'13:13:50',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(8,E'UEED244500067',E'30530',E'2025-03-12',E'13:13:54',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'13:13:54',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(9,E'UEED244500067',E'30530',E'2025-03-12',E'13:13:57',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'13:13:57',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(10,E'UEED244500067',E'30530',E'2025-01-10',E'12:38:39',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(11,E'UEED244500067',E'30530',E'2025-01-10',E'12:38:42',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(12,E'UEED244500067',E'30530',E'2025-01-10',E'12:38:49',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(13,E'UEED244500067',E'2',E'2025-01-21',E'11:37:51',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(14,E'UEED244500067',E'30270',E'2025-01-21',E'11:39:55',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(15,E'UEED244500067',E'30270',E'2025-01-21',E'11:39:59',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(16,E'UEED244500067',E'2',E'2025-01-21',E'11:40:12',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(17,E'UEED244500067',E'30274',E'2025-01-21',E'11:49:56',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(18,E'UEED244500067',E'30317',E'2025-01-21',E'11:50:06',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(19,E'UEED244500067',E'30317',E'2025-01-21',E'11:50:09',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(20,E'UEED244500067',E'30323',E'2025-01-21',E'11:50:35',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(21,E'UEED244500067',E'30353',E'2025-01-21',E'11:50:42',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(22,E'UEED244500067',E'30353',E'2025-01-21',E'11:50:45',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(23,E'UEED244500067',E'30371',E'2025-01-21',E'11:50:49',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(24,E'UEED244500067',E'30371',E'2025-01-21',E'11:50:52',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(25,E'UEED244500067',E'30376',E'2025-01-21',E'11:50:57',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(26,E'UEED244500067',E'30376',E'2025-01-21',E'11:51:00',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(27,E'UEED244500067',E'30388',E'2025-01-21',E'11:51:04',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(28,E'UEED244500067',E'30390',E'2025-01-21',E'11:51:10',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(29,E'UEED244500067',E'30390',E'2025-01-21',E'11:51:13',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(30,E'UEED244500067',E'30391',E'2025-01-21',E'11:51:29',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(31,E'UEED244500067',E'30391',E'2025-01-21',E'11:51:32',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(32,E'UEED244500067',E'30464',E'2025-01-21',E'12:02:22',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(33,E'UEED244500067',E'30464',E'2025-01-21',E'12:02:26',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(34,E'UEED244500067',E'30396',E'2025-01-21',E'12:02:32',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(35,E'UEED244500067',E'30396',E'2025-01-21',E'12:02:36',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(36,E'UEED244500067',E'30456',E'2025-01-21',E'12:02:41',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(37,E'UEED244500067',E'30456',E'2025-01-21',E'12:02:44',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(38,E'UEED244500067',E'30459',E'2025-01-21',E'12:02:50',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(39,E'UEED244500067',E'30430',E'2025-01-21',E'12:02:58',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(40,E'UEED244500067',E'30460',E'2025-01-21',E'12:03:04',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(41,E'UEED244500067',E'30432',E'2025-01-21',E'12:03:14',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(42,E'UEED244500067',E'30405',E'2025-01-21',E'12:03:20',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(43,E'UEED244500067',E'30405',E'2025-01-21',E'12:03:24',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(44,E'UEED244500067',E'30392',E'2025-01-21',E'12:03:30',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(45,E'UEED244500067',E'30522',E'2025-01-21',E'12:09:36',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(46,E'UEED244500067',E'30522',E'2025-01-21',E'12:09:40',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(47,E'UEED244500067',E'30550',E'2025-01-21',E'12:09:53',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(48,E'UEED244500067',E'30551',E'2025-01-21',E'12:10:04',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(49,E'UEED244500067',E'30551',E'2025-01-21',E'12:10:07',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(50,E'UEED244500067',E'30565',E'2025-01-21',E'12:10:14',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(51,E'UEED244500067',E'30565',E'2025-01-21',E'12:10:18',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0),
(52,E'UEED244500067',E'30569',E'2025-01-21',E'12:10:27',E'',E'',E'',E'',E'',E'',E'',E'',E'',E'y',E'255',E'2000',E'2025-03-12',E'15:36:03',E'',NULL,E'00:00:00',E'',E'',E'',0,0)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_atttran_test', 'attsno'),
  GREATEST(COALESCE(MAX("attsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_atttran_test_attsno_seq'), 1)),
  MAX("attsno") IS NOT NULL) FROM "a_atttran_test";

CREATE TABLE IF NOT EXISTS "a_denmast" (
  "densno" SERIAL,
  "denddt" date  default NULL,
  "denlocsno" INTEGER NOT NULL default '0',
  "denaresno" INTEGER NOT NULL default '0',
  "dendepsno" INTEGER NOT NULL default '0',
  "denmacsno" INTEGER NOT NULL default '0',
  "denempmapcode" varchar(10) NOT NULL default '',
  "dlyactinhh" INTEGER NOT NULL default '0',
  "dlyactinmm" INTEGER NOT NULL default '0',
  "dlyactouthh" INTEGER NOT NULL default '0',
  "dlyactoutmm" INTEGER NOT NULL default '0',
  "otbftime" DOUBLE PRECISION NOT NULL default '0.00',
  "otaftime" DOUBLE PRECISION NOT NULL default '0.00',
  "denot1" DOUBLE PRECISION NOT NULL default '0.00',
  "denot2" DOUBLE PRECISION NOT NULL default '0.00',
  "dennoot" char(1) NOT NULL default '',
  "dentrf" char(1) NOT NULL default '',
  "denempsno" INTEGER NOT NULL default '0',
  "denattsno" INTEGER NOT NULL default '0',
  "denotdepsno" INTEGER NOT NULL,
  "denucdnew" varchar(12) NOT NULL default '',
  "denentddt" date  default NULL,
  "denenttime" varchar(12) NOT NULL default '',
  "denlatemin" INTEGER NOT NULL default '0',
  "nolatflg" char(1) NOT NULL default '',
  "denpayottrf" char(1) NOT NULL default '',
  "denpaylttrf" char(1) NOT NULL default '',
  "dlyadddecot" varchar(6) NOT NULL default '',
  "denattinctrf" char(1) NOT NULL default '',
  UNIQUE ("densno")
);

CREATE INDEX IF NOT EXISTS "a_denmast_idx_a_denmast_denddt_denempsno" ON "a_denmast" ("denddt","denempsno");

-- a_denmast: 50 original source rows.
INSERT INTO "a_denmast" ("densno","denddt","denlocsno","denaresno","dendepsno","denmacsno","denempmapcode","dlyactinhh","dlyactinmm","dlyactouthh","dlyactoutmm","otbftime","otaftime","denot1","denot2","dennoot","dentrf","denempsno","denattsno","denotdepsno","denucdnew","denentddt","denenttime","denlatemin","nolatflg","denpayottrf","denpaylttrf","dlyadddecot","denattinctrf") VALUES
(1,E'2012-04-02',3,42,27,4,E'12',7,27,18,5,18.00,50.00,68.00,0.00,E'n',E'y',9,3222,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(2,E'2012-04-02',3,42,31,4,E'17',7,37,17,15,8.00,0.00,0.00,0.00,E'n',E'y',12,3216,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(3,E'2012-04-02',3,42,30,4,E'45',7,53,17,2,0.00,0.00,0.00,0.00,E'n',E'y',34,3210,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(4,E'2012-04-02',3,42,7,4,E'72',6,44,19,0,61.00,105.00,166.00,0.00,E'n',E'y',60,3229,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(5,E'2012-04-02',3,42,27,4,E'74',8,8,21,45,0.00,270.00,270.00,0.00,E'n',E'y',61,3236,0,E'hrd',E'2012-05-02',E'12:09:33',8,E'n',E'',E'Y',E'',E''),
(6,E'2012-04-02',3,42,32,4,E'86',7,37,17,8,8.00,0.00,8.00,0.00,E'n',E'y',74,3214,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(7,E'2012-04-02',3,42,32,4,E'88',7,33,17,8,12.00,0.00,12.00,0.00,E'n',E'y',76,3215,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(8,E'2012-04-02',3,42,32,4,E'101',7,45,17,21,0.00,6.00,6.00,0.00,E'n',E'y',89,3217,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(9,E'2012-04-02',3,42,32,4,E'104',7,52,17,3,0.00,0.00,0.00,0.00,E'n',E'y',92,3211,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(10,E'2012-04-02',3,42,27,4,E'109',8,3,18,5,0.00,50.00,50.00,0.00,E'n',E'y',94,3223,0,E'hrd',E'2012-05-02',E'12:09:33',3,E'n',E'',E'Y',E'',E''),
(11,E'2012-04-02',3,42,11,4,E'110',7,48,19,12,0.00,117.00,0.00,0.00,E'n',E'y',98,3231,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(12,E'2012-04-02',3,42,27,4,E'112',7,59,21,27,0.00,252.00,252.00,0.00,E'n',E'y',100,3234,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(13,E'2012-04-02',3,42,27,4,E'113',11,45,20,26,0.00,191.00,191.00,0.00,E'n',E'y',101,3233,0,E'hrd',E'2012-05-02',E'12:09:33',225,E'y',E'',E'Y',E'',E''),
(14,E'2012-04-02',3,42,32,4,E'114',7,39,18,45,6.00,90.00,96.00,0.00,E'n',E'y',102,3226,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(15,E'2012-04-02',3,42,32,4,E'118',8,43,17,56,0.00,41.00,41.00,0.00,E'n',E'y',106,3219,0,E'hrd',E'2012-05-02',E'12:09:33',43,E'n',E'',E'Y',E'',E''),
(16,E'2012-04-02',3,42,11,4,E'121',7,30,18,26,15.00,71.00,86.00,0.00,E'n',E'y',109,3225,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(17,E'2012-04-02',3,42,32,4,E'129',7,45,17,6,0.00,0.00,0.00,0.00,E'n',E'y',116,3213,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(18,E'2012-04-02',3,42,36,4,E'1000',7,59,21,45,0.00,270.00,270.00,0.00,E'n',E'y',117,3235,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(19,E'2012-04-02',3,42,29,4,E'1003',10,55,19,1,0.00,106.00,106.00,0.00,E'n',E'y',120,3230,0,E'hrd',E'2012-05-02',E'12:09:33',175,E'y',E'',E'Y',E'',E''),
(20,E'2012-04-02',3,42,36,4,E'1005',7,38,17,57,7.00,42.00,49.00,0.00,E'n',E'y',122,3221,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'Y',E'',E''),
(21,E'2012-04-02',3,42,36,4,E'1006',7,45,18,17,0.00,62.00,62.00,0.00,E'n',E'y',123,3224,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(22,E'2012-04-02',3,42,36,4,E'1007',7,37,18,45,8.00,90.00,98.00,0.00,E'n',E'y',124,3227,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(23,E'2012-04-02',3,42,36,4,E'1009',7,31,17,41,14.00,26.00,40.00,0.00,E'n',E'y',683,4224,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(24,E'2012-04-02',3,42,36,4,E'1010',7,38,17,56,7.00,41.00,48.00,0.00,E'n',E'y',684,3220,0,E'hrd',E'2012-05-02',E'12:09:33',0,E'n',E'',E'',E'',E''),
(25,E'2012-04-04',3,42,27,4,E'12',7,31,20,19,14.00,184.00,198.00,0.00,E'n',E'y',9,3422,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(26,E'2012-04-04',3,42,31,4,E'17',7,45,17,46,0.00,31.00,0.00,0.00,E'y',E'y',12,3411,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(27,E'2012-04-04',3,42,30,4,E'45',7,39,17,31,6.00,16.00,22.00,0.00,E'n',E'y',34,3406,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(28,E'2012-04-04',3,42,32,4,E'47',7,54,17,38,0.00,23.00,23.00,0.00,E'n',E'y',36,3408,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(29,E'2012-04-04',3,42,7,4,E'72',6,44,15,0,61.00,0.00,61.00,0.00,E'n',E'y',60,3382,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(30,E'2012-04-04',3,42,27,4,E'74',8,0,22,1,0.00,286.00,286.00,0.00,E'n',E'y',61,3425,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(31,E'2012-04-04',3,42,32,4,E'88',7,22,17,11,23.00,0.00,23.00,0.00,E'n',E'y',76,4220,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(32,E'2012-04-04',3,42,32,4,E'101',7,39,18,19,6.00,64.00,70.00,0.00,E'n',E'y',89,3414,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(33,E'2012-04-04',3,42,32,4,E'104',7,45,17,31,0.00,16.00,16.00,0.00,E'n',E'y',92,3405,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(34,E'2012-04-04',3,42,27,4,E'109',7,18,20,27,27.00,192.00,219.00,0.00,E'n',E'y',94,3423,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(35,E'2012-04-04',3,42,11,4,E'110',7,29,19,4,16.00,109.00,0.00,0.00,E'y',E'y',98,3417,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(36,E'2012-04-04',3,42,27,4,E'112',7,55,22,4,0.00,289.00,289.00,0.00,E'n',E'y',100,3426,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(37,E'2012-04-04',3,42,27,4,E'113',7,59,21,1,0.00,226.00,226.00,0.00,E'n',E'y',101,3424,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'y',E'',E'Y',E'',E''),
(38,E'2012-04-04',3,42,32,4,E'114',7,54,17,37,0.00,22.00,22.00,0.00,E'n',E'y',102,3407,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(39,E'2012-04-04',3,42,32,4,E'118',7,39,19,24,6.00,129.00,135.00,0.00,E'n',E'y',106,3420,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(40,E'2012-04-04',3,42,11,4,E'121',7,39,19,5,6.00,110.00,116.00,0.00,E'n',E'y',109,3418,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(41,E'2012-04-04',3,42,32,4,E'128',7,22,17,11,23.00,0.00,23.00,0.00,E'n',E'y',115,3403,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(42,E'2012-04-04',3,42,32,4,E'129',7,38,17,5,7.00,0.00,7.00,0.00,E'n',E'y',116,3402,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(43,E'2012-04-04',3,42,36,4,E'1000',7,51,22,5,0.00,290.00,290.00,0.00,E'n',E'y',117,3427,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(44,E'2012-04-04',3,42,29,4,E'1003',13,42,18,6,0.00,51.00,51.00,0.00,E'y',E'y',120,3413,0,E'hrd',E'2012-05-02',E'12:14:25',342,E'n',E'',E'Y',E'',E''),
(45,E'2012-04-04',3,42,29,4,E'1004',13,42,18,6,0.00,51.00,51.00,0.00,E'n',E'y',121,3412,0,E'hrd',E'2012-05-02',E'12:14:25',342,E'n',E'',E'Y',E'',E''),
(46,E'2012-04-04',3,42,36,4,E'1005',7,17,18,22,28.00,67.00,95.00,0.00,E'n',E'y',122,3416,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'Y',E'',E''),
(47,E'2012-04-04',3,42,36,4,E'1006',7,16,19,22,29.00,127.00,156.00,0.00,E'n',E'y',123,3419,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(48,E'2012-04-04',3,42,36,4,E'1007',7,17,13,27,28.00,0.00,28.00,0.00,E'n',E'y',124,3379,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(49,E'2012-04-04',3,42,36,4,E'1009',7,30,17,40,15.00,25.00,40.00,0.00,E'n',E'y',683,4222,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E''),
(50,E'2012-04-04',3,42,36,4,E'1010',7,17,18,19,28.00,64.00,92.00,0.00,E'n',E'y',684,3415,0,E'hrd',E'2012-05-02',E'12:14:25',0,E'n',E'',E'',E'',E'')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_denmast', 'densno'),
  GREATEST(COALESCE(MAX("densno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_denmast_densno_seq'), 1)),
  MAX("densno") IS NOT NULL) FROM "a_denmast";

CREATE TABLE IF NOT EXISTS "a_denmast_tmp" (
  "densno" SERIAL,
  "denddt" date  default NULL,
  "denlocsno" INTEGER NOT NULL default '0',
  "denaresno" INTEGER NOT NULL default '0',
  "dendepsno" INTEGER NOT NULL default '0',
  "denmacsno" INTEGER NOT NULL default '0',
  "denempmapcode" varchar(10) NOT NULL default '',
  "dlyactinhh" INTEGER NOT NULL default '0',
  "dlyactinmm" INTEGER NOT NULL default '0',
  "dlyactouthh" INTEGER NOT NULL default '0',
  "dlyactoutmm" INTEGER NOT NULL default '0',
  "otbftime" DOUBLE PRECISION NOT NULL default '0.00',
  "otaftime" DOUBLE PRECISION NOT NULL default '0.00',
  "denot1" DOUBLE PRECISION NOT NULL default '0.00',
  "denot2" DOUBLE PRECISION NOT NULL default '0.00',
  "dennoot" char(1) NOT NULL default '',
  "dentrf" char(1) NOT NULL default '',
  "denempsno" INTEGER NOT NULL default '0',
  "denattsno" INTEGER NOT NULL default '0',
  "denucdnew" varchar(12) NOT NULL default '',
  "denentddt" date  default NULL,
  "denenttime" varchar(12) NOT NULL default '',
  "denlatemin" INTEGER NOT NULL default '0',
  "nolatflg" char(1) NOT NULL default '',
  "denpayottrf" char(1) NOT NULL default '',
  "denpaylttrf" char(1) NOT NULL default '',
  "dlyadddecot" varchar(6) NOT NULL default '',
  "denattinctrf" char(1) NOT NULL default '',
  UNIQUE ("densno")
);

CREATE INDEX IF NOT EXISTS "a_denmast_tmp_idx_a_denmast_denddt_denempsno" ON "a_denmast_tmp" ("denddt","denempsno");

-- a_denmast_tmp: 50 original source rows.
INSERT INTO "a_denmast_tmp" ("densno","denddt","denlocsno","denaresno","dendepsno","denmacsno","denempmapcode","dlyactinhh","dlyactinmm","dlyactouthh","dlyactoutmm","otbftime","otaftime","denot1","denot2","dennoot","dentrf","denempsno","denattsno","denucdnew","denentddt","denenttime","denlatemin","nolatflg","denpayottrf","denpaylttrf","dlyadddecot","denattinctrf") VALUES
(694160,E'2020-09-11',2,42,18,4,E'198',8,40,16,47,0.00,17.00,0.00,0.00,E'y',E'y',612,1551624,E'nathasha',E'2020-09-25',E'10:14:56',10,E'n',E'',E'',E'',E''),
(694161,E'2020-09-11',2,42,336,4,E'237',7,48,21,3,12.00,243.00,255.00,0.00,E'n',E'y',613,1551662,E'nathasha',E'2020-09-25',E'10:14:56',0,E'n',E'',E'',E'',E''),
(694162,E'2020-09-11',2,42,16,4,E'306',8,53,17,2,0.00,32.00,0.00,0.00,E'y',E'y',616,1551628,E'nathasha',E'2020-09-25',E'10:14:56',23,E'n',E'',E'',E'',E''),
(694163,E'2020-09-11',2,42,16,4,E'393',8,3,16,40,27.00,10.00,0.00,0.00,E'y',E'y',623,1551623,E'nathasha',E'2020-09-25',E'10:14:56',0,E'n',E'',E'',E'',E''),
(694164,E'2020-09-11',2,42,22,4,E'453',7,1,17,13,89.00,43.00,0.00,0.00,E'y',E'y',658,1551631,E'nathasha',E'2020-09-25',E'10:14:56',0,E'n',E'',E'',E'',E''),
(694165,E'2020-09-11',2,42,18,4,E'484',8,41,16,32,0.00,2.00,0.00,0.00,E'y',E'y',1640,1551620,E'nathasha',E'2020-09-25',E'10:14:56',11,E'n',E'',E'',E'',E''),
(694166,E'2020-09-11',2,42,333,4,E'487',8,3,17,16,0.00,16.00,16.00,0.00,E'y',E'y',1643,1551632,E'nathasha',E'2020-09-25',E'10:14:56',3,E'n',E'',E'',E'',E''),
(694167,E'2020-09-11',2,42,19,4,E'481',9,13,16,34,0.00,4.00,0.00,0.00,E'y',E'y',1730,1551621,E'nathasha',E'2020-09-25',E'10:14:56',43,E'n',E'',E'',E'',E''),
(694168,E'2020-09-11',2,42,19,4,E'497',8,25,14,53,5.00,0.00,0.00,0.00,E'y',E'y',1867,1551619,E'nathasha',E'2020-09-25',E'10:14:56',97,E'n',E'',E'',E'',E''),
(694169,E'2020-09-11',2,42,16,4,E'500',9,34,17,5,0.00,35.00,0.00,0.00,E'y',E'y',1869,1551629,E'nathasha',E'2020-09-25',E'10:14:56',64,E'n',E'',E'',E'',E''),
(694170,E'2020-09-11',2,42,22,4,E'503',8,55,16,55,0.00,25.00,0.00,0.00,E'y',E'y',1990,1551625,E'nathasha',E'2020-09-25',E'10:14:56',25,E'n',E'',E'',E'',E''),
(694171,E'2020-09-11',2,42,22,4,E'504',8,21,16,55,9.00,25.00,0.00,0.00,E'y',E'y',2077,1551626,E'nathasha',E'2020-09-25',E'10:14:56',0,E'n',E'',E'',E'',E''),
(694172,E'2020-09-11',2,42,19,4,E'505',7,17,16,40,73.00,10.00,0.00,0.00,E'y',E'y',2078,1551622,E'nathasha',E'2020-09-25',E'10:14:56',0,E'n',E'',E'',E'',E''),
(694173,E'2020-09-11',2,42,16,0,E'491',9,0,16,30,0.00,0.00,0.00,0.00,E'y',E'y',1647,1557966,E'nathasha',E'2020-09-25',E'10:15:36',30,E'n',E'',E'',E'',E''),
(694383,E'2020-09-11',1,42,6,3,E'574',8,15,17,3,15.00,3.00,0.00,0.00,E'y',E'y',138,1551280,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694384,E'2020-09-11',1,42,6,3,E'815',8,14,17,3,16.00,3.00,0.00,0.00,E'y',E'y',143,1551281,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694385,E'2020-09-11',1,42,6,3,E'1428',8,15,16,53,15.00,0.00,0.00,0.00,E'y',E'y',166,1551272,E'nathasha',E'2020-09-25',E'12:24:55',7,E'n',E'',E'',E'',E''),
(694386,E'2020-09-11',1,42,6,3,E'2427',8,35,17,0,0.00,0.00,0.00,0.00,E'y',E'y',324,1558750,E'nathasha',E'2020-09-25',E'12:24:55',5,E'n',E'',E'',E'',E''),
(694387,E'2020-09-11',1,42,333,3,E'2563',7,59,20,23,1.00,203.00,200.00,0.00,E'n',E'y',1256,1551294,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694388,E'2020-09-11',1,42,6,3,E'2568',8,42,17,4,0.00,4.00,0.00,0.00,E'y',E'y',1300,1551282,E'nathasha',E'2020-09-25',E'12:24:55',12,E'n',E'',E'',E'',E''),
(694389,E'2020-09-11',1,42,6,3,E'2647',8,15,17,21,15.00,21.00,0.00,0.00,E'y',E'y',1517,1551285,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694390,E'2020-09-11',1,42,6,3,E'202659',8,24,17,4,6.00,4.00,0.00,0.00,E'y',E'y',2019,1551283,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694391,E'2020-09-11',1,42,6,3,E'2660',8,14,17,0,16.00,0.00,0.00,0.00,E'y',E'y',2107,1551278,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694392,E'2020-09-11',1,42,3,3,E'2662',7,59,18,38,1.00,98.00,60.00,0.00,E'n',E'y',2192,1551292,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(694393,E'2020-09-11',1,42,333,3,E'2664',7,51,17,19,9.00,19.00,28.00,0.00,E'y',E'y',2270,1551284,E'nathasha',E'2020-09-25',E'12:24:55',0,E'n',E'',E'',E'',E''),
(696316,E'2020-09-11',1,41,301,0,E'200523',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',134,1561833,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696317,E'2020-09-11',1,41,301,0,E'200523',7,10,16,15,5.00,0.00,5.00,0.00,E'y',E'y',134,1561835,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696318,E'2020-09-11',1,41,301,0,E'200523',17,0,22,0,0.00,300.00,300.00,0.00,E'n',E'y',134,1561837,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696319,E'2020-09-11',1,41,7,4,E'200920',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',150,1561963,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696320,E'2020-09-11',1,41,7,4,E'200920',7,10,16,18,5.00,3.00,8.00,0.00,E'y',E'y',150,1561965,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696321,E'2020-09-11',1,41,7,4,E'200920',16,53,22,0,0.00,300.00,300.00,0.00,E'n',E'y',150,1561967,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696322,E'2020-09-11',1,41,7,1,E'200954',4,47,7,5,120.00,0.00,120.00,0.00,E'n',E'y',151,1561479,E'inokahr',E'2020-10-05',E'09:50:39',550,E'y',E'',E'',E'',E''),
(696323,E'2020-09-11',1,41,7,1,E'200954',7,6,16,18,9.00,3.00,12.00,0.00,E'y',E'y',151,1561481,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696324,E'2020-09-11',1,41,7,1,E'200954',16,53,22,0,0.00,300.00,300.00,0.00,E'n',E'y',151,1561483,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696325,E'2020-09-11',1,41,333,1,E'201676',5,0,7,7,120.00,0.00,120.00,0.00,E'n',E'y',182,1561953,E'inokahr',E'2020-10-05',E'09:50:39',548,E'y',E'',E'',E'',E''),
(696326,E'2020-09-11',1,41,333,1,E'201676',7,10,21,45,5.00,330.00,330.00,0.00,E'n',E'y',182,1561955,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696327,E'2020-09-11',1,41,33,1,E'201809',4,56,7,3,120.00,0.00,120.00,0.00,E'n',E'y',191,1561873,E'inokahr',E'2020-10-05',E'09:50:39',552,E'y',E'',E'',E'',E''),
(696328,E'2020-09-11',1,41,33,1,E'201809',7,6,13,30,9.00,0.00,9.00,0.00,E'y',E'y',191,1561875,E'inokahr',E'2020-10-05',E'09:50:39',165,E'y',E'',E'',E'',E''),
(696329,E'2020-09-11',1,41,33,4,E'201905',7,10,16,41,5.00,26.00,31.00,0.00,E'y',E'y',197,1563255,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696330,E'2020-09-11',1,41,33,1,E'201969',7,7,16,38,8.00,23.00,31.00,0.00,E'y',E'y',202,1561505,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696331,E'2020-09-11',1,41,33,4,E'202107',6,48,16,15,27.00,0.00,27.00,0.00,E'y',E'y',226,1563259,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696332,E'2020-09-11',1,41,300,1,E'202148',5,50,16,28,85.00,13.00,60.00,0.00,E'n',E'y',273,1563261,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696333,E'2020-09-11',1,41,33,4,E'202372',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',284,1561885,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696334,E'2020-09-11',1,41,33,4,E'202372',7,10,16,15,5.00,0.00,5.00,0.00,E'y',E'y',284,1561887,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696335,E'2020-09-11',1,41,301,4,E'202392',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',287,1561935,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696336,E'2020-09-11',1,41,301,4,E'202392',7,10,16,20,5.00,5.00,10.00,0.00,E'y',E'y',287,1561937,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696337,E'2020-09-11',1,41,33,4,E'202295',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',294,1561923,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696338,E'2020-09-11',1,41,33,4,E'202295',7,10,16,15,5.00,0.00,5.00,0.00,E'y',E'y',294,1561925,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E''),
(696339,E'2020-09-11',1,41,33,4,E'202330',5,0,7,0,120.00,0.00,120.00,0.00,E'n',E'y',302,1561909,E'inokahr',E'2020-10-05',E'09:50:39',555,E'y',E'',E'',E'',E''),
(696340,E'2020-09-11',1,41,33,4,E'202330',7,10,16,23,5.00,8.00,13.00,0.00,E'y',E'y',302,1561911,E'inokahr',E'2020-10-05',E'09:50:39',0,E'y',E'',E'',E'',E'')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_denmast_tmp', 'densno'),
  GREATEST(COALESCE(MAX("densno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_denmast_tmp_densno_seq'), 1)),
  MAX("densno") IS NOT NULL) FROM "a_denmast_tmp";

CREATE TABLE IF NOT EXISTS "a_deprate" (
  "dprsno" INTEGER NOT NULL default '0',
  "dprcomsno" INTEGER NOT NULL default '0',
  "dprdepsno" INTEGER NOT NULL default '0',
  "dprddt" date  default NULL,
  "dprnorsthh" INTEGER NOT NULL default '0',
  "dprnorstmm" INTEGER NOT NULL default '0',
  "dprnorfnhh" INTEGER NOT NULL default '0',
  "dprnorfnmm" INTEGER NOT NULL default '0',
  "dprsatsthh" INTEGER NOT NULL default '0',
  "dprsatstmm" INTEGER NOT NULL default '0',
  "drpsatfnhh" INTEGER NOT NULL default '0',
  "dprsatfnmm" INTEGER NOT NULL default '0'
);

-- a_deprate: 1 original source rows.
-- This legacy table has no unique key; seed it only while empty.
DO $deprate$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM a_deprate) THEN
    INSERT INTO "a_deprate" ("dprsno","dprcomsno","dprdepsno","dprddt","dprnorsthh","dprnorstmm","dprnorfnhh","dprnorfnmm","dprsatsthh","dprsatstmm","drpsatfnhh","dprsatfnmm") VALUES
(0,1,16,E'2012-01-01',7,15,16,15,7,15,16,15)
ON CONFLICT DO NOTHING;
  END IF;
END
$deprate$;

CREATE TABLE IF NOT EXISTS "a_dlymast" (
  "dlysno" SERIAL,
  "dlyddt" date  default NULL,
  "dlyaresno" INTEGER NOT NULL default '0',
  "dlycomsno" INTEGER NOT NULL default '0',
  "dlydepsno" INTEGER NOT NULL default '0',
  "dlysthh" INTEGER NOT NULL default '0',
  "dlystmm" INTEGER NOT NULL default '0',
  "dlyfnhh" INTEGER NOT NULL default '0',
  "dlyfnmm" INTEGER NOT NULL default '0',
  "dlyholsthh" INTEGER NOT NULL default '0',
  "dlyholstmm" INTEGER NOT NULL default '0',
  "dlyholfnhh" INTEGER NOT NULL default '0',
  "dlyholfnmm" INTEGER NOT NULL default '0',
  "dlyucdnew" varchar(30) NOT NULL default '',
  "dlyentddt" date  default NULL,
  "dlyenttime" time NOT NULL default '00:00:00',
  "dlyucdame" varchar(30) NOT NULL default '',
  "dlyameddt" date  default NULL,
  "dlyametime" time NOT NULL default '00:00:00',
  UNIQUE ("dlysno")
);

-- a_dlymast: 50 original source rows.
INSERT INTO "a_dlymast" ("dlysno","dlyddt","dlyaresno","dlycomsno","dlydepsno","dlysthh","dlystmm","dlyfnhh","dlyfnmm","dlyholsthh","dlyholstmm","dlyholfnhh","dlyholfnmm","dlyucdnew","dlyentddt","dlyenttime","dlyucdame","dlyameddt","dlyametime") VALUES
(1,E'2012-04-01',41,1,2,7,15,16,15,7,15,12,15,E'hrd',E'2012-04-26',E'12:26:45',E'hrd',E'2012-11-05',E'11:43:15'),
(2,E'2012-04-01',41,1,3,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:27:50',E'',NULL,E'00:00:00'),
(3,E'2012-04-01',41,1,5,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:40:38',E'',NULL,E'00:00:00'),
(4,E'2012-04-01',41,1,7,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:41:07',E'',NULL,E'00:00:00'),
(5,E'2012-04-01',41,1,9,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:41:33',E'',NULL,E'00:00:00'),
(6,E'2012-04-01',41,1,10,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:42:08',E'',NULL,E'00:00:00'),
(7,E'2012-04-01',41,1,12,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:42:29',E'',NULL,E'00:00:00'),
(8,E'2012-04-01',41,1,29,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:43:58',E'',NULL,E'00:00:00'),
(9,E'2012-04-01',42,1,6,8,30,17,0,8,30,17,0,E'hrd',E'2012-04-26',E'12:46:59',E'hrd',E'2012-11-07',E'11:24:21'),
(10,E'2012-04-01',42,1,5,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'12:51:59',E'',NULL,E'00:00:00'),
(11,E'2012-04-01',42,1,7,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'12:54:15',E'',NULL,E'00:00:00'),
(12,E'2012-04-01',42,1,3,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'12:54:45',E'',NULL,E'00:00:00'),
(13,E'2012-04-01',42,1,9,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'12:55:35',E'',NULL,E'00:00:00'),
(14,E'2012-04-01',41,4,2,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:56:28',E'',NULL,E'00:00:00'),
(15,E'2012-04-01',41,4,3,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:56:53',E'',NULL,E'00:00:00'),
(16,E'2012-04-01',42,4,30,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'12:57:20',E'',NULL,E'00:00:00'),
(17,E'2012-04-01',41,4,5,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'12:57:53',E'',NULL,E'00:00:00'),
(18,E'2012-04-01',42,4,5,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'12:58:25',E'',NULL,E'00:00:00'),
(19,E'2012-04-01',42,4,6,8,30,17,0,0,0,0,0,E'hrd',E'2012-04-26',E'12:59:26',E'',NULL,E'00:00:00'),
(20,E'2012-04-01',42,4,11,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:03:00',E'',NULL,E'00:00:00'),
(21,E'2012-04-01',41,4,7,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:03:45',E'',NULL,E'00:00:00'),
(22,E'2012-04-01',42,4,7,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'13:04:23',E'',NULL,E'00:00:00'),
(23,E'2012-04-01',41,4,9,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:04:57',E'',NULL,E'00:00:00'),
(24,E'2012-04-01',42,4,9,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'13:05:20',E'',NULL,E'00:00:00'),
(25,E'2012-04-01',41,4,10,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:05:48',E'',NULL,E'00:00:00'),
(26,E'2012-04-01',41,4,12,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:06:21',E'',NULL,E'00:00:00'),
(27,E'2012-04-01',41,4,29,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:08:08',E'',NULL,E'00:00:00'),
(28,E'2012-04-01',42,4,29,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'13:08:42',E'',NULL,E'00:00:00'),
(29,E'2012-04-01',41,1,8,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:09:44',E'',NULL,E'00:00:00'),
(30,E'2012-04-01',41,4,8,7,15,16,15,7,15,16,15,E'hrd',E'2012-04-26',E'13:10:11',E'',NULL,E'00:00:00'),
(31,E'2012-04-01',42,4,3,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'13:11:41',E'',NULL,E'00:00:00'),
(32,E'2012-04-01',42,3,13,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:16:22',E'',NULL,E'00:00:00'),
(33,E'2012-04-01',42,3,35,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:17:38',E'',NULL,E'00:00:00'),
(34,E'2012-04-01',42,3,30,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:18:06',E'',NULL,E'00:00:00'),
(35,E'2012-04-01',42,3,33,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:19:31',E'',NULL,E'00:00:00'),
(36,E'2012-04-01',42,3,32,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:19:59',E'',NULL,E'00:00:00'),
(37,E'2012-04-01',42,3,27,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:20:23',E'',NULL,E'00:00:00'),
(38,E'2012-04-01',42,3,28,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:21:24',E'',NULL,E'00:00:00'),
(39,E'2012-04-01',42,3,29,8,0,17,0,8,0,17,0,E'hrd',E'2012-04-26',E'13:22:04',E'hrd',E'2012-04-26',E'13:22:59'),
(40,E'2012-04-01',42,3,36,8,0,17,0,8,0,13,0,E'hrd',E'2012-04-26',E'13:24:17',E'',NULL,E'00:00:00'),
(41,E'2012-04-01',42,2,16,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:26:31',E'',NULL,E'00:00:00'),
(42,E'2012-04-01',42,2,17,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:27:00',E'',NULL,E'00:00:00'),
(43,E'2012-04-01',42,2,18,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:27:32',E'',NULL,E'00:00:00'),
(44,E'2012-04-01',42,2,19,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:28:06',E'',NULL,E'00:00:00'),
(45,E'2012-04-01',42,2,20,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:28:40',E'',NULL,E'00:00:00'),
(46,E'2012-04-01',42,2,21,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:29:20',E'',NULL,E'00:00:00'),
(47,E'2012-04-01',42,2,22,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:29:49',E'',NULL,E'00:00:00'),
(48,E'2012-04-01',42,2,23,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:30:14',E'',NULL,E'00:00:00'),
(49,E'2012-04-01',42,2,24,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:30:52',E'',NULL,E'00:00:00'),
(50,E'2012-04-01',42,2,25,8,30,16,30,0,0,0,0,E'hrd',E'2012-04-26',E'13:31:23',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_dlymast', 'dlysno'),
  GREATEST(COALESCE(MAX("dlysno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_dlymast_dlysno_seq'), 1)),
  MAX("dlysno") IS NOT NULL) FROM "a_dlymast";

CREATE TABLE IF NOT EXISTS "a_holmast" (
  "holsno" SERIAL,
  "holddt" date  default NULL,
  "holtypsno" INTEGER NOT NULL default '0',
  "holucdnew" varchar(30) NOT NULL default '',
  "holentddt" date  default NULL,
  "holenttime" time NOT NULL default '00:00:00',
  "holucdame" varchar(30) NOT NULL default '',
  "holameddt" date  default NULL,
  "holametime" time NOT NULL default '00:00:00',
  "holotrate" DOUBLE PRECISION NOT NULL default '0.00',
  UNIQUE ("holsno")
);

-- a_holmast: 50 original source rows.
INSERT INTO "a_holmast" ("holsno","holddt","holtypsno","holucdnew","holentddt","holenttime","holucdame","holameddt","holametime","holotrate") VALUES
(1,E'2010-02-02',12,E'2000',E'2010-03-01',E'18:48:32',E'2000',E'2010-03-01',E'19:04:19',0.00),
(2,E'2010-02-12',9,E'2000',E'2010-03-01',E'18:49:00',E'2000',E'2012-03-22',E'11:12:47',1.50),
(3,E'2010-01-20',9,E'2000',E'2010-03-03',E'15:49:52',E'',NULL,E'00:00:00',0.00),
(4,E'2010-01-16',9,E'2000',E'2010-03-03',E'15:50:11',E'2000',E'2012-03-22',E'11:12:13',0.00),
(5,E'2010-02-04',12,E'2000',E'2010-03-05',E'11:23:07',E'hrd',E'2013-02-22',E'09:28:06',1.50),
(7,E'2012-03-21',9,E'2000',E'2012-03-22',E'12:04:14',E'',NULL,E'00:00:00',2.00),
(8,E'2012-03-03',43,E'2000',E'2012-04-19',E'12:08:03',E'',NULL,E'00:00:00',1.50),
(9,E'2012-03-04',44,E'2000',E'2012-04-19',E'12:08:19',E'',NULL,E'00:00:00',1.50),
(10,E'2012-03-07',8,E'2000',E'2012-04-19',E'12:08:33',E'',NULL,E'00:00:00',1.50),
(11,E'2012-03-10',43,E'2000',E'2012-04-19',E'12:08:49',E'',NULL,E'00:00:00',1.50),
(12,E'2012-04-08',44,E'2000',E'2012-04-19',E'12:09:02',E'',NULL,E'00:00:00',1.50),
(13,E'2012-03-17',43,E'2000',E'2012-04-19',E'12:09:20',E'',NULL,E'00:00:00',1.50),
(14,E'2012-03-18',44,E'2000',E'2012-04-19',E'12:09:35',E'',NULL,E'00:00:00',1.50),
(15,E'2012-03-24',43,E'2000',E'2012-04-19',E'12:09:51',E'',NULL,E'00:00:00',1.50),
(16,E'2012-03-25',44,E'2000',E'2012-04-19',E'12:10:01',E'',NULL,E'00:00:00',1.50),
(17,E'2012-03-31',43,E'2000',E'2012-04-19',E'12:10:17',E'',NULL,E'00:00:00',1.50),
(18,E'2012-04-06',9,E'hrd',E'2012-04-26',E'12:13:04',E'',NULL,E'00:00:00',1.50),
(19,E'2012-04-12',9,E'hrd',E'2012-04-26',E'12:13:44',E'',NULL,E'00:00:00',1.50),
(20,E'2012-04-13',9,E'hrd',E'2012-04-26',E'12:14:01',E'',NULL,E'00:00:00',1.50),
(21,E'2012-04-01',44,E'hrd',E'2012-04-26',E'12:14:19',E'',NULL,E'00:00:00',1.50),
(22,E'2012-04-15',8,E'hrd',E'2012-04-26',E'12:14:59',E'nathasha',E'2023-05-03',E'16:06:56',1.50),
(23,E'2012-04-22',44,E'hrd',E'2012-04-26',E'12:15:14',E'',NULL,E'00:00:00',1.50),
(24,E'2012-04-29',44,E'hrd',E'2012-04-26',E'12:15:31',E'',NULL,E'00:00:00',1.50),
(25,E'2012-04-07',43,E'hrd',E'2012-04-26',E'12:16:10',E'',NULL,E'00:00:00',1.50),
(26,E'2012-04-14',9,E'hrd',E'2012-04-26',E'12:16:29',E'hrd',E'2012-05-09',E'15:45:18',1.50),
(27,E'2012-04-21',43,E'hrd',E'2012-04-26',E'12:16:46',E'',NULL,E'00:00:00',1.50),
(28,E'2012-04-28',43,E'hrd',E'2012-04-26',E'12:17:02',E'',NULL,E'00:00:00',1.50),
(29,E'2012-05-01',9,E'hrd',E'2012-05-03',E'13:43:27',E'',NULL,E'00:00:00',1.50),
(30,E'2012-06-05',8,E'hrd',E'2012-07-04',E'09:05:01',E'',NULL,E'00:00:00',1.50),
(31,E'2012-05-06',44,E'hrd',E'2012-07-04',E'09:05:36',E'',NULL,E'00:00:00',1.50),
(32,E'2012-06-12',43,E'hrd',E'2012-07-04',E'09:06:10',E'',NULL,E'00:00:00',1.50),
(33,E'2012-06-06',44,E'hrd',E'2012-07-04',E'09:11:00',E'',NULL,E'00:00:00',1.50),
(34,E'2012-06-13',44,E'hrd',E'2012-07-04',E'09:11:26',E'',NULL,E'00:00:00',1.50),
(35,E'2012-06-19',43,E'hrd',E'2012-07-04',E'09:11:57',E'',NULL,E'00:00:00',1.50),
(36,E'2012-06-20',44,E'hrd',E'2012-07-04',E'09:12:16',E'',NULL,E'00:00:00',1.50),
(37,E'2012-06-26',43,E'hrd',E'2012-07-04',E'09:12:42',E'',NULL,E'00:00:00',1.50),
(38,E'2012-06-27',44,E'hrd',E'2012-07-04',E'09:13:02',E'',NULL,E'00:00:00',1.50),
(39,E'2012-09-01',43,E'hrd',E'2012-10-03',E'09:56:15',E'',NULL,E'00:00:00',1.50),
(40,E'2012-09-02',44,E'hrd',E'2012-10-03',E'09:56:45',E'',NULL,E'00:00:00',1.50),
(41,E'2012-09-08',43,E'hrd',E'2012-10-03',E'09:57:10',E'',NULL,E'00:00:00',1.50),
(42,E'2012-09-09',44,E'hrd',E'2012-10-03',E'09:57:31',E'',NULL,E'00:00:00',1.50),
(43,E'2012-09-15',43,E'hrd',E'2012-10-03',E'09:58:02',E'',NULL,E'00:00:00',1.50),
(44,E'2012-09-16',44,E'hrd',E'2012-10-03',E'09:58:24',E'',NULL,E'00:00:00',1.50),
(45,E'2012-09-22',43,E'hrd',E'2012-10-03',E'09:58:42',E'',NULL,E'00:00:00',1.50),
(46,E'2012-09-23',44,E'hrd',E'2012-10-03',E'09:58:57',E'',NULL,E'00:00:00',1.50),
(47,E'2012-09-29',8,E'hrd',E'2012-10-03',E'09:59:48',E'',NULL,E'00:00:00',1.50),
(48,E'2012-09-30',44,E'hrd',E'2012-10-03',E'10:00:09',E'',NULL,E'00:00:00',1.50),
(49,E'2012-10-06',43,E'hrd',E'2012-10-24',E'13:03:14',E'',NULL,E'00:00:00',1.50),
(50,E'2012-10-07',44,E'hrd',E'2012-10-24',E'13:03:43',E'',NULL,E'00:00:00',1.50),
(51,E'2012-10-13',43,E'hrd',E'2012-10-24',E'13:04:15',E'',NULL,E'00:00:00',1.50)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_holmast', 'holsno'),
  GREATEST(COALESCE(MAX("holsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_holmast_holsno_seq'), 1)),
  MAX("holsno") IS NOT NULL) FROM "a_holmast";

CREATE TABLE IF NOT EXISTS "a_incwormast" (
  "incworsno" SERIAL,
  "incworyear" INTEGER NOT NULL default '0',
  "incwormon" char(2) NOT NULL default '0',
  "incworlocsno" INTEGER NOT NULL default '0',
  "incwordepsno" INTEGER NOT NULL default '0',
  "incworucdnew" varchar(30) NOT NULL default '',
  "incworentddt" date  default NULL,
  "incworenttime" INTEGER NOT NULL default '0',
  "incworucdame" varchar(30) NOT NULL default '',
  "incworameddt" date  default NULL,
  "incworametime" time NOT NULL default '00:00:00',
  "incworkdays" DOUBLE PRECISION NOT NULL default '0.00',
  PRIMARY KEY  ("incworyear","incwormon","incworlocsno","incwordepsno"),
  UNIQUE ("incworsno")
);

-- a_incwormast: 50 original source rows.
INSERT INTO "a_incwormast" ("incworsno","incworyear","incwormon","incworlocsno","incwordepsno","incworucdnew","incworentddt","incworenttime","incworucdame","incworameddt","incworametime","incworkdays") VALUES
(1,2012,E'09',1,1,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(2,2012,E'09',1,16,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(3,2012,E'09',1,23,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(4,2012,E'09',1,22,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(5,2012,E'09',1,28,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(6,2012,E'09',1,21,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(7,2012,E'09',1,17,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(8,2012,E'09',1,9,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(9,2012,E'09',1,40,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(10,2012,E'09',1,37,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(11,2012,E'09',1,15,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(12,2012,E'09',1,14,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(13,2012,E'09',1,24,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(14,2012,E'09',1,18,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(15,2012,E'09',1,5,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(16,2012,E'09',1,13,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(17,2012,E'09',1,25,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(18,2012,E'09',1,27,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(19,2012,E'09',1,34,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(20,2012,E'09',1,6,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(21,2012,E'09',1,32,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(22,2012,E'09',1,30,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(23,2012,E'09',1,3,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(24,2012,E'09',1,7,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(25,2012,E'09',1,35,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(26,2012,E'09',1,10,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(27,2012,E'09',1,12,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(28,2012,E'09',1,2,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(29,2012,E'09',1,33,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(30,2012,E'09',1,39,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(31,2012,E'09',1,19,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(32,2012,E'09',1,31,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(33,2012,E'09',1,38,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(34,2012,E'09',1,26,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(35,2012,E'09',1,4,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(36,2012,E'09',1,20,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(37,2012,E'09',1,11,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(38,2012,E'09',1,8,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(39,2012,E'09',1,29,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(40,2012,E'09',1,36,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(41,2012,E'09',4,1,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(42,2012,E'09',4,16,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(43,2012,E'09',4,23,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(44,2012,E'09',4,22,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(45,2012,E'09',4,28,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(46,2012,E'09',4,21,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(47,2012,E'09',4,17,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(48,2012,E'09',4,9,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(49,2012,E'09',4,40,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00),
(50,2012,E'09',4,37,E'hrd',E'2012-10-09',10,E'',NULL,E'00:00:00',24.00)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_incwormast', 'incworsno'),
  GREATEST(COALESCE(MAX("incworsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_incwormast_incworsno_seq'), 1)),
  MAX("incworsno") IS NOT NULL) FROM "a_incwormast";

CREATE TABLE IF NOT EXISTS "a_levtran" (
  "levsno" SERIAL,
  "levddt" date  default NULL,
  "levempsno" INTEGER NOT NULL default '0',
  "leaveab" DOUBLE PRECISION NOT NULL default '0.00',
  "leavean" DOUBLE PRECISION NOT NULL default '0.00',
  "leaveca" DOUBLE PRECISION NOT NULL default '0.00',
  "leavell" DOUBLE PRECISION NOT NULL default '0.00',
  "leavemed" DOUBLE PRECISION NOT NULL default '0.00',
  "leaveadt" DOUBLE PRECISION NOT NULL default '0.00',
  "leavespe" DOUBLE PRECISION NOT NULL default '0.00',
  "leavevst" DOUBLE PRECISION NOT NULL default '0.00',
  "leavehfd" DOUBLE PRECISION NOT NULL default '0.00',
  "leavenp" DOUBLE PRECISION NOT NULL default '0.00',
  "leaveshl" DOUBLE PRECISION NOT NULL default '0.00',
  "levucdnew" varchar(40) NOT NULL default '',
  "leventddt" date  default NULL,
  "leventtime" time NOT NULL default '00:00:00',
  "levtrf" char(2) NOT NULL default '',
  "levyear" varchar(4) NOT NULL default '',
  "levdelflg" char(1) NOT NULL default '',
  "levdelucd" varchar(40) NOT NULL default '',
  "delddt" date  default NULL,
  "deltime" time NOT NULL default '00:00:00',
  "levtrfpay" char(1) NOT NULL default '',
  UNIQUE ("levsno")
);

CREATE INDEX IF NOT EXISTS "a_levtran_idx_a_levtran_levddt_levempsno" ON "a_levtran" ("levddt","levempsno");

-- a_levtran: 50 original source rows.
INSERT INTO "a_levtran" ("levsno","levddt","levempsno","leaveab","leavean","leaveca","leavell","leavemed","leaveadt","leavespe","leavevst","leavehfd","leavenp","leaveshl","levucdnew","leventddt","leventtime","levtrf","levyear","levdelflg","levdelucd","delddt","deltime","levtrfpay") VALUES
(1,E'2012-09-01',181,0.00,0.00,0.00,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(2,E'2012-09-01',374,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:34:44',E''),
(3,E'2012-09-01',381,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E''),
(4,E'2012-09-01',385,0.00,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'16:34:22',E''),
(5,E'2012-09-01',404,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:34:50',E''),
(6,E'2012-09-01',406,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:34:56',E''),
(7,E'2012-09-01',409,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:35:02',E'Y'),
(8,E'2012-09-01',427,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(9,E'2012-09-01',770,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:38:21',E'Y'),
(10,E'2012-09-01',1008,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:17',E''),
(11,E'2012-09-01',1024,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:35:10',E'Y'),
(12,E'2012-09-01',1051,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:23',E'Y'),
(13,E'2012-09-01',1058,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(14,E'2012-09-01',1059,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(15,E'2012-09-01',1067,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:31',E'Y'),
(16,E'2012-09-01',1070,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:38',E'Y'),
(17,E'2012-09-01',1087,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(18,E'2012-09-01',1088,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:46',E''),
(19,E'2012-09-01',1089,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:52',E''),
(20,E'2012-09-01',1095,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:58',E''),
(21,E'2012-09-01',1128,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:36:01',E'Y'),
(22,E'2012-09-01',1148,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:37:07',E'Y'),
(23,E'2012-09-01',1149,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:36:59',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:37:13',E'Y'),
(24,E'2012-09-01',440,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'16:44:36',E'Y'),
(25,E'2012-09-01',471,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(26,E'2012-09-01',502,0.00,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E''),
(27,E'2012-09-01',559,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(28,E'2012-09-01',562,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E''),
(29,E'2012-09-01',564,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(30,E'2012-09-01',579,0.00,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'11:40:24',E'y',E'2012',E'',E'',NULL,E'00:00:00',E''),
(31,E'2012-09-03',181,0.00,0.00,0.00,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(32,E'2012-09-03',325,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(33,E'2012-09-03',347,0.00,1.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:04',E''),
(34,E'2012-09-03',381,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E''),
(35,E'2012-09-03',382,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(36,E'2012-09-03',392,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(37,E'2012-09-03',404,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'16:46:10',E''),
(38,E'2012-09-03',409,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'16:46:19',E'Y'),
(39,E'2012-09-03',1008,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:18',E''),
(40,E'2012-09-03',1024,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'',E'',NULL,E'00:00:00',E'Y'),
(41,E'2012-09-03',1051,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:24',E'Y'),
(42,E'2012-09-03',1059,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:30',E'Y'),
(43,E'2012-09-03',1067,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:35',E'Y'),
(44,E'2012-09-03',1070,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:41',E'Y'),
(45,E'2012-09-03',1092,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:47',E''),
(46,E'2012-09-03',1095,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:52',E''),
(47,E'2012-09-03',1121,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:39:59',E''),
(48,E'2012-09-03',1128,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'16:46:28',E'Y'),
(49,E'2012-09-03',1149,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:40:04',E'Y'),
(50,E'2012-09-03',1150,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,1.00,0.00,E'THEJANI',E'2012-10-03',E'12:00:02',E'y',E'2012',E'D',E'THEJANI',E'2012-10-04',E'18:40:13',E'')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_levtran', 'levsno'),
  GREATEST(COALESCE(MAX("levsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_levtran_levsno_seq'), 1)),
  MAX("levsno") IS NOT NULL) FROM "a_levtran";

CREATE TABLE IF NOT EXISTS "a_logmast" (
  "logsno" SERIAL,
  "logucd" varchar(30) default NULL,
  "logddt" date default NULL,
  "logtime" time default NULL,
  "logprgnam" varchar(20) default NULL,
  "logaction" varchar(20) default NULL,
  "logdes" varchar(255) default NULL,
  UNIQUE ("logsno")
);

-- No historical log rows are seeded for this application.

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_logmast', 'logsno'),
  GREATEST(COALESCE(MAX("logsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_logmast_logsno_seq'), 1)),
  MAX("logsno") IS NOT NULL) FROM "a_logmast";

CREATE TABLE IF NOT EXISTS "a_nigtran" (
  "nigsno" SERIAL,
  "nigempsno" INTEGER NOT NULL default '0',
  "nigddt" date  default NULL,
  "nigcoun" INTEGER NOT NULL default '0',
  "nigtrfpay" char(2) NOT NULL default '',
  UNIQUE ("nigsno")
);

-- a_nigtran: 50 original source rows.
INSERT INTO "a_nigtran" ("nigsno","nigempsno","nigddt","nigcoun","nigtrfpay") VALUES
(1,128,E'2012-09-04',1,E'Y'),
(2,137,E'2012-09-04',1,E'Y'),
(3,146,E'2012-09-04',1,E'Y'),
(4,150,E'2012-09-04',1,E'Y'),
(5,151,E'2012-09-04',1,E'Y'),
(6,168,E'2012-09-04',1,E'Y'),
(7,171,E'2012-09-04',1,E'Y'),
(8,191,E'2012-09-04',1,E'Y'),
(9,198,E'2012-09-04',1,E'Y'),
(10,202,E'2012-09-04',1,E'Y'),
(11,208,E'2012-09-04',1,E'Y'),
(12,249,E'2012-09-04',1,E'Y'),
(13,287,E'2012-09-04',1,E'Y'),
(14,305,E'2012-09-04',1,E'Y'),
(15,307,E'2012-09-04',1,E'Y'),
(16,311,E'2012-09-04',1,E'Y'),
(17,314,E'2012-09-04',1,E'Y'),
(18,315,E'2012-09-04',1,E'Y'),
(19,336,E'2012-09-04',1,E'Y'),
(20,338,E'2012-09-04',1,E'Y'),
(21,347,E'2012-09-04',1,E'Y'),
(22,374,E'2012-09-04',1,E'Y'),
(23,410,E'2012-09-04',1,E'Y'),
(24,414,E'2012-09-04',1,E'Y'),
(25,700,E'2012-09-04',1,E'Y'),
(26,702,E'2012-09-04',1,E'Y'),
(27,976,E'2012-09-04',1,E'Y'),
(28,458,E'2012-09-04',1,E'Y'),
(29,459,E'2012-09-04',1,E'Y'),
(30,479,E'2012-09-04',1,E'Y'),
(31,502,E'2012-09-04',1,E'Y'),
(32,134,E'2012-09-04',1,E'Y'),
(33,222,E'2012-09-04',1,E'Y'),
(34,977,E'2012-09-04',1,E'Y'),
(35,1085,E'2012-09-04',1,E'Y'),
(36,134,E'2012-09-05',1,E'Y'),
(37,137,E'2012-09-05',1,E'Y'),
(38,146,E'2012-09-05',1,E'Y'),
(39,150,E'2012-09-05',1,E'Y'),
(40,151,E'2012-09-05',1,E'Y'),
(41,155,E'2012-09-05',1,E'Y'),
(42,168,E'2012-09-05',1,E'Y'),
(43,171,E'2012-09-05',1,E'Y'),
(44,191,E'2012-09-05',1,E'Y'),
(45,208,E'2012-09-05',1,E'Y'),
(46,273,E'2012-09-05',1,E'Y'),
(47,287,E'2012-09-05',1,E'Y'),
(48,295,E'2012-09-05',1,E'Y'),
(49,305,E'2012-09-05',1,E'Y'),
(50,307,E'2012-09-05',1,E'Y')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_nigtran', 'nigsno'),
  GREATEST(COALESCE(MAX("nigsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_nigtran_nigsno_seq'), 1)),
  MAX("nigsno") IS NOT NULL) FROM "a_nigtran";

CREATE TABLE IF NOT EXISTS "a_sysmast" (
  "syssno" SERIAL,
  "sysrtp" INTEGER NOT NULL default '0',
  "sysrno" varchar(10) NOT NULL default '',
  "sysdes" varchar(40) NOT NULL default '',
  "sysdes1" varchar(40) default NULL,
  "sysdes2" varchar(30) default NULL,
  "syscomsno" INTEGER default NULL,
  "sysucdnew" varchar(30) default NULL,
  "sysentddt" date default NULL,
  "sysenttime" time default NULL,
  "sysucdame" varchar(30) default NULL,
  "sysameddt" date default NULL,
  "sysametime" time default NULL,
  PRIMARY KEY  ("sysrtp","sysrno"),
  UNIQUE ("syssno")
);

-- a_sysmast: 50 original source rows.
INSERT INTO "a_sysmast" ("syssno","sysrtp","sysrno","sysdes","sysdes1","sysdes2","syscomsno","sysucdnew","sysentddt","sysenttime","sysucdame","sysameddt","sysametime") VALUES
(1,1,E'1',E'Ab Sent',E'Leave type',NULL,1,E'2000',E'2010-02-26',E'19:38:57',E'2000',E'2012-03-06',E'18:46:19'),
(2,1,E'2',E'Annual',E'Leave type',NULL,1,E'2000',E'2010-02-26',E'19:39:08',E'2000',E'2012-03-06',E'18:46:42'),
(3,1,E'3',E'Casual',E'Leave type',NULL,1,E'2000',E'2010-02-26',E'19:39:17',E'2000',E'2012-03-06',E'18:46:52'),
(4,1,E'4',E'Lieu Leave',E'Leave type',NULL,1,E'2000',E'2010-02-26',E'19:39:27',E'2000',E'2012-03-06',E'18:47:20'),
(5,1,E'5',E'Nopay',E'Leave type',NULL,1,E'2000',E'2010-02-26',E'19:39:36',E'2000',E'2012-03-06',E'18:47:34'),
(6,2,E'1',E'1',E'Shift 1',NULL,1,E'2000',E'2010-02-26',E'19:41:31',E'2000',E'2010-02-26',E'19:46:16'),
(7,2,E'2',E'2',E'Shift 2',NULL,1,E'2000',E'2010-02-26',E'19:41:51',E'2000',E'2010-02-26',E'19:46:21'),
(8,3,E'1',E'Poya Day',E'Holiday  type',NULL,1,E'2000',E'2010-03-01',E'18:50:53',E'2000',E'2012-03-22',E'10:48:41'),
(9,3,E'2',E'Mercantile Holiday day',E'Holiday  type',NULL,1,E'2000',E'2010-03-01',E'18:51:09',E'2000',E'2012-03-22',E'10:49:34'),
(10,3,E'3',E'Satatutory leave',E'Holiday type',NULL,1,E'2000',E'2010-03-01',E'18:51:55',E'2000',E'2012-03-22',E'10:49:51'),
(11,3,E'4',E'Public Holiday',E'Holiday  type',NULL,1,E'2000',E'2010-03-01',E'18:52:17',E'2000',E'2012-03-22',E'10:50:13'),
(12,3,E'5',E'Public and Bank Holiday',E'Holiday type',NULL,1,E'2000',E'2010-03-01',E'18:52:35',E'2000',E'2012-03-22',E'10:50:26'),
(13,65,E'1',E'7',E'Workers annual leave',NULL,1,E'2000',E'2010-03-01',E'18:59:59',NULL,NULL,NULL),
(14,65,E'2',E'10',E'Workers medical leave',NULL,1,E'2000',E'2010-03-01',E'19:00:13',NULL,NULL,NULL),
(15,65,E'3',E'10',E'Workers casual leave',NULL,1,E'2000',E'2010-03-01',E'19:01:19',NULL,NULL,NULL),
(16,65,E'4',E'7',E'Staff annual leave',NULL,1,E'2000',E'2010-03-01',E'19:01:46',NULL,NULL,NULL),
(17,65,E'5',E'10',E'Staff medical leave',NULL,1,E'2000',E'2010-03-01',E'19:02:04',NULL,NULL,NULL),
(18,65,E'6',E'10',E'Staff casual leave',NULL,1,E'2000',E'2010-03-01',E'19:02:27',NULL,NULL,NULL),
(19,1,E'6',E'Medical',E'Leave type',NULL,1,E'2000',E'2010-03-02',E'17:26:24',E'2000',E'2012-03-06',E'18:47:57'),
(20,200,E'1',E'Casual',E'',NULL,1,E'2000',E'2010-03-02',E'18:55:27',NULL,NULL,NULL),
(21,200,E'2',E'Permanent',E'',NULL,1,E'2000',E'2010-03-02',E'18:57:10',NULL,NULL,NULL),
(22,19,E'01',E'JAN',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(23,19,E'02',E'FEB',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(24,19,E'03',E'MAR',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(25,19,E'04',E'APR',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(26,19,E'05',E'MAY',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(27,19,E'06',E'JUN',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(28,19,E'07',E'JUL',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(29,19,E'08',E'AUG',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(30,19,E'09',E'SEP',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(31,19,E'10',E'OCT',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(32,19,E'11',E'NOV',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(33,19,E'12',E'DEC',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(34,10,E'01',E'15',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(35,26,E'01',E'M',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(36,9,E'01',E'9',NULL,E'',1,NULL,NULL,NULL,NULL,NULL,NULL),
(37,201,E'1',E'Rabukkana',E'Print Mac',NULL,1,E'2000',E'2012-03-19',E'11:44:08',NULL,NULL,NULL),
(38,201,E'2',E'Rabukkana',E'Print Mac',NULL,1,E'2000',E'2012-03-19',E'11:44:18',NULL,NULL,NULL),
(39,201,E'3',E'Nawala',E'',NULL,1,E'2000',E'2012-03-19',E'11:44:39',NULL,NULL,NULL),
(40,201,E'4',E'Nawala',E'',NULL,1,E'2000',E'2012-03-19',E'11:44:52',NULL,NULL,NULL),
(41,202,E'1',E'Rabukkana',E'',NULL,1,E'2000',E'2012-03-20',E'09:27:52',NULL,NULL,NULL),
(42,202,E'2',E'Nawala',E'',NULL,1,E'2000',E'2012-03-20',E'09:28:00',NULL,NULL,NULL),
(43,3,E'6',E'Sat',E'Holiday type',NULL,1,E'2000',E'2012-03-06',E'10:12:45',E'2000',E'2012-03-06',E'10:13:58'),
(44,3,E'7',E'Sun',E'Holiday type',NULL,1,E'2000',E'2012-03-06',E'10:13:01',E'2000',E'2012-03-06',E'10:14:06'),
(45,1,E'7',E'Aditional Holiday',E'Leave type',NULL,1,E'2000',E'2012-03-06',E'18:48:35',NULL,NULL,NULL),
(46,1,E'8',E'Special',E'Leave type',NULL,1,E'2000',E'2012-03-06',E'18:48:54',NULL,NULL,NULL),
(47,1,E'9',E'visits',E'Leave type',NULL,1,E'2000',E'2012-03-06',E'18:49:38',NULL,NULL,NULL),
(48,1,E'10',E'Short leave',E'Leave type',NULL,1,E'2000',E'2012-03-06',E'18:53:31',NULL,NULL,NULL),
(49,1,E'11',E'Half Day',E'Leave type',NULL,1,E'2000',E'2012-03-06',E'18:53:53',NULL,NULL,NULL),
(50,33,E'1',E'MASTER FILE',E'',NULL,0,E'2000',E'2012-10-05',E'10:08:56',NULL,NULL,NULL)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_sysmast', 'syssno'),
  GREATEST(COALESCE(MAX("syssno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_sysmast_syssno_seq'), 1)),
  MAX("syssno") IS NOT NULL) FROM "a_sysmast";

CREATE TABLE IF NOT EXISTS "a_wormast" (
  "worsno" SERIAL,
  "woryear" INTEGER NOT NULL default '0',
  "wormon" char(2) NOT NULL default '0',
  "worlocsno" INTEGER NOT NULL default '0',
  "wordepsno" INTEGER NOT NULL default '0',
  "worucdnew" varchar(30) NOT NULL default '',
  "worentddt" date  default NULL,
  "worenttime" INTEGER NOT NULL default '0',
  "worucdame" varchar(30) NOT NULL default '',
  "worameddt" date  default NULL,
  "worametime" time NOT NULL default '00:00:00',
  "workdays" DOUBLE PRECISION NOT NULL default '0.00',
  PRIMARY KEY  ("woryear","wormon","worlocsno","wordepsno"),
  UNIQUE ("worsno")
);

-- a_wormast: 50 original source rows.
INSERT INTO "a_wormast" ("worsno","woryear","wormon","worlocsno","wordepsno","worucdnew","worentddt","worenttime","worucdame","worameddt","worametime","workdays") VALUES
(2,2012,E'04',1,3,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(3,2012,E'04',1,7,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(4,2012,E'04',1,9,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(5,2012,E'04',1,5,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(6,2012,E'04',1,34,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(7,2012,E'04',1,6,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(8,2012,E'04',1,10,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(9,2012,E'04',1,12,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(10,2012,E'04',1,2,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(11,2012,E'04',1,4,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(12,2012,E'04',1,11,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(13,2012,E'04',1,29,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(14,2012,E'04',4,3,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(15,2012,E'04',4,29,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(16,2012,E'04',4,11,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(17,2012,E'04',4,4,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(18,2012,E'04',4,2,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(19,2012,E'04',4,12,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(20,2012,E'04',4,10,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(21,2012,E'04',4,6,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(22,2012,E'04',4,7,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(23,2012,E'04',4,9,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(24,2012,E'04',4,5,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(25,2012,E'04',4,34,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(26,2012,E'04',4,13,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(27,2012,E'04',3,7,E'hrd',E'2012-05-07',10,E'',NULL,E'00:00:00',9.99),
(28,2012,E'04',3,32,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(29,2012,E'04',3,35,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(30,2012,E'04',3,28,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(31,2012,E'04',3,27,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(32,2012,E'04',3,30,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(33,2012,E'04',3,31,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(34,2012,E'04',3,33,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(35,2012,E'04',3,11,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(36,2012,E'04',3,29,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(37,2012,E'04',3,36,E'hrd',E'2012-05-07',11,E'',NULL,E'00:00:00',9.99),
(38,2012,E'04',5,26,E'2000',E'2012-05-07',12,E'2000',E'2012-05-11',E'10:14:10',9.99),
(39,2012,E'04',1,37,E'2000',E'2012-05-11',10,E'',NULL,E'00:00:00',9.99),
(40,2012,E'04',1,35,E'2000',E'2012-05-11',10,E'',NULL,E'00:00:00',9.99),
(41,2012,E'04',1,36,E'2000',E'2012-05-11',10,E'',NULL,E'00:00:00',9.99),
(42,2012,E'04',5,1,E'2000',E'2012-05-11',10,E'2000',E'2012-05-11',E'10:13:41',9.99),
(43,2012,E'04',4,39,E'hrd',E'2012-05-18',12,E'',NULL,E'00:00:00',9.99),
(44,2012,E'05',1,35,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(45,2012,E'05',1,36,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(46,2012,E'05',1,37,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(47,2012,E'05',1,4,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(48,2012,E'05',1,2,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(81,2012,E'05',1,12,E'hrd',E'2012-06-01',12,E'',NULL,E'00:00:00',9.99),
(50,2012,E'05',1,10,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99),
(51,2012,E'05',4,6,E'hrd',E'2012-05-31',16,E'',NULL,E'00:00:00',9.99)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_wormast', 'worsno'),
  GREATEST(COALESCE(MAX("worsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_wormast_worsno_seq'), 1)),
  MAX("worsno") IS NOT NULL) FROM "a_wormast";

CREATE TABLE IF NOT EXISTS "a_wosmast" (
  "wossno" SERIAL,
  "wosyear" INTEGER NOT NULL default '0',
  "wosmon" INTEGER NOT NULL default '0',
  "wossecsno" INTEGER NOT NULL default '0',
  "wosucdnew" varchar(30) NOT NULL default '',
  "wosentddt" date  default NULL,
  "wosenttime" time NOT NULL default '00:00:00',
  "wosucdame" varchar(30) NOT NULL default '',
  "wosameddt" date  default NULL,
  "wosametime" time NOT NULL default '00:00:00',
  "woswkdays" DOUBLE PRECISION NOT NULL default '0.00',
  PRIMARY KEY  ("wosyear","wosmon","wossecsno"),
  UNIQUE ("wossno")
);

-- a_wosmast: 1 original source rows.
INSERT INTO "a_wosmast" ("wossno","wosyear","wosmon","wossecsno","wosucdnew","wosentddt","wosenttime","wosucdame","wosameddt","wosametime","woswkdays") VALUES
(1,2024,8,593,E'2000',E'2024-10-29',E'07:37:15',E'',NULL,E'00:00:00',29.00)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('a_wosmast', 'wossno'),
  GREATEST(COALESCE(MAX("wossno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'a_wosmast_wossno_seq'), 1)),
  MAX("wossno") IS NOT NULL) FROM "a_wosmast";

CREATE TABLE IF NOT EXISTS "bookings" (
  "id" SERIAL,
  "id_item" INTEGER NOT NULL default '0',
  "the_date" date  default NULL,
  "id_state" INTEGER NOT NULL default '0',
  "id_booking" INTEGER NOT NULL default '0',
  PRIMARY KEY  ("id")
);

CREATE INDEX IF NOT EXISTS "bookings_id_item" ON "bookings" ("id_item");
CREATE INDEX IF NOT EXISTS "bookings_id_state" ON "bookings" ("id_state");

-- bookings: 2 original source rows.
INSERT INTO "bookings" ("id","id_item","the_date","id_state","id_booking") VALUES
(1,1,E'2013-10-18',1,0),
(2,1,E'2013-10-19',2,0)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings";

CREATE TABLE IF NOT EXISTS "bookings_admin_users" (
  "id" SERIAL,
  "level" INTEGER NOT NULL default '2',
  "username" varchar(20) NOT NULL default '',
  "password" varchar(32) NOT NULL default '',
  "state" INTEGER NOT NULL default '1',
  "date_visit" TIMESTAMP  default NULL,
  "visits" INTEGER NOT NULL default '0',
  PRIMARY KEY  ("id")
);

-- bookings_admin_users: 1 original source rows.
INSERT INTO "bookings_admin_users" ("id","level","username","password","state","date_visit","visits") VALUES
(1,1,E'admin',E'fe01ce2a7fbac8fafaed7c982a04e229',1,E'2013-10-17 15:08:40',4)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings_admin_users', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_admin_users_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings_admin_users";

CREATE TABLE IF NOT EXISTS "bookings_config" (
  "id" SERIAL,
  "title" varchar(255) NOT NULL default '',
  "num_months" INTEGER NOT NULL default '3',
  "default_lang" varchar(6) NOT NULL default 'en',
  "theme" varchar(50) NOT NULL default 'default',
  "start_day" TEXT CHECK ("start_day" IN ('mon','sun')) NOT NULL default 'sun',
  "date_format" TEXT CHECK ("date_format" IN ('us','eu')) NOT NULL default 'eu',
  "click_past_dates" TEXT CHECK ("click_past_dates" IN ('on','off')) NOT NULL default 'off',
  "cal_url" varchar(255) NOT NULL default '',
  "local_path" varchar(255) NOT NULL default '/calendar',
  "version" varchar(10) NOT NULL DEFAULT '',
  PRIMARY KEY  ("id")
);

-- bookings_config: 1 original source rows.
INSERT INTO "bookings_config" ("id","title","num_months","default_lang","theme","start_day","date_format","click_past_dates","cal_url","local_path","version") VALUES
(1,E'Availability Calendar',1,E'en',E'default',E'mon',E'eu',E'off',E'/calender',E'/calendar',E'v3.03.07')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings_config', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_config_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings_config";

CREATE TABLE IF NOT EXISTS "bookings_items" (
  "id" SERIAL,
  "id_user" INTEGER NOT NULL default '1',
  "id_ref_external" INTEGER NOT NULL,
  "desc_en" varchar(100) NOT NULL default '',
  "desc_es" varchar(100) NOT NULL default '',
  "list_order" INTEGER NOT NULL default '0',
  "state" INTEGER NOT NULL default '1',
  PRIMARY KEY  ("id")
);

CREATE INDEX IF NOT EXISTS "bookings_items_id_user" ON "bookings_items" ("id_user");
CREATE INDEX IF NOT EXISTS "bookings_items_id_ref_external" ON "bookings_items" ("id_ref_external");

-- bookings_items: 1 original source rows.
INSERT INTO "bookings_items" ("id","id_user","id_ref_external","desc_en","desc_es","list_order","state") VALUES
(1,1,0,E'Demo Item',E'Demo',1,1)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings_items', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_items_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings_items";

CREATE TABLE IF NOT EXISTS "bookings_last_update" (
  "id" SERIAL,
  "id_item" INTEGER NOT NULL default '0',
  "date_mod" TIMESTAMP  default NULL,
  PRIMARY KEY  ("id")
);

CREATE INDEX IF NOT EXISTS "bookings_last_update_id_item" ON "bookings_last_update" ("id_item");

-- bookings_last_update: 1 original source rows.
INSERT INTO "bookings_last_update" ("id","id_item","date_mod") VALUES
(1,1,E'2013-10-17 13:52:15')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings_last_update', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_last_update_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings_last_update";

CREATE TABLE IF NOT EXISTS "bookings_states" (
  "id" SERIAL,
  "desc_en" varchar(100) NOT NULL default '',
  "desc_es" varchar(100) NOT NULL default '',
  "code" varchar(10) NOT NULL default '',
  "state" INTEGER NOT NULL default '1',
  "list_order" INTEGER NOT NULL default '0',
  "class" varchar(30) NOT NULL default '',
  "show_in_key" INTEGER NOT NULL default '1',
  PRIMARY KEY  ("id")
);

-- bookings_states: 6 original source rows.
INSERT INTO "bookings_states" ("id","desc_en","desc_es","code","state","list_order","class","show_in_key") VALUES
(1,E'Poya Day',E'Poya Day',E'b',1,0,E'booked_pr',1),
(2,E'MF Meeting',E'MF Meeting',E'b_am',1,1,E'booked_am',1),
(3,E'MBA Meeting',E'MBA Meeting',E'b_pm',1,2,E'booked_pm',1),
(4,E'MU Meeting',E'MU Meeting',E'pr',1,3,E'booked',1),
(5,E'Provisional am',E'Provisional am',E'pr_am',1,4,E'booked_pr_am',1),
(6,E'Provisional pm',E'Provisional pm',E'pr_pm',1,5,E'booked_pr_pm',1)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('bookings_states', 'id'),
  GREATEST(COALESCE(MAX("id"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'bookings_states_id_seq'), 1)),
  MAX("id") IS NOT NULL) FROM "bookings_states";

CREATE TABLE IF NOT EXISTS "p_depmast" (
  "depsno" SERIAL,
  "depdep" varchar(6) NOT NULL default '',
  "depdes" varchar(30) default NULL,
  "depscgpcn" DOUBLE PRECISION default NULL,
  "depvatpcn" DOUBLE PRECISION default NULL,
  "deprsvpcn" DOUBLE PRECISION default NULL,
  "depoutbilyn" char(1) default NULL,
  "depucdnew" varchar(30) default NULL,
  "depentddt" date default NULL,
  "depenttime" time default NULL,
  "depucdame" varchar(30) default NULL,
  "depameddt" date default NULL,
  "depametime" time default NULL,
  PRIMARY KEY  ("depdep"),
  UNIQUE ("depsno")
);

-- p_depmast: 47 original source rows.
INSERT INTO "p_depmast" ("depsno","depdep","depdes","depscgpcn","depvatpcn","deprsvpcn","depoutbilyn","depucdnew","depentddt","depenttime","depucdame","depameddt","depametime") VALUES
(1,E'Accoun',E'Accounts',0.00,0.00,0.00,E'',E'2000',E'2012-03-04',E'18:42:00',E'',E'2012-05-08',E'11:18:47'),
(2,E'NURSER',E'NURSERY STAFF',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(3,E'LABOUR',E'LABOURERS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(4,E'SECURI',E'SECURITY',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(5,E'DRIVER',E'DRIVERS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(6,E'HEAD O',E'HEAD OFFICE',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(7,E'MAINTE',E'MAINTENANCE',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(8,E'TEAM L',E'TEAM LEADER',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(9,E'CASUAL',E'CASUAL FIELD ASSISTANT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:03',NULL,NULL,NULL),
(10,E'MASON',E'MASON BASS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(11,E'STAFF',E'STAFF',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(12,E'MECHAN',E'MECHANIC',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(13,E'ELECTR',E'ELECTRICIAN',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(14,E'KITCHE',E'KITCHEN',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(15,E'CONTRA',E'CONTRACT SEQURITY',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:21',NULL,NULL,NULL),
(16,E'ADMINI',E'ADMINISTRATION',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(17,E'CAD TE',E'CAD TECHNISIONS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(18,E'DRAUGH',E'DRAUGHTSMAN  DPT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(19,E'QUANTI',E'QUANTITY SURVEYOR  DPT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(20,E'SITE W',E'SITE WORKS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(21,E'ASSOCI',E'ASSOCIATES',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(22,E'ARCHIT',E'ARCHITECT DPT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(23,E'ARCHI',E'ARCHI ASSISTANT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(24,E'DIRECT',E'DIRECTORS',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(25,E'ENGINE',E'ENGINEERS-SITE',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:32',NULL,NULL,NULL),
(26,E'SALES',E'SALES DEPARTMENT',NULL,NULL,NULL,NULL,E'2000',E'2012-03-19',E'10:15:40',NULL,NULL,NULL),
(27,E'FAS',E'Field Assistant',0.00,0.00,0.00,E'',E'',E'2012-03-20',E'10:50:48',NULL,NULL,NULL),
(28,E'ASM',E'ASSISTANT MANAGER',0.00,0.00,0.00,E'',E'',E'2012-03-20',E'11:06:47',NULL,NULL,NULL),
(29,E'TEM',E'TEMPARY',0.00,0.00,0.00,E'',E'',E'2012-03-20',E'15:56:47',NULL,NULL,NULL),
(30,E'LABSUP',E'LAB SUPERVISER',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'10:49:06',NULL,NULL,NULL),
(31,E'R&D',E'RESEARCH & DEVELOPMENT',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'12:23:48',NULL,NULL,NULL),
(32,E'LABASS',E'LAB ASSISTANT',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'12:26:15',NULL,NULL,NULL),
(33,E'PROD',E'PRODUCTION',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'12:40:30',NULL,NULL,NULL),
(34,E'GARDEN',E'SUPERVISER',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'12:53:22',NULL,NULL,NULL),
(35,E'MAN',E'MANAGER',0.00,0.00,0.00,E'',E'',E'2012-03-23',E'16:25:23',NULL,NULL,NULL),
(36,E'TEM -1',E'TEMPARY-1',0.00,0.00,0.00,E'',E'',E'2012-04-20',E'14:52:38',NULL,NULL,NULL),
(37,E'CON',E'CONTRACT',0.00,0.00,0.00,E'',E'',E'2012-05-03',E'16:56:24',NULL,NULL,NULL),
(38,E'SAASS',E'SALES ASSISTANT',0.00,0.00,0.00,E'',E'',E'2012-05-07',E'11:58:12',NULL,NULL,NULL),
(39,E'PRO',E'PRODUCTION MANAGER',0.00,0.00,0.00,E'',E'',E'2012-05-18',E'12:34:12',NULL,NULL,NULL),
(40,E'CHEMI',E'CHEMICAL SPRAYING',0.00,0.00,0.00,E'',E'',E'2012-09-04',E'12:53:14',NULL,NULL,NULL),
(41,E'DAPAID',E'DAILY PAID',0.00,0.00,0.00,E'',E'',E'2012-11-14',E'10:40:41',NULL,NULL,NULL),
(300,E'FIELD',E'FIELD',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(301,E'LAB',E'LAB',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(333,E'TRANSP',E'TRANSPORT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(334,E'STORES',E'STORES',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(335,E'PACKIN',E'PACKING',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(336,E'OFFASS',E'OFFICE ASSISTANT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_depmast', 'depsno'),
  GREATEST(COALESCE(MAX("depsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_depmast_depsno_seq'), 1)),
  MAX("depsno") IS NOT NULL) FROM "p_depmast";

CREATE TABLE IF NOT EXISTS "p_btxmast" (
  "btxsno" SERIAL,
  "btxtable" DOUBLE PRECISION NOT NULL default '0.00',
  "btxframt" DOUBLE PRECISION NOT NULL default '0.00',
  "btxtoamt" DOUBLE PRECISION NOT NULL default '0.00',
  "btxpcn" DOUBLE PRECISION NOT NULL default '0.00',
  "btxucdnew" varchar(40) NOT NULL default '',
  "btxentddt" date  default NULL,
  "btxenttime" time NOT NULL default '00:00:00',
  "btxucdame" varchar(40) NOT NULL default '',
  "btxameddt" date  default NULL,
  "btxametime" time NOT NULL default '00:00:00',
  UNIQUE ("btxsno")
);

-- p_btxmast: 50 original source rows.
INSERT INTO "p_btxmast" ("btxsno","btxtable","btxframt","btxtoamt","btxpcn","btxucdnew","btxentddt","btxenttime","btxucdame","btxameddt","btxametime") VALUES
(1144,0.50,0.00,26098.00,0.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1145,0.50,26099.00,26212.00,0.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1146,0.50,26213.00,26327.00,1.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1147,0.50,26328.00,26443.00,1.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1148,0.50,26444.00,26560.00,2.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1149,0.50,26561.00,26678.00,2.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1150,0.50,26679.00,26797.00,3.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1151,0.50,26798.00,26917.00,3.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1152,0.50,26918.00,27039.00,4.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1153,0.50,27040.00,27161.00,4.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1154,0.50,27162.00,60896.00,5.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1155,0.50,60897.00,61162.00,5.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1156,0.50,61163.00,61430.00,6.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1157,0.50,61431.00,61701.00,6.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1158,0.50,61702.00,61974.00,7.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1159,0.50,61975.00,62249.00,7.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1160,0.50,62250.00,62527.00,8.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1161,0.50,62528.00,62808.00,8.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1162,0.50,62809.00,63091.00,9.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1163,0.50,63092.00,63377.00,9.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1164,0.50,63378.00,94339.00,10.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1165,0.50,94340.00,94719.00,10.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1166,0.50,94720.00,95103.00,11.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1167,0.50,95104.00,95489.00,11.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1168,0.50,95490.00,95879.00,12.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1169,0.50,95880.00,96272.00,12.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1170,0.50,96273.00,96668.00,13.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1171,0.50,96669.00,97067.00,13.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1172,0.50,97068.00,97469.00,14.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1173,0.50,97470.00,97875.00,14.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1174,0.50,97876.00,126455.00,15.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1175,0.50,126456.00,126964.00,15.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1176,0.50,126965.00,127478.00,16.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1177,0.50,127479.00,127996.00,16.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1178,0.50,127997.00,128519.00,17.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1179,0.50,128520.00,129045.00,17.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1180,0.50,129046.00,129576.00,18.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1181,0.50,129577.00,130111.00,18.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1182,0.50,130112.00,130651.00,19.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1183,0.50,130652.00,131195.00,19.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1184,0.50,131196.00,166599.00,20.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1185,0.50,166600.00,167271.00,20.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1186,0.50,167272.00,167948.00,21.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1187,0.50,167949.00,168630.00,21.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1188,0.50,168631.00,169318.00,22.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1189,0.50,169319.00,170012.00,22.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1190,0.50,170013.00,170711.00,23.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1191,0.50,170712.00,171416.00,23.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1192,0.50,171417.00,172127.00,24.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(1193,0.50,172128.00,172844.00,24.50,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_btxmast', 'btxsno'),
  GREATEST(COALESCE(MAX("btxsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_btxmast_btxsno_seq'), 1)),
  MAX("btxsno") IS NOT NULL) FROM "p_btxmast";

CREATE TABLE IF NOT EXISTS "p_empmast" (
  "empsno" SERIAL,
  "empeno" INTEGER NOT NULL default '0',
  "empinital" varchar(20) NOT NULL default '',
  "empnam" varchar(80) default NULL,
  "empscgpcn" DOUBLE PRECISION NOT NULL default '0.00',
  "empcat" char(1) NOT NULL default '',
  "empdepsno" INTEGER  default '0',
  "emparesno" INTEGER  default '0',
  "empnopflg" char(1) NOT NULL default '',
  "empsal" DOUBLE PRECISION NOT NULL default '0.00',
  "empsala" DOUBLE PRECISION NOT NULL default '0.00',
  "empsalb" DOUBLE PRECISION NOT NULL default '0.00',
  "empbasisno" INTEGER  default '0',
  "empepfyn" char(1) NOT NULL default '',
  "emppasportno" varchar(15) NOT NULL DEFAULT '',
  "emppayeyn" varchar(1) NOT NULL DEFAULT '',
  "empmof" char(1) NOT NULL default '',
  "empidno" varchar(20) NOT NULL default '',
  "empjoin" date  default NULL,
  "empdesig" varchar(60) NOT NULL default '',
  "empdob" date  default NULL,
  "empleft" date  default NULL,
  "empcob" DOUBLE PRECISION NOT NULL default '0.00',
  "emptno" INTEGER NOT NULL default '0',
  "empprl" DOUBLE PRECISION NOT NULL default '0.00',
  "empactflg" char(1) default NULL,
  "empscgpts" INTEGER NOT NULL default '0',
  "empbnkacno" varchar(30) NOT NULL default '',
  "empbnkcode" varchar(20) NOT NULL default '',
  "empbnkbranch" varchar(20) NOT NULL default '',
  "empepfno" INTEGER NOT NULL default '0',
  "emptax" DOUBLE PRECISION NOT NULL default '0.00',
  "empgin" DOUBLE PRECISION NOT NULL default '0.00',
  "emptin" varchar(18) NOT NULL DEFAULT '',
  "emppostcode" varchar(12) NOT NULL DEFAULT '',
  "empcossno" INTEGER  default '0',
  "empsecsno" INTEGER  default '0',
  "empsts" char(1) NOT NULL default '',
  "empcasdays" INTEGER NOT NULL default '0',
  "empanudays" INTEGER NOT NULL default '0',
  "empmeddays" INTEGER NOT NULL default '0',
  "empssddt" date  default NULL,
  "empsdob" DOUBLE PRECISION NOT NULL default '0.00',
  "empswddt" date  default NULL,
  "empshddt" date  default NULL,
  "empbshob" DOUBLE PRECISION NOT NULL default '0.00',
  "empucdnew" varchar(30) default NULL,
  "empentddt" date default NULL,
  "empenttime" time default NULL,
  "empucdame" varchar(30) default NULL,
  "empameddt" date default NULL,
  "empametime" time default NULL,
  "empmapcode" INTEGER  default '0',
  "emplocsno" INTEGER  default '0',
  "empad1" varchar(40) NOT NULL default '',
  "empad2" varchar(40) NOT NULL default '',
  "empad3" varchar(40) NOT NULL default '',
  "empad4" varchar(40) NOT NULL default '',
  "empemail" varchar(40) NOT NULL default '',
  "empmrdtst" char(1) NOT NULL default '',
  "empbnkid" varchar(20) NOT NULL default '',
  "empotflg" char(1) NOT NULL default '',
  "empanual" varchar(4) NOT NULL default '',
  "empcasal" varchar(4) NOT NULL default '',
  "empleuleu" varchar(4) NOT NULL default '',
  "emptel" varchar(25) NOT NULL default '',
  "empattincflg" char(1) NOT NULL default '',
  "emplateflg" char(1) NOT NULL default '',
  "empnsatlflg" char(1) NOT NULL default '',
  "imgurl" varchar(100) default NULL,
  UNIQUE ("empsno")
);

-- p_empmast: 50 original source rows.
INSERT INTO "p_empmast" ("empsno","empeno","empinital","empnam","empscgpcn","empcat","empdepsno","emparesno","empnopflg","empsal","empsala","empsalb","empbasisno","empepfyn","emppasportno","emppayeyn","empmof","empidno","empjoin","empdesig","empdob","empleft","empcob","emptno","empprl","empactflg","empscgpts","empbnkacno","empbnkcode","empbnkbranch","empepfno","emptax","empgin","emptin","emppostcode","empcossno","empsecsno","empsts","empcasdays","empanudays","empmeddays","empssddt","empsdob","empswddt","empshddt","empbshob","empucdnew","empentddt","empenttime","empucdame","empameddt","empametime","empmapcode","emplocsno","empad1","empad2","empad3","empad4","empemail","empmrdtst","empbnkid","empotflg","empanual","empcasal","empleuleu","emptel","empattincflg","emplateflg","empnsatlflg","imgurl") VALUES
(1,1,E'',E'Mrs W.K.G. DIAS',0.00,E'W',1,42,E'N',28000.00,0.00,0.00,229,E'Y',E'',E'',E'M',E'736450151V',E'2004-03-01',E'PRODUCTION MANAGER ',E'1973-05-24',NULL,0.00,0,0.00,E'N',0,E'12100004845',E'\t\t\t',E'',1,0.00,0.00,E'',E'',0,570,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2023-09-07',E'18:53:42',3001,3,E'',E'',E'',E'',E'',E'',E'',E'N',E'',E'',E'',E'',E'',E'Y',E'',E''),
(2,2,E'',E'Miss H.A.S.N. HAPUARACHCHI',0.00,E'W',1,0,E'',10250.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     777991515',E'2004-03-01',E'LABORATORY SUPERVISOR',E'1977-10-25',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',2,0.00,0.00,E'',E'',0,571,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',2,3,E'NO. 82',E'GURUGAMA',E'KIRINDIWALA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(3,3,E'',E'Mr A.P. DAYANANDA',0.00,E'W',1,0,E'',11000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     713103357',E'2004-07-14',E'PRODUCTION EXECUTIVE',E'1971-11-05',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',4,0.00,0.00,E'',E'',0,572,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',4,3,E'NO.193',E'MAY FIELD WATTA',E'WALPITAMULLA',E'DEWOLAPOLA',E'',E'M',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(4,4,E'',E'Miss A.E. MUNASINGHE',0.00,E'W',1,0,E'',25000.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     798653300',E'2004-10-04',E'ASSISTANT MANAGER PRODUCTION',E'1979-12-30',NULL,0.00,0,0.00,E'N',0,E'8690036417',E'\r\n\t\t\t     7056',E'69',6,0.00,0.00,E'',E'',0,573,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',6,3,E'"SRIYANI"""',E'MUNASINGGODA',E'MAGGONA',E'',E'',E'M',E'COMBKIRI',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(5,5,E'',E'CARECLEEN MALANI',0.00,E'S',3,42,E'',19500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'787143253',E'2004-10-20',E'MANAGER-PRODUCT DEVELOPMENT      ',E'1978-08-01',NULL,0.00,0,0.00,E'N',0,E'',E'\t\t\t',E'',7,0.00,0.00,E'',E'',0,597,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2015-03-03',E'14:33:43',7,3,E'NO. 402 / 11B',E'BOGAHAWILLA ROAD',E'KOTTAWA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(6,6,E'W M S ',E'BANDA',0.00,E'S',26,42,E'Y',55000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'690722283V',E'1994-07-01',E'SALES ASSISTANT                      ',E'1969-03-12',NULL,0.40,0,0.00,E'Y',0,E'106001516496',E'7214',E'005',8,0.00,0.00,E'',E'',0,612,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2026-05-08',E'06:07:09',8,5,E'351/B ',E'Dippitigoda Rd',E'Kelaniya',E'',E'',E'M',E'',E'N',E'14',E'7',E'',E'0718547190',E'N',E'Y',E'',E''),
(7,7,E'',E'Miss B.D. RANDUNUGE',0.00,E'W',1,0,E'',7500.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2012-03-19',E'LAB ASSISTANT',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',10,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',10,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(8,8,E'',E'SHRIYANI CARECLEEN',0.00,E'S',1,42,E'',7750.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'711892583',NULL,E'LAB ASSISTANT   ',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\t\t\t',E'',11,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2015-03-03',E'14:33:51',11,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(9,9,E'',E'Mr E.D.S. RATHNASIRI',0.00,E'W',27,42,E'N',13050.00,0.00,0.00,228,E'N',E'',E'',E'M',E'832961701V',E'2005-02-08',E'FIELD ASSISTANT',E'1983-10-22',E'2012-05-17',0.03,0,0.00,E'N',0,E'',E'\t\t\t     7214',E'4',12,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'hrd',E'2012-07-09',E'09:11:35',12,3,E'AMBATHALLA',E'RAMBUKKANA',E'',E'',E'',E'S',E'NDB NUGEGO',E'N',E'',E'',E'',E'',E'',E'Y',E'',E''),
(10,10,E'',E'Miss H.P.D.L. HIRIYADENIYA',0.00,E'W',1,42,E'',12500.00,0.00,0.00,601,E'Y',E'',E'',E'F',E'805591706',E'2005-03-28',E'LABORATORY SUPERVISOR ',E'1980-02-28',NULL,0.00,0,0.00,E'N',0,E'',E'\t\t\t',E'',13,0.00,0.00,E'',E'',0,571,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2014-10-31',E'14:56:56',3013,3,E'20/33, 3rd Lane',E'Old Air Port Road',E'Nagoda',E'Kalutara',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(11,11,E'',E'Mr K.P.S. KARUNANAYAKE',0.00,E'W',1,0,E'',10500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     790860241',E'2005-04-18',E'PRODUCTION EXECUTIVE',E'1979-03-26',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',14,0.00,0.00,E'',E'',0,572,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',14,3,E'K.P.S.S. KARUNANAYAKE',E'NO. 130/1',E'KURIEKOTUWA',E'VEYANGODA',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(12,12,E'S M R P ',E'SENARATH',0.00,E'S',301,42,E'Y',64000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'685160749V',E'2005-04-25',E'AST MGR - PRODUCTION                    ',E'1968-01-16',E'2019-11-30',0.00,0,0.00,E'N',0,E'004111004852',E'7214',E'004',17,0.00,0.00,E'',E'',0,570,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2020-01-06',E'11:38:13',17,3,E'',E'KITTAMMAHARA',E'NITTAMBUWA',E'',E'',E'M',E'NDB NUGEGO',E'N',E'',E'',E'',E'0776856150',E'N',E'Y',E'Y',E''),
(13,13,E'',E'Mr R.P. MUNASINGHA',0.00,E'W',1,0,E'',12000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     812190750',E'2005-05-05',E'LAB ASSISTANT',E'1981-08-06',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',18,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',18,3,E'NO. 100',E'KOLONNAWA ROAD',E'KOLONNAWA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(14,14,E'',E'Miss W.V.P. CHANDANI',0.00,E'W',1,0,E'',6500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     768322058',E'2005-06-01',E'LAB ASSISTANT',E'1976-11-27',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',20,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',20,3,E'NO. 28/29',E'BUDHALOKA MAWATHA',E'SUWARAPOLA',E'PILIYANDALA',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(15,15,E'',E'Mrs K.M. DIAS',0.00,E'W',1,0,E'',40000.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     595610214',E'2005-06-15',E'GENERAL MANAGER',NULL,NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',22,0.00,0.00,E'',E'',0,578,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',22,3,E'160/4',E'PALMGROW WATHTHA',E'VEYANGODA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(16,16,E'',E'Mr Y. NUWAN THILINA',0.00,E'W',1,42,E'',9000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'852852135',E'2005-09-23',E'LAB ASSISTANT',E'1985-11-10',NULL,0.00,0,0.00,E'N',0,E'',E'\t\t\t',E'',23,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'2000',E'2012-04-05',E'09:55:58',0,3,E'7/125',E'THENNAKOON MAWATHA',E'MINUWANGODA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(17,17,E'',E'Mr P.I. WIJAYARATNA',0.00,E'W',1,0,E'',14000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     743361938',E'2005-11-01',E'ELECTRICIAN',E'1974-05-28',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',26,0.00,0.00,E'',E'',0,579,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',26,3,E'NO. 270/A',E'Millagahawatta Road',E'Homagama',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(18,18,E'',E'Mr W.M.S.B.Wijekoon',0.00,E'W',1,0,E'',9500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2005-11-21',E'LAB ASSISTANT',E'1982-08-07',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',28,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',28,3,E'C/O.H.A.D.S.S. Abeysinghe',E'10/5,',E'Walawwaththa Place',E'Galpoththa Road',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(19,19,E'',E'Miss H.N.S. HARSHANI',0.00,E'W',1,0,E'',5500.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2005-12-12',E'LAB ASSISTANT',E'1985-04-29',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',29,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',29,3,E'54,',E'VIHARAMAWATHA',E'BELLANWILA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(20,20,E'',E'Mr M.N. UDAYAKUMARA',0.00,E'W',1,0,E'',5500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     811144509',E'2005-12-14',E'LAB ASSISTANT',E'1981-04-23',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',30,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',30,3,E'NO. 75',E'PAGODA ROAD',E'NUGEGODA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(21,21,E'',E'Miss I.P.K. HETTIGEDARA',0.00,E'W',1,0,E'',9500.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     825951865',E'2005-12-19',E'LAB ASSISTANT',E'1982-04-04',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',31,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',31,3,E'645/C',E'ERIYAWETIYA ROAD',E'KIRIBATHGODA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(22,22,E'',E'Mr H.G.L. SURANGA',0.00,E'W',1,0,E'',4000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2005-12-27',E'FIELD ASSISTANT',E'1980-01-30',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',32,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',32,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(23,23,E'',E'Miss K.C.A. PREMARATHNA',0.00,E'W',1,0,E'',5500.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     806531359V',E'2006-01-16',E'LAB ASSISTANT',E'1980-06-01',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',33,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',33,3,E'48, Nagahaliydda',E'Gabbala',E'Kottawella',E'Rambukkana',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(24,24,E'',E'Mr M.V.H.S. UDAYAKANTHA',0.00,E'W',1,0,E'',5000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t     780882972',E'2006-02-07',E'FIELD ASSISTANT',E'1978-03-28',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',35,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',35,3,E'GODAKANDENIYA',E'RAMBUKKANA',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(25,25,E'',E'Miss A.L.S.NADEESHA',0.00,E'W',1,0,E'',5500.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     846551255V',E'2006-02-20',E'LAB ASSISTANT',E'1984-06-03',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',36,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',36,3,E'57/1, KUBUGODARA',E'EMBILIPITIYA',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(26,26,E'',E'Ms K.G.P. FERNANDO',0.00,E'W',1,0,E'',11500.00,0.00,0.00,0,E'N',E'',E'',E'F',E'\r\n\t\t\t     857423925',E'2006-04-27',E'LAB ASSISTANT',E'1985-08-25',NULL,0.00,0,0.00,E'N',0,E'8110016941',E'\r\n\t\t\t     7056',E'41',37,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',37,3,E'NO. 175',E'DEWAWILA',E'MIRISWATHTHA ROAD',E'PANADURA',E'',E'S',E'COMBPANADU',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(27,27,E'',E'Ms K.A.A. DILRUKSHI',0.00,E'W',1,0,E'',15000.00,0.00,0.00,0,E'Y',E'',E'',E'F',E'\r\n\t\t\t     796690836',E'2006-05-15',E'PRODUCTION EXECUTIVE',E'1979-06-17',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',38,0.00,0.00,E'',E'',0,572,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',38,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(28,28,E'',E'Mr U.M. SRIKANTHA',0.00,E'W',1,0,E'',10500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2005-04-04',E'ELECTRICIAN',NULL,NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',39,0.00,0.00,E'',E'',0,579,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',39,3,E'258 / 16',E'Batalanda Road',E'Makola South',E'Makola',E'',E'M',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(29,29,E'',E'Ms V. HANSIKA',0.00,E'W',1,0,E'',7000.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2012-03-19',E'LAB ASSISTANT',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',40,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',40,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(30,30,E'',E'Ms V. SAMANTHI',0.00,E'W',1,0,E'',7500.00,0.00,0.00,0,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2012-03-19',E'LAB ASSISTANT',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',41,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',41,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(31,31,E'',E'Ms S. JAYAWARDANE',0.00,E'W',1,0,E'',13000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     868163356V',E'2006-10-10',E'LAB ASSISTANT',E'1986-11-11',NULL,0.00,0,0.00,E'N',0,E'4111004906',E'\r\n\t\t\t     7214',E'4',42,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',42,3,E'',E'',E'',E'',E'',E'S',E'NDB NUGEGO',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(32,32,E'',E'Ms D.M.P. WEERASINGHE',0.00,E'W',1,0,E'',7750.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2006-10-11',E'LAB ASSISTANT',E'1982-07-31',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',43,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',43,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(33,33,E'',E'Ms G. HETHUMUNI',0.00,E'S',1,42,E'',5500.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'12',E'2012-03-19',E'LAB ASSISTANT ',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\t\t\t',E'',44,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2014-04-30',E'13:14:04',44,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(34,34,E'',E'Ms K.A.I. THUSHARI',0.00,E'S',30,42,E'Y',20000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'768450447V',E'2006-08-02',E'LABORATORY SUPERVISOR           ',E'1976-12-10',NULL,0.00,0,0.00,E'N',0,E'',E'',E'',45,0.00,0.00,E'',E'',0,571,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2016-09-14',E'13:44:21',45,3,E'NO. 395/59',E'RADAWANA',E'',E'',E'-',E'M',E'NDB NUGEGO',E'N',E'',E'',E'',E'',E'N',E'Y',E'Y',E''),
(35,35,E'',E'Ms W.A.C. NADEESHANI',0.00,E'W',1,0,E'',8500.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     -',E'2006-08-03',E'LAB ASSISTANT',E'1987-11-18',NULL,0.00,0,0.00,E'N',0,E'-',E'\r\n\t\t\t',E'',46,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',46,3,E'-',E'-',E'-',E'-',E'-',E'S',E'-',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(36,36,E'',E'Ms M.H.D. SANDAKELUM',0.00,E'S',30,42,E'Y',18000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'815672682V',E'2006-08-04',E'LAB ASSISTANT           ',E'1981-03-07',NULL,-0.15,0,0.00,E'N',0,E'',E'',E'',47,0.00,0.00,E'',E'',0,571,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'nathasha',E'2015-08-10',E'17:00:49',47,3,E'PUSHPARAMA ROAD',E'MEETIYAGODA',E'AMBALANGODA',E'',E'-',E'S',E'NDB NUGEGO',E'N',E'',E'',E'',E'',E'N',E'Y',E'Y',E''),
(37,37,E'',E'Mr U.A.D. NALIN KUMARA',0.00,E'W',1,0,E'',7000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     802530617V',E'2006-08-21',E'ELECTRICIAN',E'1980-09-09',NULL,0.00,0,0.00,E'N',0,E'-',E'\r\n\t\t\t',E'',48,0.00,0.00,E'',E'',0,579,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',48,3,E'NAGAHAMULLA WATTA',E'WARAKAPITIYA',E'',E'',E'-',E'S',E'-',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(38,38,E'',E'Mr N.L. DAMINDA',0.00,E'W',1,0,E'',18000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     721822249',E'2007-01-04',E'ELECTRICIAN',E'1972-06-30',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',60,0.00,0.00,E'',E'',0,579,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',60,3,E'NO. 163/B, Horana Road',E'Kahathuduwa',E'Polgasovita',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(39,39,E'',E'Miss S.P.C. R. Prasadini',0.00,E'W',1,0,E'',4000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     858153468V',E'2007-01-09',E'FIELD ASSISTANT',E'1985-11-10',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',50,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',50,3,E'NO.  36/1,',E'De Mel Road',E'Koswatta',E'Nawala',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(40,40,E'',E'Miss J.H.K. PERERA',0.00,E'W',1,0,E'',4000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2007-01-30',E'FIELD ASSISTANT',E'1981-04-11',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',51,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',51,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(41,41,E'',E'Miss D.M.I. DISSANAYAKE',0.00,E'W',1,0,E'',9000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2007-03-01',E'LAB ASSISTANT',E'1976-02-27',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',52,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',52,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(42,42,E'',E'Miss S.A. JAYAWARDANA',0.00,E'W',1,0,E'',6500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2007-03-01',E'LAB ASSISTANT',E'1982-03-21',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',53,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',53,3,E'NO. 51/22',E'MADAPATHALA',E'GALLE',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(43,43,E'',E'Miss G.G.N. RUKSHIKA FERNANDO',0.00,E'W',1,0,E'',6500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t',E'2007-03-01',E'LAB ASSISTANT',E'1982-07-07',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',54,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',54,3,E'16, Woodland Avenue',E'Kohuwala',E'Nugegoda',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(44,44,E'',E'Miss K.D.N. DAMAYANTHI',0.00,E'W',1,0,E'',7000.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t     837780560V',E'2007-03-05',E'LAB ASSISTANT',E'1983-10-04',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',55,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',55,3,E'60/39, PALMADA',E'MIRIGAMA',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(45,45,E'',E'Mr M.P.R. PERERA',0.00,E'W',1,0,E'',12500.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2007-05-04',E'LAB ASSISTANT',E'1980-06-14',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',56,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',56,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(46,46,E'',E'Mr M.G.I.M.PREMACHANDRA',0.00,E'W',1,0,E'',4000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t',E'2012-03-19',E'FIELD ASSISTANT',E'2012-03-19',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',57,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',57,3,E'',E'',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(47,47,E'',E'Mr P.G.S. NILANKA',0.00,E'W',1,0,E'',5000.00,0.00,0.00,228,E'Y',E'',E'',E'M',E'\r\n\t\t\t     873071427V',E'2007-10-29',E'FIELD ASSISTANT',E'1987-11-02',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',58,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',58,3,E'B 73/4, MAUSSAWA',E'KEHELPANNALA',E'',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(48,48,E'',E'Miss M. Dhammika Wijesekara',0.00,E'W',1,0,E'',6500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t     637680030V',E'2007-09-10',E'FIELD ASSISTANT',NULL,NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',59,0.00,0.00,E'',E'',0,575,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',59,3,E'161/4E',E'BATHALAWATTA Road',E'Malabe',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(49,49,E'',E'Miss M.R.I.H. Gunathilake',0.00,E'W',1,0,E'',6500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'\r\n\t\t\t     795722947V',E'2007-12-03',E'LAB ASSISTANT',E'1979-03-12',NULL,0.00,0,0.00,E'N',0,E'',E'\r\n\t\t\t',E'',61,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'',NULL,E'00:00:00',61,3,E'NO.81',E'SUMANGALA MAWATHA',E'WARIYAPOLA',E'',E'',E'S',E'',E'',E'',E'',E'',E'',E'',E'Y',E'',E''),
(50,50,E'',E'Miss N.W. EDIRISINGHE',0.00,E'W',1,42,E'',10500.00,0.00,0.00,228,E'Y',E'',E'',E'F',E'835372928V',E'2007-12-04',E'LAB ASSISTANT',E'1983-02-06',NULL,0.00,0,0.00,E'N',0,E'4111004785',E'\t\t\t     7214',E'4',62,0.00,0.00,E'',E'',0,576,E'',0,0,0,NULL,0.00,NULL,NULL,0.00,E'2000',E'2012-03-19',E'10:14:38',E'hrd',E'2012-03-26',E'12:27:10',62,3,E'NO. 67/5,',E'ST. BRIDGETS ROAD',E'NAGODA',E'WELISARA',E'',E'S',E'NDB NUGEGO',E'',E'',E'',E'',E'',E'',E'Y',E'',E'')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_empmast', 'empsno'),
  GREATEST(COALESCE(MAX("empsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_empmast_empsno_seq'), 1)),
  MAX("empsno") IS NOT NULL) FROM "p_empmast";

CREATE TABLE IF NOT EXISTS "p_hstmast" (
  "hstsno" SERIAL,
  "hstempsno" INTEGER NOT NULL default '0',
  "hstyer" INTEGER NOT NULL default '0',
  "hstmon" INTEGER NOT NULL default '0',
  "hsttyp" varchar(4) NOT NULL default '',
  "hstamt" DOUBLE PRECISION NOT NULL default '0.00',
  "hstempeno" varchar(15) NOT NULL default '',
  "hstucdnew" varchar(30) NOT NULL default '',
  "hstentddt" date  default NULL,
  "hstenttime" time NOT NULL default '00:00:00',
  "hstucdame" varchar(30) NOT NULL default '',
  "hstameddt" date  default NULL,
  "hstametime" time NOT NULL default '00:00:00',
  PRIMARY KEY  ("hstempsno","hstyer","hstmon","hsttyp"),
  UNIQUE ("hstsno")
);

CREATE INDEX IF NOT EXISTS "p_hstmast_hstempsno" ON "p_hstmast" ("hstempsno");
CREATE INDEX IF NOT EXISTS "p_hstmast_hstyer" ON "p_hstmast" ("hstyer");
CREATE INDEX IF NOT EXISTS "p_hstmast_hstmon" ON "p_hstmast" ("hstmon");
CREATE INDEX IF NOT EXISTS "p_hstmast_hsttyp" ON "p_hstmast" ("hsttyp");
CREATE INDEX IF NOT EXISTS "p_hstmast_hstempeno" ON "p_hstmast" ("hstempeno");

-- p_hstmast: 50 original source rows.
INSERT INTO "p_hstmast" ("hstsno","hstempsno","hstyer","hstmon","hsttyp","hstamt","hstempeno","hstucdnew","hstentddt","hstenttime","hstucdame","hstameddt","hstametime") VALUES
(1,9,2012,4,E'055',3000.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(2,9,2012,4,E'003',3000.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(3,9,2012,4,E'112',0.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(4,9,2012,4,E'064',1125.82,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(5,9,2012,4,E'110',3799.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(6,9,2012,4,E'063',0.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(7,9,2012,4,E'001',13050.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(8,9,2012,4,E'005',7746.40,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(9,9,2012,4,E'102',13050.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(10,9,2012,4,E'051',1044.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(11,9,2012,4,E'094',1566.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(12,9,2012,4,E'101',13050.00,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(13,9,2012,4,E'093',391.50,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(14,9,2012,4,E'092',18626.58,E'9',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(15,12,2012,4,E'055',10000.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(16,12,2012,4,E'064',589.29,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(17,12,2012,4,E'110',0.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(18,12,2012,4,E'063',0.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(19,12,2012,4,E'001',27000.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(20,12,2012,4,E'102',27000.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(21,12,2012,4,E'051',2160.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(22,12,2012,4,E'094',3240.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(23,12,2012,4,E'101',27000.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(24,12,2012,4,E'093',810.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(25,12,2012,4,E'092',14250.71,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(26,12,2012,4,E'112',0.00,E'12',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(27,34,2012,4,E'112',0.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(28,34,2012,4,E'064',135.02,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(29,34,2012,4,E'110',1208.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(30,34,2012,4,E'063',0.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(31,34,2012,4,E'001',14800.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(32,34,2012,4,E'005',2793.50,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(33,34,2012,4,E'102',14800.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(34,34,2012,4,E'051',1184.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(35,34,2012,4,E'094',1776.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(36,34,2012,4,E'101',14800.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(37,34,2012,4,E'093',444.00,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(38,34,2012,4,E'092',16274.48,E'34',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(39,36,2012,4,E'112',0.00,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(40,36,2012,4,E'064',1485.87,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(41,36,2012,4,E'110',890.00,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(42,36,2012,4,E'063',82.69,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(43,36,2012,4,E'001',12600.00,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(44,36,2012,4,E'005',1752.19,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(45,36,2012,4,E'102',12600.00,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(46,36,2012,4,E'051',1001.38,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(47,36,2012,4,E'094',1502.08,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(48,36,2012,4,E'101',12517.31,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(49,36,2012,4,E'093',375.52,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00'),
(50,36,2012,4,E'092',11782.25,E'36',E'hrd',E'2012-05-23',E'13:08:51',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_hstmast', 'hstsno'),
  GREATEST(COALESCE(MAX("hstsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_hstmast_hstsno_seq'), 1)),
  MAX("hstsno") IS NOT NULL) FROM "p_hstmast";

CREATE TABLE IF NOT EXISTS "p_logmast" (
  "logsno" SERIAL,
  "logucd" varchar(30) default NULL,
  "logddt" date default NULL,
  "logtime" time default NULL,
  "logprgnam" varchar(20) default NULL,
  "logaction" varchar(20) default NULL,
  "logdes" varchar(255) default NULL,
  UNIQUE ("logsno")
);

-- No historical log rows are seeded for this application.

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_logmast', 'logsno'),
  GREATEST(COALESCE(MAX("logsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_logmast_logsno_seq'), 1)),
  MAX("logsno") IS NOT NULL) FROM "p_logmast";

CREATE TABLE IF NOT EXISTS "p_lonmast" (
  "lonsno" SERIAL,
  "lonempsno" INTEGER NOT NULL default '0',
  "lontyp" varchar(4) NOT NULL default '0',
  "lonamt" DOUBLE PRECISION NOT NULL default '0.00',
  "lonins" DOUBLE PRECISION NOT NULL default '0.00',
  "lonout" DOUBLE PRECISION NOT NULL default '0.00',
  "londedamt" DOUBLE PRECISION NOT NULL default '0.00',
  "londdt" date  default NULL,
  "lontotinstol" INTEGER NOT NULL default '0',
  "londidinstol" INTEGER NOT NULL default '0',
  "lonucdnew" varchar(30) NOT NULL default '',
  "lonentddt" date  default NULL,
  "lonenttime" time NOT NULL default '00:00:00',
  "lonucdame" varchar(30) NOT NULL default '',
  "lonameddt" date  default NULL,
  "lonametime" time NOT NULL default '00:00:00',
  PRIMARY KEY  ("lonempsno","lontyp"),
  UNIQUE ("lonsno")
);

-- p_lonmast: 50 original source rows.
INSERT INTO "p_lonmast" ("lonsno","lonempsno","lontyp","lonamt","lonins","lonout","londedamt","londdt","lontotinstol","londidinstol","lonucdnew","lonentddt","lonenttime","lonucdame","lonameddt","lonametime") VALUES
(806,394,E'084',143010.00,4086.00,44946.00,0.00,E'2014-10-03',35,24,E'nathasha',E'2014-10-03',E'09:43:18',E'nathasha',E'2016-09-22',E'17:00:17'),
(106,281,E'083',76500.00,4500.00,18000.00,0.00,E'2012-04-01',17,13,E'',NULL,E'00:00:00',E'IT',E'2013-05-22',E'15:04:45'),
(104,264,E'081',18333.33,2500.00,13333.33,0.00,E'2012-04-01',7,2,E'',NULL,E'00:00:00',E'hrd',E'2012-06-18',E'15:44:03'),
(97,193,E'082',79315.00,2735.00,62905.00,0.00,E'2012-04-01',29,6,E'',NULL,E'00:00:00',E'hrd',E'2012-10-13',E'16:29:35'),
(94,172,E'083',5280.00,1760.00,5280.00,0.00,E'2012-04-01',3,0,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(92,156,E'081',42240.00,2000.00,12240.00,0.00,E'2012-04-01',21,15,E'',NULL,E'00:00:00',E'IT',E'2013-07-23',E'17:12:28'),
(81,465,E'082',208800.00,4350.00,3550.00,0.00,E'2013-10-01',48,57,E'',NULL,E'00:00:00',E'nathasha',E'2014-07-23',E'14:14:03'),
(299,579,E'082',153720.00,4270.00,128100.00,0.00,E'2012-08-01',36,6,E'hrd',E'2012-09-11',E'09:47:18',E'hrd',E'2013-02-11',E'09:03:54'),
(302,395,E'082',351420.00,5857.00,322135.00,0.00,E'2012-09-25',60,5,E'hrd',E'2012-10-03',E'09:50:40',E'hrd',E'2013-02-11',E'09:03:54'),
(145,246,E'080',3750.00,750.00,3750.00,0.00,E'2012-05-01',5,0,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(200,345,E'080',2480.00,2480.00,2480.00,0.00,E'2012-06-01',1,0,E'',NULL,E'00:00:00',E'hrd',E'2012-07-10',E'12:46:18'),
(208,381,E'080',3100.00,620.00,620.00,0.00,E'2012-05-01',5,4,E'',NULL,E'00:00:00',E'hrd',E'2012-09-15',E'15:14:00'),
(318,281,E'081',50000.00,4166.67,41666.66,0.00,E'2013-03-01',12,2,E'hrd',E'2013-03-12',E'09:05:39',E'IT',E'2013-05-22',E'15:04:45'),
(314,288,E'083',72000.00,3000.00,51000.00,0.00,E'2012-12-20',24,7,E'hrd',E'2013-01-09',E'12:07:00',E'IT',E'2013-07-23',E'17:12:28'),
(827,996,E'084',225785.00,6451.00,129020.00,0.00,E'2015-04-02',35,15,E'nathasha',E'2015-04-02',E'10:47:05',E'nathasha',E'2016-06-24',E'09:07:50'),
(217,742,E'080',4650.00,930.00,4650.00,0.00,E'2012-05-01',5,0,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(224,741,E'080',3300.00,660.00,1320.00,0.00,E'2012-05-01',5,3,E'',NULL,E'00:00:00',E'hrd',E'2012-08-14',E'15:20:10'),
(307,310,E'083',78000.00,2600.00,46800.00,0.00,E'2012-10-30',30,12,E'hrd',E'2012-11-08',E'13:01:52',E'hrd',E'2013-10-22',E'10:33:24'),
(800,1481,E'084',150535.00,4301.00,90321.00,0.00,E'2014-10-03',35,14,E'nathasha',E'2014-10-03',E'09:32:21',E'nathasha',E'2015-11-23',E'13:58:39'),
(237,449,E'080',7800.00,1560.00,6240.00,0.00,E'2012-05-01',5,1,E'',NULL,E'00:00:00',E'hrd',E'2012-06-18',E'15:44:03'),
(268,559,E'080',3000.00,600.00,600.00,0.00,E'2012-05-01',5,4,E'',NULL,E'00:00:00',E'hrd',E'2012-09-15',E'15:14:00'),
(274,569,E'080',4250.00,850.00,2550.00,0.00,E'2012-05-01',5,2,E'',NULL,E'00:00:00',E'hrd',E'2012-07-21',E'12:16:45'),
(280,94,E'080',3750.00,750.00,3000.00,0.00,E'2012-05-01',5,1,E'',NULL,E'00:00:00',E'hrd',E'2012-06-18',E'15:44:03'),
(289,262,E'082',73680.00,3070.00,27630.00,0.00,E'2012-06-25',24,15,E'hrd',E'2012-07-05',E'12:09:58',E'hrd',E'2013-09-23',E'09:46:19'),
(290,519,E'082',73680.00,3070.00,24560.00,0.00,E'2012-06-25',24,16,E'hrd',E'2012-07-05',E'16:04:47',E'hrd',E'2013-10-22',E'10:33:24'),
(801,61,E'084',225785.00,6451.00,64510.00,0.00,E'2014-10-03',35,25,E'nathasha',E'2014-10-03',E'09:33:18',E'nathasha',E'2016-10-24',E'09:53:37'),
(802,1490,E'084',150535.00,4301.00,129030.00,0.00,E'2014-10-03',35,5,E'nathasha',E'2014-10-03',E'09:33:58',E'nathasha',E'2015-02-24',E'12:45:02'),
(558,1290,E'080',25000.00,25000.00,25000.00,25000.00,E'2013-12-05',1,0,E'rajika',E'2014-01-08',E'14:20:12',E'rajika',E'2014-01-08',E'14:25:32'),
(920,978,E'080',5375.00,1075.00,2150.00,0.00,E'2015-05-07',5,3,E'nathasha',E'2015-05-07',E'09:22:07',E'nathasha',E'2015-07-23',E'17:05:51'),
(338,190,E'080',4150.00,830.00,3320.00,0.00,E'2013-05-01',5,1,E'IT',E'2013-06-06',E'11:06:59',E'IT',E'2013-06-24',E'12:34:52'),
(743,547,E'080',4225.00,845.00,1690.00,0.00,E'2014-06-05',5,3,E'nathasha',E'2014-06-05',E'15:18:15',E'nathasha',E'2014-08-22',E'15:52:08'),
(739,469,E'080',4738.00,947.60,947.60,0.00,E'2014-06-05',5,4,E'nathasha',E'2014-06-05',E'15:16:00',E'nathasha',E'2014-09-24',E'09:39:14'),
(730,453,E'080',5000.00,1000.00,3000.00,0.00,E'2014-06-05',5,2,E'nathasha',E'2014-06-05',E'15:00:49',E'nathasha',E'2014-07-23',E'14:14:03'),
(731,454,E'080',4595.00,919.00,2757.00,0.00,E'2014-06-05',5,2,E'nathasha',E'2014-06-05',E'15:01:11',E'nathasha',E'2014-07-23',E'14:14:03'),
(735,465,E'080',4895.00,979.00,2937.00,0.00,E'2014-06-05',5,2,E'nathasha',E'2014-06-05',E'15:14:06',E'nathasha',E'2014-07-23',E'14:14:03'),
(359,262,E'080',5000.00,1000.00,1000.00,0.00,E'2013-05-01',5,4,E'IT',E'2013-06-06',E'11:30:47',E'hrd',E'2013-09-23',E'09:46:19'),
(717,1364,E'080',3875.00,3875.00,3875.00,0.00,E'2014-06-05',1,0,E'nathasha',E'2014-06-05',E'14:43:24',E'nathasha',E'2014-06-06',E'09:39:30'),
(799,1164,E'084',150535.00,4301.00,73117.00,0.00,E'2014-10-03',35,18,E'nathasha',E'2014-10-03',E'09:31:28',E'nathasha',E'2016-03-24',E'08:29:03'),
(364,281,E'080',7350.00,1470.00,7350.00,0.00,E'2013-05-01',5,0,E'IT',E'2013-06-06',E'11:41:09',E'',NULL,E'00:00:00'),
(785,1475,E'084',150535.00,4301.00,137632.00,0.00,E'2014-09-02',35,3,E'nathasha',E'2014-09-02',E'11:57:56',E'nathasha',E'2014-11-24',E'08:53:27'),
(376,340,E'080',3400.00,680.00,3400.00,0.00,E'2013-05-01',5,0,E'IT',E'2013-06-06',E'11:52:43',E'',NULL,E'00:00:00'),
(714,1345,E'080',3875.00,3875.00,3875.00,0.00,E'2014-06-05',1,0,E'nathasha',E'2014-06-05',E'14:42:04',E'nathasha',E'2014-06-06',E'09:38:26'),
(715,1347,E'080',3875.00,3875.00,3875.00,0.00,E'2014-06-05',1,0,E'nathasha',E'2014-06-05',E'14:42:44',E'nathasha',E'2014-06-06',E'09:38:52'),
(798,1320,E'084',225785.00,6451.00,135471.00,0.00,E'2014-10-03',35,14,E'nathasha',E'2014-10-03',E'09:21:23',E'nathasha',E'2015-11-23',E'13:58:39'),
(383,334,E'080',3250.00,650.00,1950.00,0.00,E'2013-05-01',5,2,E'IT',E'2013-06-06',E'12:03:28',E'IT',E'2013-07-23',E'17:12:28'),
(1208,318,E'080',6750.00,1350.00,5400.00,0.00,E'2017-03-31',5,1,E'nathasha',E'2017-06-02',E'16:09:53',E'nathasha',E'2017-06-26',E'13:53:06'),
(403,399,E'080',3800.00,760.00,1520.00,0.00,E'2013-05-01',5,3,E'IT',E'2013-06-06',E'12:26:36',E'hrd',E'2013-10-22',E'10:33:24'),
(656,398,E'080',4225.00,845.00,3380.00,0.00,E'2014-06-05',5,1,E'nathasha',E'2014-06-05',E'13:58:46',E'nathasha',E'2014-06-23',E'11:38:15'),
(1044,1553,E'080',5000.00,1000.00,2000.00,0.00,E'2016-06-08',5,3,E'nathasha',E'2016-06-08',E'16:29:01',E'nathasha',E'2016-08-24',E'13:34:02'),
(964,1512,E'080',7002.00,2334.00,7002.00,0.00,E'2015-05-07',3,0,E'nathasha',E'2015-05-07',E'09:56:38',E'nathasha',E'2015-05-07',E'10:02:33')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_lonmast', 'lonsno'),
  GREATEST(COALESCE(MAX("lonsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_lonmast_lonsno_seq'), 1)),
  MAX("lonsno") IS NOT NULL) FROM "p_lonmast";

CREATE TABLE IF NOT EXISTS "p_mblmast" (
  "mblsno" SERIAL,
  "mblyear" varchar(4) NOT NULL default '',
  "mblmon" char(2) NOT NULL default '',
  "mblempsno" INTEGER NOT NULL default '0',
  "mbltelno" varchar(10) NOT NULL default '',
  "mblamt" DOUBLE PRECISION NOT NULL default '0.00',
  "mbltrfflg" char(1) NOT NULL default '',
  "mblucdnew" varchar(40) NOT NULL default '',
  "mblentddt" date  default NULL,
  "mblenttime" time NOT NULL default '00:00:00',
  UNIQUE ("mblsno")
);

-- p_mblmast: 50 original source rows.
INSERT INTO "p_mblmast" ("mblsno","mblyear","mblmon","mblempsno","mbltelno","mblamt","mbltrfflg","mblucdnew","mblentddt","mblenttime") VALUES
(115,E'2012',E'04',9,E'718547235',132.24,E'',E'2000',E'2012-05-10',E'13:26:32'),
(116,E'2012',E'04',9,E'718547236',993.58,E'',E'2000',E'2012-05-10',E'13:26:32'),
(117,E'2012',E'04',12,E'718547237',466.84,E'',E'2000',E'2012-05-10',E'13:26:32'),
(118,E'2012',E'04',12,E'718547238',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(119,E'2012',E'04',36,E'718547239',1363.42,E'',E'2000',E'2012-05-10',E'13:26:32'),
(120,E'2012',E'04',89,E'718547240',438.50,E'',E'2000',E'2012-05-10',E'13:26:32'),
(121,E'2012',E'04',89,E'718547241',186.12,E'',E'2000',E'2012-05-10',E'13:26:32'),
(122,E'2012',E'04',92,E'718547242',675.98,E'',E'2000',E'2012-05-10',E'13:26:32'),
(123,E'2012',E'04',94,E'718547243',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(124,E'2012',E'04',94,E'718547244',127.35,E'',E'2000',E'2012-05-10',E'13:26:32'),
(125,E'2012',E'04',98,E'718547245',229.11,E'',E'2000',E'2012-05-10',E'13:26:32'),
(126,E'2012',E'04',98,E'718547246',133.61,E'',E'2000',E'2012-05-10',E'13:26:32'),
(127,E'2012',E'04',100,E'718547247',136.54,E'',E'2000',E'2012-05-10',E'13:26:32'),
(128,E'2012',E'04',101,E'718547248',1583.83,E'',E'2000',E'2012-05-10',E'13:26:32'),
(129,E'2012',E'04',106,E'718547249',229.55,E'',E'2000',E'2012-05-10',E'13:26:32'),
(130,E'2012',E'04',106,E'718547250',128.22,E'',E'2000',E'2012-05-10',E'13:26:32'),
(131,E'2012',E'04',107,E'718547251',1528.49,E'',E'2000',E'2012-05-10',E'13:26:32'),
(132,E'2012',E'04',109,E'718547252',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(133,E'2012',E'04',109,E'718547253',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(134,E'2012',E'04',117,E'718547254',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(135,E'2012',E'04',117,E'718547255',602.87,E'',E'2000',E'2012-05-10',E'13:26:32'),
(136,E'2012',E'04',113,E'718547256',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(137,E'2012',E'04',115,E'718547257',208.78,E'',E'2000',E'2012-05-10',E'13:26:32'),
(138,E'2012',E'04',115,E'718547258',141.67,E'',E'2000',E'2012-05-10',E'13:26:32'),
(139,E'2012',E'04',116,E'718547259',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(140,E'2012',E'04',116,E'718547260',495.18,E'',E'2000',E'2012-05-10',E'13:26:32'),
(141,E'2012',E'04',121,E'718547261',308.91,E'',E'2000',E'2012-05-10',E'13:26:32'),
(142,E'2012',E'04',121,E'718547262',255.33,E'',E'2000',E'2012-05-10',E'13:26:32'),
(143,E'2012',E'04',36,E'718547263',122.45,E'',E'2000',E'2012-05-10',E'13:26:32'),
(144,E'2012',E'04',34,E'718547273',135.02,E'',E'2000',E'2012-05-10',E'13:26:32'),
(145,E'2012',E'04',963,E'714407129',138.37,E'',E'2000',E'2012-05-10',E'13:26:37'),
(146,E'2012',E'04',285,E'715136517',933.38,E'',E'2000',E'2012-05-10',E'13:26:37'),
(147,E'2012',E'04',423,E'715381718',222.86,E'',E'2000',E'2012-05-10',E'13:26:37'),
(148,E'2012',E'04',249,E'717745961',387.43,E'',E'2000',E'2012-05-10',E'13:26:37'),
(149,E'2012',E'04',142,E'718547157',466.53,E'',E'2000',E'2012-05-10',E'13:26:37'),
(150,E'2012',E'04',291,E'718547158',203.32,E'',E'2000',E'2012-05-10',E'13:26:37'),
(151,E'2012',E'04',291,E'718547159',122.45,E'',E'2000',E'2012-05-10',E'13:26:37'),
(152,E'2012',E'04',963,E'718547160',1040.16,E'',E'2000',E'2012-05-10',E'13:26:37'),
(153,E'2012',E'04',963,E'718547161',650.01,E'',E'2000',E'2012-05-10',E'13:26:37'),
(154,E'2012',E'04',159,E'718547162',182.54,E'',E'2000',E'2012-05-10',E'13:26:37'),
(155,E'2012',E'04',159,E'718547163',122.45,E'',E'2000',E'2012-05-10',E'13:26:37'),
(156,E'2012',E'04',232,E'718547164',156.73,E'',E'2000',E'2012-05-10',E'13:26:37'),
(157,E'2012',E'04',395,E'718547165',216.86,E'',E'2000',E'2012-05-10',E'13:26:37'),
(158,E'2012',E'04',395,E'718547166',1337.82,E'',E'2000',E'2012-05-10',E'13:26:37'),
(159,E'2012',E'04',156,E'718547167',544.10,E'',E'2000',E'2012-05-10',E'13:26:37'),
(160,E'2012',E'04',156,E'718547168',400.41,E'',E'2000',E'2012-05-10',E'13:26:37'),
(161,E'2012',E'04',166,E'718547169',892.71,E'',E'2000',E'2012-05-10',E'13:26:37'),
(162,E'2012',E'04',166,E'718547170',869.03,E'',E'2000',E'2012-05-10',E'13:26:37'),
(163,E'2012',E'04',401,E'718547171',122.45,E'',E'2000',E'2012-05-10',E'13:26:37'),
(164,E'2012',E'04',401,E'718547172',405.56,E'',E'2000',E'2012-05-10',E'13:26:37')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_mblmast', 'mblsno'),
  GREATEST(COALESCE(MAX("mblsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_mblmast_mblsno_seq'), 1)),
  MAX("mblsno") IS NOT NULL) FROM "p_mblmast";

CREATE TABLE IF NOT EXISTS "p_ptrmast" (
  "ptrsno" SERIAL,
  "ptrempsno" INTEGER NOT NULL default '0',
  "ptrtyp" varchar(4) NOT NULL default '',
  "ptramt" DOUBLE PRECISION NOT NULL default '0.00',
  "ptrucdnew" varchar(30) NOT NULL default '',
  "ptrentddt" date  default NULL,
  "ptrenttime" time NOT NULL default '00:00:00',
  "ptrucdame" varchar(30) NOT NULL default '',
  "ptrameddt" date  default NULL,
  "ptrametime" time NOT NULL default '00:00:00',
  PRIMARY KEY  ("ptrempsno","ptrtyp"),
  UNIQUE ("ptrsno")
);

-- p_ptrmast: 50 original source rows.
INSERT INTO "p_ptrmast" ("ptrsno","ptrempsno","ptrtyp","ptramt","ptrucdnew","ptrentddt","ptrenttime","ptrucdame","ptrameddt","ptrametime") VALUES
(4050,401,E'3333',3000.00,E'hrd',E'2013-05-09',E'23:15:47',E'',NULL,E'00:00:00'),
(413,405,E'3333',3000.00,E'HRE',E'2012-06-07',E'11:57:25',E'',NULL,E'00:00:00'),
(870,422,E'3333',3000.00,E'hrd',E'2012-09-01',E'11:20:23',E'',NULL,E'00:00:00'),
(421,423,E'3333',3000.00,E'HRE',E'2012-06-07',E'11:57:25',E'',NULL,E'00:00:00'),
(613,603,E'3333',780.00,E'hrd',E'2012-08-09',E'10:08:32',E'',NULL,E'00:00:00'),
(543,9,E'3333',3000.00,E'HRE',E'2012-06-11',E'10:47:44',E'',NULL,E'00:00:00'),
(5080,1320,E'016',0.00,E'rajika',E'2015-05-05',E'16:33:28',E'',NULL,E'00:00:00'),
(546,94,E'3333',3000.00,E'HRE',E'2012-06-11',E'10:47:44',E'',NULL,E'00:00:00'),
(3572,100,E'3333',3000.00,E'hrd',E'2013-05-09',E'16:53:56',E'',NULL,E'00:00:00'),
(910,101,E'3333',3000.00,E'hrd',E'2012-09-01',E'12:55:36',E'',NULL,E'00:00:00'),
(12,683,E'3333',3000.00,E'hrd',E'2012-05-10',E'10:34:51',E'',NULL,E'00:00:00'),
(3584,690,E'3333',3000.00,E'hrd',E'2013-05-09',E'16:53:56',E'',NULL,E'00:00:00'),
(5103,117,E'3333',3000.00,E'rajika',E'2015-05-05',E'16:35:26',E'',NULL,E'00:00:00'),
(927,967,E'3333',3000.00,E'hrd',E'2012-09-01',E'13:02:35',E'',NULL,E'00:00:00'),
(5246,466,E'3333',1000.00,E'rajika',E'2015-05-05',E'17:23:52',E'',NULL,E'00:00:00'),
(61,1018,E'3333',3000.00,E'hrd',E'2012-05-22',E'13:19:10',E'',NULL,E'00:00:00'),
(5587,1660,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:07:07',E'',NULL,E'00:00:00'),
(5586,1659,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:07:00',E'',NULL,E'00:00:00'),
(5585,1658,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:06:55',E'',NULL,E'00:00:00'),
(5564,1632,E'002',1000.00,E'nathasha',E'2015-07-03',E'09:15:13',E'',NULL,E'00:00:00'),
(5583,1656,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:06:40',E'',NULL,E'00:00:00'),
(5581,1654,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:06:23',E'',NULL,E'00:00:00'),
(7739,432,E'002',2500.00,E'nathasha',E'2018-06-11',E'09:31:20',E'',NULL,E'00:00:00'),
(5580,1653,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:05:57',E'',NULL,E'00:00:00'),
(7288,1652,E'002',3500.00,E'nathasha',E'2018-05-09',E'13:45:11',E'',NULL,E'00:00:00'),
(3902,179,E'002',1000.00,E'hrd',E'2013-05-09',E'23:15:47',E'',NULL,E'00:00:00'),
(6334,1768,E'002',3500.00,E'nathasha',E'2016-07-01',E'14:10:02',E'',NULL,E'00:00:00'),
(6119,1651,E'002',3500.00,E'nathasha',E'2016-06-08',E'21:02:40',E'',NULL,E'00:00:00'),
(747,193,E'002',1000.00,E'hrd',E'2012-09-01',E'10:38:03',E'',NULL,E'00:00:00'),
(6134,1650,E'002',3500.00,E'nathasha',E'2016-06-08',E'21:16:48',E'',NULL,E'00:00:00'),
(4527,198,E'002',1000.00,E'nathasha',E'2014-05-07',E'10:56:16',E'',NULL,E'00:00:00'),
(4533,271,E'002',1000.00,E'nathasha',E'2014-05-07',E'10:56:59',E'',NULL,E'00:00:00'),
(6381,1804,E'002',3500.00,E'nathasha',E'2016-08-23',E'09:11:14',E'',NULL,E'00:00:00'),
(1002,221,E'002',1000.00,E'hrd',E'2012-09-11',E'17:35:14',E'',NULL,E'00:00:00'),
(6337,1771,E'002',3500.00,E'nathasha',E'2016-07-01',E'14:10:17',E'',NULL,E'00:00:00'),
(4621,225,E'002',1000.00,E'nathasha',E'2014-05-07',E'11:20:18',E'',NULL,E'00:00:00'),
(4737,269,E'002',1000.00,E'nathasha',E'2014-05-07',E'14:26:15',E'',NULL,E'00:00:00'),
(767,232,E'002',1000.00,E'hrd',E'2012-09-01',E'10:45:46',E'',NULL,E'00:00:00'),
(6118,1649,E'002',3500.00,E'nathasha',E'2016-06-08',E'21:02:28',E'',NULL,E'00:00:00'),
(5575,1648,E'002',1000.00,E'nathasha',E'2015-08-04',E'09:05:13',E'',NULL,E'00:00:00'),
(5507,324,E'3333',1000.00,E'nathasha',E'2015-05-07',E'10:44:33',E'',NULL,E'00:00:00'),
(5147,1164,E'016',0.00,E'rajika',E'2015-05-05',E'16:41:40',E'',NULL,E'00:00:00'),
(5470,208,E'016',0.00,E'rajika',E'2015-05-05',E'18:56:32',E'',NULL,E'00:00:00'),
(6403,1815,E'002',3500.00,E'nathasha',E'2016-10-04',E'16:06:55',E'',NULL,E'00:00:00'),
(6991,1631,E'002',3500.00,E'nathasha',E'2017-07-08',E'12:18:35',E'',NULL,E'00:00:00'),
(8920,466,E'002',2500.00,E'inokahr',E'2021-05-10',E'14:10:54',E'',NULL,E'00:00:00'),
(8184,2116,E'016',0.00,E'nathasha',E'2019-05-08',E'21:18:14',E'',NULL,E'00:00:00'),
(3941,262,E'002',1000.00,E'hrd',E'2013-05-09',E'23:15:47',E'',NULL,E'00:00:00'),
(12163,1791,E'002',0.00,E'nathasha',E'2025-06-09',E'14:49:16',E'',NULL,E'00:00:00'),
(6369,1792,E'002',3500.00,E'nathasha',E'2016-08-03',E'15:02:48',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_ptrmast', 'ptrsno'),
  GREATEST(COALESCE(MAX("ptrsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_ptrmast_ptrsno_seq'), 1)),
  MAX("ptrsno") IS NOT NULL) FROM "p_ptrmast";

CREATE TABLE IF NOT EXISTS "p_sysmast" (
  "syssno" SERIAL,
  "sysrtp" INTEGER NOT NULL default '0',
  "sysrno" varchar(10) NOT NULL default '',
  "sysdes" varchar(40) NOT NULL default '',
  "sysdes1" varchar(40) default NULL,
  "sysdes2" varchar(30) default NULL,
  "sysdes3" varchar(50) NOT NULL DEFAULT '',
  "syscomsno" INTEGER default NULL,
  "sysucdnew" varchar(30) default NULL,
  "sysentddt" date default NULL,
  "sysenttime" time default NULL,
  "sysucdame" varchar(30) default NULL,
  "sysameddt" date default NULL,
  "sysametime" time default NULL,
  PRIMARY KEY  ("sysrtp","sysrno"),
  UNIQUE ("syssno")
);

-- p_sysmast: 50 original source rows.
INSERT INTO "p_sysmast" ("syssno","sysrtp","sysrno","sysdes","sysdes1","sysdes2","sysdes3","syscomsno","sysucdnew","sysentddt","sysenttime","sysucdame","sysameddt","sysametime") VALUES
(61,2,E'080',E'FESTIVAL ADVANCE',E'',NULL,E'',1,E'2000',E'2008-01-15',E'14:07:01',NULL,NULL,NULL),
(156,4,E'001',E'BASIC SALARY',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:18:50',E'nathasha',E'2025-02-10',E'07:13:50'),
(157,4,E'005',E'OT - NORMAL',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:19:25',E'nathasha',E'2025-02-10',E'07:13:50'),
(158,4,E'006',E'OT - DOUBLE',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:19:40',E'nathasha',E'2025-02-10',E'07:13:50'),
(685,9,E'013',E'OTHER INCE',E'',E'',E'',1,E'2000',E'2012-05-07',E'10:59:09',E'2000',E'2025-04-09',E'18:27:45'),
(684,9,E'012',E'MISCANTHUS INC',E'',E'',E'',1,E'2000',E'2012-05-07',E'10:58:39',E'2000',E'2025-04-09',E'18:27:45'),
(683,9,E'011',E'SPRAY INCE',E'',E'',E'',1,E'2000',E'2012-05-07',E'10:58:08',E'2000',E'2025-04-09',E'18:27:45'),
(682,9,E'010',E'NIGHT INCE',E'',E'',E'',1,E'2000',E'2012-05-07',E'10:57:49',E'2000',E'2025-04-09',E'18:27:45'),
(719,4,E'065',E'ELECTRICITY',E'',E'',E'',1,E'hrd',E'2012-05-10',E'16:17:06',E'nathasha',E'2025-02-10',E'07:13:50'),
(720,9,E'065',E'ELECTRI',E'',E'',E'',0,E'hrd',E'2012-05-10',E'16:17:22',E'2000',E'2025-04-09',E'18:27:45'),
(159,4,E'051',E'EPF - 8%',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:20:24',E'nathasha',E'2025-02-10',E'07:13:50'),
(161,4,E'054',E'NO PAY AMOUNT',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:21:15',E'nathasha',E'2025-02-10',E'07:13:50'),
(275,4,E'055',E'SALARY ADVANCE PAYEMENT',E'',E'',E'',1,E'2000',E'2008-12-09',E'16:17:05',E'nathasha',E'2025-02-10',E'07:13:50'),
(463,4,E'056',E'W/SHOP',E'',E'',E'',1,E'2000',E'2010-03-12',E'17:13:51',E'nathasha',E'2025-02-10',E'07:13:50'),
(239,4,E'060',E'FINE',E'',E'',E'',1,E'2000',E'2008-04-22',E'13:09:45',E'nathasha',E'2025-02-10',E'07:13:50'),
(260,4,E'061',E'P.A.Y.E. (REGULAR)',E'',E'',E'',1,E'2000',E'2008-11-19',E'12:31:33',E'nathasha',E'2025-02-10',E'07:13:50'),
(392,4,E'062',E'OTHER DEC',E'',E'',E'',1,E'2000',E'2009-03-17',E'13:00:12',E'nathasha',E'2025-02-10',E'07:13:50'),
(250,4,E'080',E'FESTIVAL ADVANCE',E'',E'',E'',1,E'2000',E'2008-04-22',E'18:29:00',E'nathasha',E'2025-02-10',E'07:13:50'),
(167,4,E'090',E'LAST MONTH COIN',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:32:49',E'nathasha',E'2025-02-10',E'07:13:50'),
(168,4,E'091',E'THIS MONTH COIN',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:33:09',E'nathasha',E'2025-02-10',E'07:13:50'),
(112,4,E'092',E'NET PAY',E'',E'',E'',1,E'2000',E'2008-01-21',E'20:10:37',E'nathasha',E'2025-02-10',E'07:13:50'),
(258,4,E'093',E'Com ETF  - 3%',E'',E'',E'',1,E'2000',E'2008-09-01',E'10:51:35',E'nathasha',E'2025-02-10',E'07:13:50'),
(249,4,E'094',E'Com EPF - 12%',E'',E'',E'',1,E'2000',E'2008-04-22',E'18:09:09',E'nathasha',E'2025-02-10',E'07:13:50'),
(418,4,E'101',E'EPF GROSS',E'',E'',E'',1,NULL,NULL,NULL,E'nathasha',E'2025-02-10',E'07:13:50'),
(419,4,E'102',E'GROSS - TAX REGULAR',E'',E'',E'',1,NULL,NULL,NULL,E'nathasha',E'2025-02-10',E'07:13:50'),
(420,4,E'103',E'GROSS - TAX LUMPSUM',E'',E'',E'',1,NULL,NULL,NULL,E'nathasha',E'2025-02-10',E'07:13:50'),
(421,4,E'105',E'TAX DIRECTION (RELIEF)',E'',E'',E'',1,NULL,NULL,NULL,E'nathasha',E'2025-02-10',E'07:13:50'),
(177,4,E'110',E'OT MIN - NORMAL',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:36:48',E'nathasha',E'2025-02-10',E'07:13:50'),
(178,4,E'111',E'OT MIN - DOUBLE',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:37:02',E'nathasha',E'2025-02-10',E'07:13:50'),
(179,4,E'112',E'NO PAY DAYS (PAY)',E'',E'',E'',1,E'2000',E'2008-04-03',E'12:37:15',E'nathasha',E'2025-02-10',E'07:13:50'),
(467,4,E'114',E'NO PAY HOURS',E'',E'',E'',1,E'2000',E'2010-03-12',E'17:32:35',E'nathasha',E'2025-02-10',E'07:13:50'),
(490,9,E'061',E'P.A.Y.E. TAX',E'',E'',E'',1,E'2000',E'2008-11-19',E'12:31:33',E'2000',E'2025-04-09',E'18:27:45'),
(203,6,E'001',E'12',E'',E'',E'',1,E'2000',E'2008-04-08',E'11:09:19',E'2000',E'2010-03-12',E'17:56:27'),
(204,6,E'002',E'8',E'',E'',E'',1,E'2000',E'2008-04-08',E'11:09:26',E'2000',E'2010-03-12',E'17:56:41'),
(205,6,E'003',E'3',E'',NULL,E'',1,E'2000',E'2008-04-08',E'11:09:34',NULL,NULL,NULL),
(206,6,E'004',E'18',E'',NULL,E'',1,E'2000',E'2008-04-08',E'11:09:44',NULL,NULL,NULL),
(117,7,E'001',E'2026-08-01',E'',E'',E'',1,E'2000',E'2008-01-29',E'11:11:46',E'nathasha',E'2026-08-20',E'17:50:15'),
(143,7,E'002',E'31',E'',E'',E'',1,E'2000',E'2008-02-15',E'12:05:44',E'2000',E'2010-03-15',E'14:29:01'),
(118,8,E'001',E'2000',E'',NULL,E'',1,E'2000',E'2008-01-31',E'18:47:53',E'2000',E'2008-02-13',E'14:08:56'),
(137,8,E'002',E'1000',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:22:43',NULL,NULL,NULL),
(138,8,E'003',E'500',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:23:02',NULL,NULL,NULL),
(139,8,E'004',E'100',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:23:14',NULL,NULL,NULL),
(140,8,E'005',E'50',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:23:25',NULL,NULL,NULL),
(141,8,E'006',E'20',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:23:35',NULL,NULL,NULL),
(142,8,E'007',E'10',E'',NULL,E'',1,E'2000',E'2008-02-13',E'14:23:44',NULL,NULL,NULL),
(243,8,E'008',E'5',E'',NULL,E'',1,E'2000',E'2008-04-22',E'17:10:26',E'2000',E'2008-04-24',E'10:14:39'),
(251,8,E'009',E'2',E'',NULL,E'',1,E'2000',E'2008-04-24',E'10:14:52',NULL,NULL,NULL),
(252,8,E'010',E'1',E'',NULL,E'',1,E'2000',E'2008-04-24',E'10:15:02',NULL,NULL,NULL),
(489,9,E'060',E'FINE',E'',E'',E'',1,E'2000',E'2008-04-22',E'13:09:45',E'2000',E'2025-04-09',E'18:27:45'),
(488,9,E'056',E'W/SHOP',E'',E'',E'',1,E'2000',E'2010-03-12',E'17:13:51',E'2000',E'2025-04-09',E'18:27:45')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_sysmast', 'syssno'),
  GREATEST(COALESCE(MAX("syssno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_sysmast_syssno_seq'), 1)),
  MAX("syssno") IS NOT NULL) FROM "p_sysmast";

CREATE TABLE IF NOT EXISTS "p_taxmast" (
  "taxsno" SERIAL,
  "taxtable" INTEGER NOT NULL default '0',
  "taxframt" DOUBLE PRECISION NOT NULL default '0.00',
  "taxtoamt" DOUBLE PRECISION NOT NULL default '0.00',
  "taxamt" DOUBLE PRECISION NOT NULL default '0.00',
  "taxucdnew" varchar(40) NOT NULL default '',
  "taxentddt" date  default NULL,
  "taxenttime" time NOT NULL default '00:00:00',
  "taxucdame" varchar(40) NOT NULL default '',
  "taxameddt" date  default NULL,
  "taxametime" time NOT NULL default '00:00:00',
  UNIQUE ("taxsno")
);

-- p_taxmast: 50 original source rows.
INSERT INTO "p_taxmast" ("taxsno","taxtable","taxframt","taxtoamt","taxamt","taxucdnew","taxentddt","taxenttime","taxucdame","taxameddt","taxametime") VALUES
(837,5,0.00,326087.00,0.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(838,5,326088.00,326609.00,24.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(839,5,326610.00,327130.00,48.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(840,5,327131.00,327652.00,72.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(841,5,327653.00,328174.00,96.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(842,5,328175.00,328696.00,120.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(843,5,328697.00,329217.00,144.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(844,5,329218.00,329739.00,168.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(845,5,329740.00,330261.00,192.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(846,5,330262.00,330783.00,216.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(847,5,330784.00,331304.00,240.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(848,5,331305.00,331826.00,264.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(849,5,331827.00,332348.00,288.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(850,5,332349.00,332870.00,312.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(851,5,332871.00,333391.00,336.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(852,5,333392.00,333913.00,360.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(853,5,333914.00,334435.00,384.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(854,5,334436.00,334957.00,408.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(855,5,334958.00,335478.00,432.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(856,5,335479.00,336000.00,456.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(857,5,336001.00,336522.00,480.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(858,5,336523.00,337043.00,504.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(859,5,337044.00,337565.00,528.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(860,5,337566.00,338087.00,552.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(861,5,338088.00,338609.00,576.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(862,5,338610.00,339130.00,600.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(863,5,339131.00,339652.00,624.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(864,5,339653.00,340174.00,648.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(865,5,340175.00,340696.00,672.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(866,5,340697.00,341217.00,696.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(867,5,341218.00,341739.00,720.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(868,5,341740.00,342261.00,744.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(869,5,342262.00,342783.00,768.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(870,5,342784.00,343304.00,792.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(871,5,343305.00,343826.00,816.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(872,5,343827.00,344348.00,840.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(873,5,344349.00,344870.00,864.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(874,5,344871.00,345391.00,888.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(875,5,345392.00,345913.00,912.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(876,5,345914.00,346435.00,936.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(877,5,346436.00,346957.00,960.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(878,5,346958.00,347478.00,984.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(879,5,347479.00,348000.00,1008.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(880,5,348001.00,348522.00,1032.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(881,5,348523.00,349043.00,1056.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(882,5,349044.00,349565.00,1080.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(883,5,349566.00,350087.00,1104.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(884,5,350088.00,350609.00,1128.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(885,5,350610.00,351130.00,1152.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00'),
(886,5,351131.00,351652.00,1176.00,E'',NULL,E'00:00:00',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_taxmast', 'taxsno'),
  GREATEST(COALESCE(MAX("taxsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_taxmast_taxsno_seq'), 1)),
  MAX("taxsno") IS NOT NULL) FROM "p_taxmast";

CREATE TABLE IF NOT EXISTS "p_telmast" (
  "telsno" SERIAL,
  "telempsno" INTEGER NOT NULL default '0',
  "telno" varchar(10) NOT NULL default '',
  UNIQUE ("telsno")
);

-- p_telmast: 50 original source rows.
INSERT INTO "p_telmast" ("telsno","telempsno","telno") VALUES
(7,9,E'718547235'),
(8,9,E'718547236'),
(10,12,E'718547238'),
(11,89,E'718547240'),
(12,89,E'718547241'),
(15,98,E'718547246'),
(17,101,E'718547248'),
(18,107,E'718547251'),
(19,109,E'718547252'),
(20,109,E'718547253'),
(21,115,E'718547257'),
(22,115,E'718547258'),
(23,116,E'718547259'),
(24,116,E'718547260'),
(27,36,E'718547239'),
(28,36,E'718547263'),
(30,94,E'718547243'),
(31,94,E'718547244'),
(34,106,E'718547249'),
(35,106,E'718547250'),
(42,468,E'718547209'),
(43,462,E'718547210'),
(48,586,E'718547217'),
(52,502,E'718547223'),
(58,487,E'718547229'),
(59,558,E'718547230'),
(60,558,E'718547231'),
(61,489,E'718547232'),
(62,489,E'718547233'),
(65,573,E'718547265'),
(66,503,E'713437562'),
(67,503,E'718547221'),
(68,593,E'718547220'),
(77,963,E'714407129'),
(85,166,E'718547169'),
(86,166,E'718547170'),
(88,401,E'718547172'),
(89,423,E'715381718'),
(94,385,E'718547178'),
(97,290,E'719882166'),
(98,285,E'718547180'),
(99,285,E'715136517'),
(100,132,E'718547181'),
(101,262,E'718547182'),
(114,138,E'718547199'),
(116,365,E'718547201'),
(117,365,E'718547202'),
(121,405,E'718547272'),
(125,113,E'718547256'),
(126,538,E'718547213')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_telmast', 'telsno'),
  GREATEST(COALESCE(MAX("telsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_telmast_telsno_seq'), 1)),
  MAX("telsno") IS NOT NULL) FROM "p_telmast";

CREATE TABLE IF NOT EXISTS "p_trnmast" (
  "trnsno" SERIAL,
  "trnempsno" INTEGER NOT NULL default '0',
  "trntyp" varchar(4) NOT NULL default '',
  "trnamt" DOUBLE PRECISION NOT NULL default '0.00',
  "trndes" text NOT NULL DEFAULT '',
  "trnucdnew" varchar(30) NOT NULL default '',
  "trnentddt" date  default NULL,
  "trnenttime" time NOT NULL default '00:00:00',
  "trnucdame" varchar(30) NOT NULL default '',
  "trnameddt" date  default NULL,
  "trnametime" time NOT NULL default '00:00:00',
  PRIMARY KEY  ("trnempsno","trntyp"),
  UNIQUE ("trnsno")
);

-- p_trnmast: 50 original source rows.
INSERT INTO "p_trnmast" ("trnsno","trnempsno","trntyp","trnamt","trndes","trnucdnew","trnentddt","trnenttime","trnucdame","trnameddt","trnametime") VALUES
(1,365,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(2,1123,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(3,1231,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(4,1247,E'055',10000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(5,1349,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(6,1397,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(7,151,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(8,182,E'055',7000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(9,305,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(10,311,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(11,284,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(12,336,E'055',10000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(13,338,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(14,347,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(15,414,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(16,1025,E'055',10000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(17,1445,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(18,1587,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(19,2146,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(20,2181,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(21,2229,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(22,2330,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(23,2331,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(24,2332,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(25,2334,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(26,2337,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(27,2346,E'055',3000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(28,2431,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(29,2557,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(30,2565,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(31,2608,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(32,2620,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(33,2660,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(34,2692,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(35,2694,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(36,2732,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(37,2745,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(38,2747,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(39,2787,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(40,2790,E'055',10000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(41,2828,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(42,2845,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(43,2864,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(44,2867,E'055',5000.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(45,2941,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(46,2942,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(47,2943,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(48,2945,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(49,2963,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00'),
(50,2964,E'055',0.00,E'',E'inokahr',E'2026-08-21',E'08:07:04',E'',NULL,E'00:00:00')
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('p_trnmast', 'trnsno'),
  GREATEST(COALESCE(MAX("trnsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'p_trnmast_trnsno_seq'), 1)),
  MAX("trnsno") IS NOT NULL) FROM "p_trnmast";

CREATE TABLE IF NOT EXISTS "prgmast" (
  "prgsno" SERIAL,
  "prgmodsno" INTEGER NOT NULL default '0',
  "prgsmdsno" INTEGER NOT NULL default '0',
  "prgorder" varchar(5) NOT NULL default '',
  "prglvl" char(1) default NULL,
  "prgapp" varchar(30) NOT NULL DEFAULT 'payroll-web',
  "prgnam" varchar(35) default NULL,
  "prgdes" varchar(60) default NULL,
  "prgucdnew" varchar(30) default NULL,
  "prgentddt" date default NULL,
  "prgenttime" time default NULL,
  "prgucdame" varchar(30) default NULL,
  "prgameddt" date default NULL,
  "prgametime" time default NULL,
  PRIMARY KEY  ("prgmodsno","prgsmdsno","prgorder"),
  UNIQUE ("prgsno")
);

ALTER TABLE prgmast ADD COLUMN IF NOT EXISTS prgapp varchar(30) NOT NULL DEFAULT '';
-- Current application pages are registered below after all tables exist.

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('prgmast', 'prgsno'),
  GREATEST(COALESCE(MAX("prgsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'prgmast_prgsno_seq'), 1)),
  MAX("prgsno") IS NOT NULL) FROM "prgmast";

CREATE TABLE IF NOT EXISTS "s_locmast" (
  "locsno" SERIAL,
  "locloc" varchar(6) NOT NULL default '',
  "locnam" varchar(50) default NULL,
  "loctyp" varchar(20) default NULL,
  "locad1" varchar(20) NOT NULL default '',
  "locad2" varchar(20) NOT NULL default '',
  "locad3" varchar(20) NOT NULL default '',
  "locad4" varchar(20) NOT NULL default '',
  "loctelno" varchar(20) NOT NULL default '',
  "locfaxno" varchar(20) NOT NULL default '',
  "locemail" varchar(20) NOT NULL default '',
  "locucdnew" varchar(10) default NULL,
  "locentddt" date default NULL,
  "locenttime" time default NULL,
  "locucdame" varchar(30) default NULL,
  "locameddt" date default NULL,
  "locametime" time default NULL,
  "locshlmin" DOUBLE PRECISION NOT NULL default '0.00',
  "locepfreg" varchar(15) NOT NULL default '',
  "loctinno" varchar(10) NOT NULL default '',
  "zone" varchar(5) default NULL,
  "employeer_no" INTEGER default NULL,
  "pay_mode" INTEGER default NULL,
  "Dic_off_code" INTEGER default NULL,
  "bank_code" INTEGER default NULL,
  "branch_code" INTEGER default NULL,
  "acc_no" INTEGER default NULL,
  PRIMARY KEY  ("locloc"),
  UNIQUE ("locsno")
);

-- s_locmast: 8 original source rows.
INSERT INTO "s_locmast" ("locsno","locloc","locnam","loctyp","locad1","locad2","locad3","locad4","loctelno","locfaxno","locemail","locucdnew","locentddt","locenttime","locucdame","locameddt","locametime","locshlmin","locepfreg","loctinno","zone","employeer_no","pay_mode","Dic_off_code","bank_code","branch_code","acc_no") VALUES
(1,E'MIKEFL',E'MIKE FLORA (PVT) LTD',E'',E'',E'',E'',E'',E'',E'',E'',E'',NULL,E'00:00:00',E'',NULL,E'00:00:00',120.00,E'B014659',E'104064655',E'B',14659,4,11,7135,1,123456),
(2,E'MKA',E'MIHIDU KEERTHIRATHNE',E'',E'',E'',E'',E'',E'',E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,120.00,E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(3,E'BIOTEC',E'MIKE BIOTECH ASIA  (PVT) LTD',NULL,E'',E'',E'',E'',E'',E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,120.00,E'A038552',E'114364584',E'A',38552,NULL,NULL,NULL,NULL,NULL),
(4,E'MIKINT',E'MIKE FLORA INTERNATIONAL (PVT) LTD',NULL,E'',E'',E'',E'',E'',E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,120.00,E'A021242',E'114034363',E'A',21242,NULL,NULL,NULL,NULL,NULL),
(5,E'UNI',E'MIKE UNIPAR ENERGY SYS (PVT) LTD',NULL,E'',E'',E'',E'',E'',E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,120.00,E'A038881',E'',E'A',38881,NULL,NULL,NULL,NULL,NULL),
(6,E'MFR',E'MIKE FLORA RABUKKANA  NNNN',NULL,E'',E'',E'',E'',E'',E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,120.00,E'U011232',E'',E'U',11832,4,11,7135,1,123456),
(8,E'MIAG',E'MIKE AGRO GREEN (PVT) LTD',NULL,E'',E'',E'',E'',E'',E'',E'',E'RZ',E'2025-10-24',NULL,NULL,NULL,NULL,0.00,E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,NULL),
(9,E'MILP',E'MIKE LEISURE (PVT) LTD',NULL,E'',E'',E'',E'',E'',E'',E'',E'RZ',E'2025-10-24',NULL,NULL,NULL,NULL,0.00,E'',E'',NULL,NULL,NULL,NULL,NULL,NULL,NULL)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('s_locmast', 'locsno'),
  GREATEST(COALESCE(MAX("locsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 's_locmast_locsno_seq'), 1)),
  MAX("locsno") IS NOT NULL) FROM "s_locmast";

CREATE TABLE IF NOT EXISTS "temp" (
  "densno" INTEGER NOT NULL default '0',
  "denddt" date  default NULL,
  "denlocsno" INTEGER NOT NULL default '0',
  "denaresno" INTEGER NOT NULL default '0',
  "dendepsno" INTEGER NOT NULL default '0',
  "denmacsno" INTEGER NOT NULL default '0',
  "denempmapcode" varchar(10) NOT NULL default '',
  "dlyactinhh" INTEGER NOT NULL default '0',
  "dlyactinmm" INTEGER NOT NULL default '0',
  "dlyactouthh" INTEGER NOT NULL default '0',
  "dlyactoutmm" INTEGER NOT NULL default '0',
  "otbftime" DOUBLE PRECISION NOT NULL default '0.00',
  "otaftime" DOUBLE PRECISION NOT NULL default '0.00',
  "denot1" DOUBLE PRECISION NOT NULL default '0.00',
  "denot2" DOUBLE PRECISION NOT NULL default '0.00',
  "dennoot" char(1) NOT NULL default '',
  "dentrf" char(1) NOT NULL default '',
  "denempsno" INTEGER NOT NULL default '0',
  "denattsno" INTEGER NOT NULL default '0',
  "denucdnew" varchar(12) NOT NULL default '',
  "denentddt" date  default NULL,
  "denenttime" varchar(12) NOT NULL default '',
  "denlatemin" INTEGER NOT NULL default '0',
  "nolatflg" char(1) NOT NULL default '',
  "denpayottrf" char(1) NOT NULL default '',
  "denpaylttrf" char(1) NOT NULL default '',
  "dlyadddecot" varchar(6) NOT NULL default '',
  "denattinctrf" char(1) NOT NULL default '',
  UNIQUE ("denempmapcode","dlyactinhh","dlyactinmm","dlyactouthh","dlyactoutmm")
);

-- temp: 50 original source rows.
INSERT INTO "temp" ("densno","denddt","denlocsno","denaresno","dendepsno","denmacsno","denempmapcode","dlyactinhh","dlyactinmm","dlyactouthh","dlyactoutmm","otbftime","otaftime","denot1","denot2","dennoot","dentrf","denempsno","denattsno","denucdnew","denentddt","denenttime","denlatemin","nolatflg","denpayottrf","denpaylttrf","dlyadddecot","denattinctrf") VALUES
(590706,E'2019-06-19',4,41,34,2,E'100282',6,36,16,12,39.00,0.00,39.00,0.00,E'y',E'y',437,1328188,E'inokahr',E'2019-06-20',E'14:59:42',3,E'y',E'',E'',E'',E''),
(590707,E'2019-06-19',4,41,2,2,E'101071',7,43,16,47,0.00,32.00,0.00,0.00,E'y',E'y',462,1328276,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590708,E'2019-06-19',4,41,2,2,E'101113',7,4,16,14,11.00,0.00,11.00,0.00,E'y',E'y',466,1328202,E'inokahr',E'2019-06-20',E'14:59:42',1,E'y',E'',E'',E'',E''),
(590709,E'2019-06-19',4,41,2,2,E'101121',8,2,17,4,0.00,49.00,0.00,0.00,E'y',E'y',468,1328293,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590710,E'2019-06-19',4,41,301,1,E'101217',6,46,16,13,29.00,0.00,29.00,0.00,E'y',E'y',475,1327882,E'inokahr',E'2019-06-20',E'14:59:42',2,E'y',E'',E'',E'',E''),
(590711,E'2019-06-19',4,41,33,1,E'101245',6,29,16,17,46.00,2.00,48.00,0.00,E'y',E'y',479,1327902,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590712,E'2019-06-19',4,41,33,1,E'101245',16,40,22,0,0.00,300.00,300.00,0.00,E'n',E'y',479,1328026,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590713,E'2019-06-19',4,41,333,1,E'101304',6,50,16,14,25.00,0.00,25.00,0.00,E'y',E'y',489,1327884,E'inokahr',E'2019-06-20',E'14:59:42',1,E'y',E'',E'',E'',E''),
(590714,E'2019-06-19',4,41,333,2,E'101304',17,26,22,0,0.00,274.00,274.00,0.00,E'n',E'y',489,1328305,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590715,E'2019-06-19',4,41,300,1,E'101323',6,49,16,50,26.00,35.00,61.00,0.00,E'y',E'y',495,1327984,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590716,E'2019-06-19',4,41,300,1,E'101323',16,51,22,0,0.00,300.00,300.00,0.00,E'n',E'y',495,1328008,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590717,E'2019-06-19',4,41,2,1,E'101361',7,8,16,29,7.00,14.00,21.00,0.00,E'y',E'y',503,1327935,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590719,E'2019-06-19',4,41,301,1,E'101396',6,0,16,17,75.00,2.00,77.00,0.00,E'y',E'y',551,1327905,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590718,E'2019-06-19',4,41,4,1,E'101399',7,1,16,14,14.00,0.00,14.00,0.00,E'y',E'y',512,1327886,E'inokahr',E'2019-06-20',E'14:59:42',1,E'y',E'',E'',E'',E''),
(591777,E'2019-06-19',4,41,300,0,E'101416',6,53,16,25,22.00,10.00,32.00,0.00,E'y',E'y',563,1330217,E'inokahr',E'2019-06-26',E'12:34:00',0,E'y',E'',E'',E'',E''),
(590721,E'2019-06-19',4,41,33,1,E'101457',6,56,16,35,19.00,20.00,39.00,0.00,E'y',E'y',562,1327950,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590720,E'2019-06-19',4,41,300,1,E'101475',6,55,16,26,20.00,11.00,31.00,0.00,E'y',E'y',561,1327930,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590722,E'2019-06-19',4,41,33,1,E'101493',6,35,16,19,40.00,4.00,44.00,0.00,E'y',E'y',573,1327918,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590723,E'2019-06-19',4,41,33,1,E'101493',16,43,22,0,0.00,300.00,300.00,0.00,E'n',E'y',573,1328027,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590724,E'2019-06-19',4,41,300,2,E'101508',6,48,16,23,27.00,8.00,35.00,0.00,E'y',E'y',587,1328233,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(591778,E'2019-06-19',4,41,300,0,E'101522',6,55,16,28,20.00,13.00,33.00,0.00,E'y',E'y',600,1330219,E'inokahr',E'2019-06-26',E'12:34:00',0,E'y',E'',E'',E'',E''),
(590735,E'2019-06-19',4,41,301,1,E'101546',7,6,16,14,9.00,0.00,9.00,0.00,E'y',E'y',1238,1327887,E'inokahr',E'2019-06-20',E'14:59:42',1,E'y',E'',E'',E'',E''),
(591779,E'2019-06-19',4,41,33,1,E'101573',16,48,22,0,0.00,300.00,300.00,0.00,E'y',E'y',1506,1328034,E'inokahr',E'2019-06-26',E'12:34:00',0,E'y',E'',E'',E'',E''),
(590748,E'2019-06-19',4,41,33,2,E'101576',6,30,16,12,45.00,0.00,45.00,0.00,E'y',E'y',1510,1328186,E'inokahr',E'2019-06-20',E'14:59:42',3,E'y',E'',E'',E'',E''),
(590749,E'2019-06-19',4,41,33,2,E'101576',16,48,21,59,0.00,300.00,300.00,0.00,E'n',E'y',1510,1328299,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590750,E'2019-06-19',4,41,33,2,E'101582',6,29,16,12,46.00,0.00,46.00,0.00,E'y',E'y',1521,1328183,E'inokahr',E'2019-06-20',E'14:59:42',3,E'y',E'',E'',E'',E''),
(590751,E'2019-06-19',4,41,33,2,E'101593',7,2,16,32,13.00,17.00,30.00,0.00,E'y',E'y',1533,1328252,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590752,E'2019-06-19',4,41,14,1,E'101608',7,3,16,28,12.00,13.00,25.00,0.00,E'y',E'y',1552,1327933,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590753,E'2019-06-19',4,41,14,1,E'101608',16,30,22,0,0.00,300.00,330.00,0.00,E'n',E'y',1552,1328029,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590754,E'2019-06-19',4,41,33,2,E'101622',7,0,16,12,15.00,0.00,15.00,0.00,E'y',E'y',1566,1328522,E'inokahr',E'2019-06-20',E'14:59:42',3,E'y',E'',E'',E'',E''),
(590755,E'2019-06-19',4,41,33,2,E'101622',17,0,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1566,1328524,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590756,E'2019-06-19',4,41,300,2,E'101627',6,51,16,15,24.00,0.00,24.00,0.00,E'y',E'y',1571,1328526,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590757,E'2019-06-19',4,41,33,1,E'101628',6,50,16,47,25.00,32.00,57.00,0.00,E'y',E'y',1572,1328528,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590758,E'2019-06-19',4,41,33,1,E'101628',17,0,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1572,1328530,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590760,E'2019-06-19',4,41,33,1,E'101699',6,48,16,16,27.00,1.00,28.00,0.00,E'y',E'y',1675,1327894,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590761,E'2019-06-19',4,41,33,1,E'101699',16,51,17,10,0.00,19.00,19.00,0.00,E'n',E'y',1675,1328000,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590762,E'2019-06-19',4,41,33,2,E'101701',7,3,16,33,12.00,18.00,30.00,0.00,E'y',E'y',1677,1328254,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590763,E'2019-06-19',4,41,33,2,E'101701',16,46,21,59,0.00,300.00,300.00,0.00,E'n',E'y',1677,1328301,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590764,E'2019-06-19',4,41,301,2,E'101706',6,57,16,12,18.00,0.00,18.00,0.00,E'y',E'y',1688,1328185,E'inokahr',E'2019-06-20',E'14:59:42',3,E'y',E'',E'',E'',E''),
(590765,E'2019-06-19',4,41,301,2,E'101706',16,47,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1688,1328323,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590766,E'2019-06-19',4,41,300,1,E'101735',6,16,16,17,59.00,2.00,61.00,0.00,E'y',E'y',1723,1327908,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590767,E'2019-06-19',4,41,33,2,E'101736',6,55,16,13,20.00,0.00,20.00,0.00,E'y',E'y',1724,1328192,E'inokahr',E'2019-06-20',E'14:59:42',2,E'y',E'',E'',E'',E''),
(590768,E'2019-06-19',4,41,33,2,E'101736',16,44,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1724,1328319,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590769,E'2019-06-19',4,41,300,2,E'101737',7,43,16,20,0.00,5.00,5.00,0.00,E'y',E'y',1725,1328221,E'inokahr',E'2019-06-20',E'14:59:42',28,E'n',E'',E'',E'',E''),
(590770,E'2019-06-19',4,41,33,2,E'101743',6,46,16,25,29.00,10.00,39.00,0.00,E'y',E'y',1732,1328240,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590771,E'2019-06-19',4,41,33,2,E'101743',16,48,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1732,1328306,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590772,E'2019-06-19',4,41,33,2,E'101767',7,16,16,25,0.00,10.00,10.00,0.00,E'y',E'y',1760,1328241,E'inokahr',E'2019-06-20',E'14:59:42',1,E'y',E'',E'',E'',E''),
(590773,E'2019-06-19',4,41,33,1,E'101767',16,45,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1760,1328022,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590774,E'2019-06-19',4,41,33,1,E'101770',6,32,16,18,43.00,3.00,46.00,0.00,E'y',E'y',1763,1327913,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E''),
(590775,E'2019-06-19',4,41,33,1,E'101770',16,45,22,0,0.00,300.00,300.00,0.00,E'n',E'y',1763,1328004,E'inokahr',E'2019-06-20',E'14:59:42',0,E'y',E'',E'',E'',E'')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "usdmast" (
  "usdsno" SERIAL,
  "usdcomsno" INTEGER NOT NULL default '0',
  "usdusd" varchar(8) NOT NULL default '',
  "usdpwd" VARCHAR(200),
  "usduno" INTEGER default NULL,
  "usdnam" varchar(50) default NULL,
  "usdad1" varchar(50) default NULL,
  "usdad2" varchar(50) default NULL,
  "usdad3" varchar(50) default NULL,
  "usdtel" varchar(25) default NULL,
  "usdfax" varchar(25) default NULL,
  "usdmail" varchar(25) default NULL,
  "usdnic" varchar(10) default NULL,
  "usddes" varchar(25) default NULL,
  "usducdnew" varchar(40) default NULL,
  "usdentddt" date default NULL,
  "usdenttime" time NOT NULL default '00:00:00',
  "usducdame" varchar(40) default NULL,
  "usdameddt" date default NULL,
  "usdametime" time NOT NULL default '00:00:00',
  PRIMARY KEY  ("usdusd"),
  UNIQUE ("usdsno"),
  usdactive CHAR(1) NOT NULL DEFAULT 'Y',
  usdadmin BOOLEAN NOT NULL DEFAULT false
);

-- usdmast: 11 original source rows.
INSERT INTO "usdmast" ("usdsno","usdcomsno","usdusd","usdpwd","usduno","usdnam","usdad1","usdad2","usdad3","usdtel","usdfax","usdmail","usdnic","usddes","usducdnew","usdentddt","usdenttime","usducdame","usdameddt","usdametime","usdadmin") VALUES
(3,0,E'umesh',E'pwIkkzkRCAnVM',99,E'HRM',E'',E'',E'',E'',E'',E'hr@mikeflora.com',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(23,0,E'madhu',E'pwY6bjfQbMAXM',99,E'madhu',E'',E'',E'',E'',E'',E'',E'',E'USR',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',false),
(6,0,E'rajika',E'pwYOfUEu2Zrls',99,E'',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(22,0,E'sumedha',E'pwoG6UBobec96',99,E'sumedha',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(19,0,E'nalaka',E'pwIkkzkRCAnVM',99,E'',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(11,4,E'Manuja',E'pwIkkzkRCAnVM',0,E'',E'',E'',E'',E'',E'',E'',E'',E'USR',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',false),
(21,0,E'inokahr',E'pw3qsnUYD0tUc',99,E'',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(15,0,E'nathasha',E'pws3mzxTSJCFs',99,E'NATHASHA',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(18,0,E'2000',E'pws3mzxTSJCFs',99,E'',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(17,0,E'inoka',E'pwYFwpjReVGRw',99,E'inoka',E'',E'',E'',E'',E'',E'',E'',E'ADM',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',true),
(20,0,E'ravi',E'pwrgiP1WACGfA',0,E'',E'',E'',E'',E'',E'',E'',E'',E'',NULL,NULL,E'00:00:00',NULL,NULL,E'00:00:00',false)
ON CONFLICT DO NOTHING;

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('usdmast', 'usdsno'),
  GREATEST(COALESCE(MAX("usdsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'usdmast_usdsno_seq'), 1)),
  MAX("usdsno") IS NOT NULL) FROM "usdmast";

CREATE TABLE IF NOT EXISTS "usrmast" (
  "usrsno" SERIAL,
  "usrusdsno" INTEGER NOT NULL default '0',
  "usrprgsno" INTEGER NOT NULL default '0',
  "usryn" char(1) default NULL,
  "usraddyn" char(1) default NULL,
  "usrameyn" char(1) default NULL,
  "usrdelyn" char(1) default NULL,
  "usrdisyn" char(1) default NULL,
  "usrupdyn" char(1) default NULL,
  "usrvssyn" char(1) default NULL,
  "usrucdnew" varchar(30) default NULL,
  "usrentddt" date default NULL,
  "usrenttime" time default NULL,
  "usrucdame" varchar(30) default NULL,
  "usrameddt" date default NULL,
  "usrametime" time default NULL,
  PRIMARY KEY  ("usrusdsno","usrprgsno"),
  UNIQUE ("usrsno")
);

-- Ordinary accounts receive page rights through the User Rights screen.

-- Keep generated IDs above imported IDs without rewinding existing sequences.
SELECT setval(pg_get_serial_sequence('usrmast', 'usrsno'),
  GREATEST(COALESCE(MAX("usrsno"), 1), COALESCE((SELECT last_value FROM pg_sequences
    WHERE schemaname = current_schema() AND sequencename = 'usrmast_usrsno_seq'), 1)),
  MAX("usrsno") IS NOT NULL) FROM "usrmast";

-- BEGIN WEB APP PROGRAM REGISTRATION
-- This import contains the complete setup; no second SQL file is needed.
LOCK TABLE a_sysmast, prgmast, usrmast IN SHARE ROW EXCLUSIVE MODE;

-- Remove obsolete programs and orphaned rights, keeping rights for this web app.
DELETE FROM usrmast r WHERE NOT EXISTS (
    SELECT 1 FROM prgmast p WHERE p.prgsno=r.usrprgsno AND p.prgapp='payroll-web'
);
DELETE FROM prgmast WHERE prgapp <> 'payroll-web';
CREATE UNIQUE INDEX IF NOT EXISTS prgmast_web_name ON prgmast(prgapp, prgnam) WHERE prgapp='payroll-web';

-- Keep generated IDs above rows already in the database.
SELECT setval(pg_get_serial_sequence('a_sysmast', 'syssno'),
    GREATEST(COALESCE(MAX(syssno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('a_sysmast', 'syssno')::regclass), 0), 1), true) FROM a_sysmast;
SELECT setval(pg_get_serial_sequence('prgmast', 'prgsno'),
    GREATEST(COALESCE(MAX(prgsno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('prgmast', 'prgsno')::regclass), 0), 1), true) FROM prgmast;

INSERT INTO a_sysmast(sysrtp, sysrno, sysdes) VALUES
    (32, 'WEBAPP', 'Payroll Web App'),
    (33, 'WEBPAGES', 'Application Pages')
ON CONFLICT DO NOTHING;

-- Register every business screen under Program Master / User Rights.
-- Route aliases share the same program key. Dashboard only needs View access.
-- Department and direct-transaction routes must enforce depm/noptrn in application code.
INSERT INTO prgmast(prgmodsno, prgsmdsno, prgorder, prglvl, prgnam, prgdes, prgapp, prgucdnew, prgentddt, prgenttime)
SELECT m.syssno, s.syssno, page.display_order, page.level, page.name, page.description, 'payroll-web', 'web-setup', CURRENT_DATE, LOCALTIME
FROM a_sysmast m CROSS JOIN a_sysmast s CROSS JOIN (VALUES
    ('employees', 'Employee Master', '001', 'M'),
    ('users', 'User Master', '002', 'M'),
    ('a_inqempatt', 'Attendance Correction', '003', 'M'),
    ('a_holm', 'Holiday Master', '004', 'M'),
    ('dashboard', 'Dashboard', '005', 'S'),
    ('programs', 'Program Master', '006', 'M'),
    ('rights', 'User Rights', '007', 'M'),
    ('depm', 'Department Master', '008', 'M'),
    ('noptrn', 'Direct Transactions', '009', 'M'),
    ('disppays', 'Display Pay Slip', '010', 'S'),
    ('sysenter', 'System Master', '011', 'M'),
    ('p_sysenterall', 'All Parameters', '012', 'M'),
    ('a_sysm', 'Parameter Master', '013', 'M'),
    ('p_lonm', 'Loan Master', '014', 'M'),
    ('p_ptrenter', 'Permanent Transactions', '015', 'M'),
    ('a_correctatt', 'Correct Capture In/Out', '016', 'M'),
    ('p_payslipnew', 'Pay Slip', '017', 'S'),
    ('p_lonenter', 'Transfer Loan', '018', 'M'),
    ('p_ptrenter1', 'Transfer Permanent Transactions', '019', 'M'),
    ('p_trfenter', 'Transfer Fixed Amount', '020', 'M'),
    ('a_uploadatts', 'Upload Attendance Data To Cloud', '021', 'M'),
    ('updtrn_excel', 'Upload Transactions Given Type', '022', 'M'),
    ('hstnew_payslip', 'Historical Pay Slip', '023', 'S'),
    ('p_ptrenterall', 'Permanent Transactions - All', '024', 'M'),
    ('p_payrolsht', 'Payroll Sheet', '025', 'S'),
    ('p_disppayslp', 'Employee Pay Slip', '026', 'S'),
    ('new_payslip', 'New Pay Slip', '027', 'S'),
    ('p_disppayslp_alllangempall', 'Multilingual Pay Slips', '028', 'S'),
    ('p_sysm', 'Parameter Master Maintenance', '029', 'M'),
    ('p_lonm_all', 'Loan Master - All', '030', 'M'),
    ('p_noptrn', 'Direct Transactions - All Employees', '031', 'M')
) AS page(name, description, display_order, level)
WHERE m.sysrtp=32 AND m.sysrno='WEBAPP' AND s.sysrtp=33 AND s.sysrno='WEBPAGES'
ON CONFLICT DO NOTHING;
-- END WEB APP PROGRAM REGISTRATION

-- Attendance correction setup (also available as db/migrations/001_attendance.sql).
CREATE TABLE IF NOT EXISTS "a_denmast" (
  "densno" SERIAL,
  "denddt" date  default NULL,
  "denlocsno" INTEGER NOT NULL default '0',
  "denaresno" INTEGER NOT NULL default '0',
  "dendepsno" INTEGER NOT NULL default '0',
  "denmacsno" INTEGER NOT NULL default '0',
  "denempmapcode" varchar(10) NOT NULL default '',
  "dlyactinhh" INTEGER NOT NULL default '0',
  "dlyactinmm" INTEGER NOT NULL default '0',
  "dlyactouthh" INTEGER NOT NULL default '0',
  "dlyactoutmm" INTEGER NOT NULL default '0',
  "otbftime" DOUBLE PRECISION NOT NULL default '0.00',
  "otaftime" DOUBLE PRECISION NOT NULL default '0.00',
  "denot1" DOUBLE PRECISION NOT NULL default '0.00',
  "denot2" DOUBLE PRECISION NOT NULL default '0.00',
  "dennoot" char(1) NOT NULL default '',
  "dentrf" char(1) NOT NULL default '',
  "denempsno" INTEGER NOT NULL default '0',
  "denattsno" INTEGER NOT NULL default '0',
  "denotdepsno" INTEGER NOT NULL,
  "denucdnew" varchar(12) NOT NULL default '',
  "denentddt" date  default NULL,
  "denenttime" varchar(12) NOT NULL default '',
  "denlatemin" INTEGER NOT NULL default '0',
  "nolatflg" char(1) NOT NULL default '',
  "denpayottrf" char(1) NOT NULL default '',
  "denpaylttrf" char(1) NOT NULL default '',
  "dlyadddecot" varchar(6) NOT NULL default '',
  "denattinctrf" char(1) NOT NULL default '',
  UNIQUE ("densno")
);

ALTER TABLE a_denmast ADD COLUMN IF NOT EXISTS denucdame varchar(30);
ALTER TABLE a_denmast ADD COLUMN IF NOT EXISTS denameddt date;
ALTER TABLE a_denmast ADD COLUMN IF NOT EXISTS denametime time;
CREATE INDEX IF NOT EXISTS a_denmast_employee_month ON a_denmast(denempmapcode, denddt);
SELECT setval(pg_get_serial_sequence('a_denmast', 'densno'),
    GREATEST(COALESCE(MAX(densno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('a_denmast', 'densno')::regclass), 0), 1), true) FROM a_denmast;
INSERT INTO a_sysmast(sysrtp, sysrno, sysdes) VALUES
    (32, 'WEBAPP', 'Payroll Web App'), (33, 'WEBPAGES', 'Application Pages') ON CONFLICT DO NOTHING;
INSERT INTO prgmast(prgmodsno, prgsmdsno, prgorder, prglvl, prgnam, prgdes, prgapp, prgucdnew, prgentddt, prgenttime)
SELECT m.syssno, s.syssno, '003', 'M', 'a_inqempatt', 'Attendance Correction', 'payroll-web', 'web-setup', CURRENT_DATE, LOCALTIME
FROM a_sysmast m CROSS JOIN a_sysmast s
WHERE m.sysrtp=32 AND m.sysrno='WEBAPP' AND s.sysrtp=33 AND s.sysrno='WEBPAGES'
AND NOT EXISTS (SELECT 1 FROM prgmast WHERE prgapp='payroll-web' AND prgnam='a_inqempatt');

-- Holiday Master setup (also available as db/migrations/002_holidays.sql).
CREATE TABLE IF NOT EXISTS "a_holmast" (
  "holsno" SERIAL,
  "holddt" date  default NULL,
  "holtypsno" INTEGER NOT NULL default '0',
  "holucdnew" varchar(30) NOT NULL default '',
  "holentddt" date  default NULL,
  "holenttime" time NOT NULL default '00:00:00',
  "holucdame" varchar(30) NOT NULL default '',
  "holameddt" date  default NULL,
  "holametime" time NOT NULL default '00:00:00',
  "holotrate" DOUBLE PRECISION NOT NULL default '0.00',
  UNIQUE ("holsno")
);
-- Preserve existing holidays; conflicting legacy dates must be resolved explicitly.
CREATE UNIQUE INDEX IF NOT EXISTS a_holmast_unique_date ON a_holmast(holddt);
SELECT setval(pg_get_serial_sequence('a_holmast', 'holsno'),
    GREATEST(COALESCE(MAX(holsno), 0), COALESCE(pg_sequence_last_value(pg_get_serial_sequence('a_holmast', 'holsno')::regclass), 0), 1), true) FROM a_holmast;
INSERT INTO a_sysmast(sysrtp, sysrno, sysdes) VALUES
    (32, 'WEBAPP', 'Payroll Web App'), (33, 'WEBPAGES', 'Application Pages') ON CONFLICT DO NOTHING;
INSERT INTO prgmast(prgmodsno, prgsmdsno, prgorder, prglvl, prgnam, prgdes, prgapp, prgucdnew, prgentddt, prgenttime)
SELECT m.syssno, s.syssno, '004', 'M', 'a_holm', 'Holiday Master', 'payroll-web', 'web-setup', CURRENT_DATE, LOCALTIME
FROM a_sysmast m CROSS JOIN a_sysmast s
WHERE m.sysrtp=32 AND m.sysrno='WEBAPP' AND s.sysrtp=33 AND s.sysrno='WEBPAGES'
AND NOT EXISTS (SELECT 1 FROM prgmast WHERE prgapp='payroll-web' AND prgnam='a_holm');

COMMIT;

-- Optional multilingual transaction labels.
ALTER TABLE p_sysmast ADD COLUMN IF NOT EXISTS syssin varchar(30);
ALTER TABLE p_sysmast ADD COLUMN IF NOT EXISTS systam varchar(30);

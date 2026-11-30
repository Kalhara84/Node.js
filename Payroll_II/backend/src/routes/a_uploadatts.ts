import { Router, json } from 'express';
import { wrap } from '../middleware';
import { requireScreen } from '../lib/permissions';
import { AUploadattsController as controller } from '../controllers/a_uploadatts.controller';

const router = Router();

// Allow up to 10MB JSON payload for 8MB attendance .txt files
router.use(json({ limit: '10mb' }));

// Validate attendance .txt file before uploading, and upload valid rows
router.post('/validate', requireScreen('a_uploadatts'), wrap(controller.validate));
router.post('/upload', requireScreen('a_uploadatts'), wrap(controller.upload));

// Controller-specific error handler
router.use(controller.handleError);

export default router;

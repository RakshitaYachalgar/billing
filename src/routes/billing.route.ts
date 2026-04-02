import { Router } from 'express';
import { downloadInvoicePdfHandler, listInvoicesHandler, runBillingHandler } from '../modules/billing/billing.controller';
import { requireAuth } from '../modules/auth/auth.middleware';

const router = Router();

router.use(requireAuth);
router.post('/run', runBillingHandler);
router.get('/invoices/:id/pdf', downloadInvoicePdfHandler);
router.get('/invoices', listInvoicesHandler);

export default router;

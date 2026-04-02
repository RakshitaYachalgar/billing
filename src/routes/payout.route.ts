import { Router } from 'express';
import { requireAuth } from '../modules/auth/auth.middleware';
import { listPayoutsHandler, processPayoutsHandler } from '../modules/payout/payout.controller';

const router = Router();
router.use(requireAuth);

router.get('/', listPayoutsHandler);
router.post('/process', processPayoutsHandler);

export default router;

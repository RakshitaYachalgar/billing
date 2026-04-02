import { Router } from 'express';
import { requireAuth } from '../modules/auth/auth.middleware';
import { listSubscriptionsHandler } from '../modules/subscription/subscription.controller';

const router = Router();
router.use(requireAuth);

router.get('/', listSubscriptionsHandler);

export default router;

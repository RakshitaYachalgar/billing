import { Router } from 'express';
import { requireAuth } from '../modules/auth/auth.middleware';
import { listIncentivesHandler, processIncentivesHandler } from '../modules/incentive/incentive.controller';

const router = Router();
router.use(requireAuth);

router.get('/', listIncentivesHandler);
router.post('/process', processIncentivesHandler);

export default router;

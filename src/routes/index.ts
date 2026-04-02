import { Router } from 'express';
import healthRoute from './health.route';
import platformConfigRoute from './platformConfig.route';
import subscriptionRoute from './subscription.route';
import authRoute from './auth.route';
import billingRoute from './billing.route';
import incentiveRoute from './incentive.route';
import payoutRoute from './payout.route';

const router = Router();

router.use('/', healthRoute);
router.use('/auth', authRoute);
router.use('/platform-config', platformConfigRoute);
router.use('/subscriptions', subscriptionRoute);
router.use('/billing', billingRoute);
router.use('/incentives', incentiveRoute);
router.use('/payouts', payoutRoute);

export default router;

import { Router } from 'express';
import { loginHandler } from '../modules/auth/auth.controller';

const router = Router();

router.post('/login', loginHandler);

export default router;

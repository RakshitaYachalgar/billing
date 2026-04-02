import { Router } from 'express';
import { platformConfigHandler } from '../modules/platformConfig/platformConfig.controller';

const router = Router();

router.get('/', platformConfigHandler);

export default router;

import { Request, Response } from 'express';
import { listProductionSubscriptions } from './subscription.service';

export async function listSubscriptionsHandler(_req: Request, res: Response) {
  try {
    const subscriptions = await listProductionSubscriptions();
    res.json({ subscriptions });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

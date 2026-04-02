import { Request, Response } from 'express';
import { listPayouts, processDuePayouts } from './payout.service';

export async function listPayoutsHandler(_req: Request, res: Response) {
  try {
    const payouts = await listPayouts();
    res.json({ payouts });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function processPayoutsHandler(_req: Request, res: Response) {
  try {
    const payouts = await processDuePayouts();
    res.json({ payouts });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

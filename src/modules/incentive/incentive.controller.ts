import { Request, Response } from 'express';
import { listIncentives, processInvoiceIncentives } from './incentive.service';

export async function listIncentivesHandler(_req: Request, res: Response) {
  try {
    const incentives = await listIncentives();
    res.json({ incentives });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function processIncentivesHandler(_req: Request, res: Response) {
  try {
    const incentives = await processInvoiceIncentives();
    res.json({ incentives });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

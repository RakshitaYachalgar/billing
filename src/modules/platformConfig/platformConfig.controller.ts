import { Request, Response } from 'express';
import { getActivePlatformConfig } from './platformConfig.service';

export async function platformConfigHandler(_req: Request, res: Response) {
  try {
    const config = await getActivePlatformConfig();
    res.json({ config });
  } catch (error) {
    res.status(404).json({ error: (error as Error).message });
  }
}

import prisma from '../../config/prismaClient';

export type PlatformConfig = {
  gstPercent: number;
  payoutDelayDays: number;
};

export async function getActivePlatformConfig(): Promise<PlatformConfig> {
  const config = await prisma.platform_config.findFirst({
    where: { is_active: true },
    orderBy: { created_at: 'desc' },
  });

  if (!config) {
    throw new Error('No active platform configuration found');
  }

  return {
    gstPercent: Number(config.gst_percent),
    payoutDelayDays: config.payout_delay_days,
  };
}

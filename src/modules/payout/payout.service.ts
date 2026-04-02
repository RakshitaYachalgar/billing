import { Prisma } from '@prisma/client';
import prisma from '../../config/prismaClient';

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

export async function listPayouts() {
  return prisma.payout.findMany({
    orderBy: { paid_at: 'desc' },
    include: {
      incentive: {
        include: {
          invoice: {
            select: {
              invoice_id: true,
              period_start: true,
              period_end: true,
            },
          },
        },
      },
    },
  });
}

export async function processDuePayouts() {
  const now = new Date();
  const incentives = await prisma.incentive.findMany({
    where: {
      status: 'PENDING',
      payout_date: {
        lte: now,
      },
    },
  });

  if (!incentives.length) {
    return [];
  }

  return prisma.$transaction(async (tx) => {
    const payouts: Prisma.payoutGetPayload<{}>[] = [];

    for (const incentive of incentives) {
      const totalAmount = roundCurrency(Number(incentive.mp_amount) + Number(incentive.cp_amount));

      const payout = await tx.payout.create({
        data: {
          incentive_id: incentive.incentive_id,
          amount: totalAmount,
          paid_at: now,
          status: 'SUCCESS',
        },
      });

      await tx.incentive.update({
        where: { incentive_id: incentive.incentive_id },
        data: { status: 'PAID' },
      });

      await tx.journal_entry.create({
        data: {
          tenant_id: incentive.tenant_id,
          description: 'Incentive payout',
          reference_type: 'PAYOUT',
          reference_id: payout.payout_id,
          lines: {
            create: [
              { account: 'PARTNER_PAYABLE', debit: totalAmount, credit: 0 },
              { account: 'BANK', debit: 0, credit: totalAmount },
            ],
          },
        },
      });

      payouts.push(payout);
    }

    return payouts;
  });
}

import { Prisma } from '@prisma/client';
import prisma from '../../config/prismaClient';
import { getActivePlatformConfig } from '../platformConfig/platformConfig.service';

const MP_RATE = 0.15;
const CP_RATE = 0.1;

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

export async function listIncentives() {
  return prisma.incentive.findMany({
    orderBy: { created_at: 'desc' },
    include: {
      invoice: {
        select: {
          invoice_id: true,
          period_start: true,
          period_end: true,
          generated_at: true,
        },
      },
    },
  });
}

export async function processInvoiceIncentives() {
  const config = await getActivePlatformConfig();
  const invoicesToProcess = await prisma.invoice.findMany({
    where: {
      incentives: {
        none: {},
      },
    },
    include: {
      subscription: true,
    },
  });

  if (!invoicesToProcess.length) {
    return [];
  }

  return prisma.$transaction(async (tx) => {
    const created: Prisma.incentiveGetPayload<{}>[] = [];

    for (const invoice of invoicesToProcess) {
      const revenue = Number(invoice.revenue_amount);
      const mpAmount = roundCurrency(revenue * MP_RATE);
      const cpAmount = roundCurrency(revenue * CP_RATE);
      const payoutDate = new Date(invoice.generated_at);
      payoutDate.setDate(payoutDate.getDate() + config.payoutDelayDays);

      const incentive = await tx.incentive.create({
        data: {
          sub_id: invoice.sub_id,
          tenant_id: invoice.tenant_id,
          invoice_id: invoice.invoice_id,
          mp_id: invoice.subscription?.mp_id,
          cp_id: invoice.subscription?.cp_id,
          mp_amount: mpAmount,
          cp_amount: cpAmount,
          payout_date: payoutDate,
        },
      });

      await tx.journal_entry.create({
        data: {
          tenant_id: invoice.tenant_id,
          description: 'Incentive accrual',
          reference_type: 'INCENTIVE',
          reference_id: incentive.incentive_id,
          lines: {
            create: [
              { account: 'COMMISSION_EXPENSE', debit: mpAmount + cpAmount, credit: 0 },
              { account: 'PARTNER_PAYABLE', debit: 0, credit: mpAmount + cpAmount },
            ],
          },
        },
      });

      created.push(incentive);
    }

    return created;
  });
}

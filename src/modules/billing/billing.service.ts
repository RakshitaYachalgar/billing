import { Prisma } from '@prisma/client';
import prisma from '../../config/prismaClient';
import { getActivePlatformConfig } from '../platformConfig/platformConfig.service';
import { syncProductionSubscriptionsToBillingStore } from '../production/production.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function round(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function daysBetween(start: Date, end: Date) {
  const diff = end.getTime() - start.getTime();
  return Math.max(1, Math.round(diff / MS_PER_DAY));
}

export async function runMonthlyBilling() {
  const config = await getActivePlatformConfig();
  await syncProductionSubscriptionsToBillingStore(config.gstPercent);
  const runDate = new Date();
  const invoices: Prisma.invoiceGetPayload<{}>[] = [];

  try {
    await prisma.$transaction(async (tx) => {
      const subscriptions = await tx.subscription.findMany({
        where: { status: 'ACTIVE' },
      });

      for (const subscription of subscriptions) {
        const lastInvoice = await tx.invoice.findFirst({
          where: { sub_id: subscription.sub_id },
          orderBy: { period_end: 'desc' },
        });

        const periodStart = lastInvoice ? lastInvoice.period_end : subscription.start_date;
        if (periodStart >= subscription.end_date) {
          continue;
        }

        const candidateEnd = addMonths(periodStart, 1);
        const periodEnd = candidateEnd > subscription.end_date ? subscription.end_date : candidateEnd;
        if (periodEnd <= periodStart) {
          continue;
        }

        const alreadyExists = await tx.invoice.findFirst({
          where: {
            sub_id: subscription.sub_id,
            period_start: periodStart,
          },
        });

        if (alreadyExists) {
          continue;
        }

        const daysInPeriod = daysBetween(periodStart, periodEnd);
        const dailyRate = Number(subscription.daily_rate);
        const revenueAmount = round(dailyRate * daysInPeriod, 2);
        const gstAmount = round((revenueAmount * config.gstPercent) / 100, 2);
        const totalAmount = round(revenueAmount + gstAmount, 2);

        const invoice = await tx.invoice.create({
          data: {
            sub_id: subscription.sub_id,
            tenant_id: subscription.tenant_id,
            period_start: periodStart,
            period_end: periodEnd,
            days_in_period: daysInPeriod,
            revenue_amount: revenueAmount,
            gst_amount: gstAmount,
            total_amount: totalAmount,
          },
        });

        await tx.subscription.update({
          where: { sub_id: subscription.sub_id },
          data: {
            advance_balance: round(Number(subscription.advance_balance) - totalAmount, 2),
          },
        });

        await tx.journal_entry.create({
          data: {
            tenant_id: subscription.tenant_id,
            description: 'Monthly revenue recognition',
            reference_type: 'INVOICE',
            reference_id: invoice.invoice_id,
            lines: {
              create: [
                { account: 'ADVANCE_FROM_CUSTOMER', debit: totalAmount, credit: 0 },
                { account: 'REVENUE', debit: 0, credit: revenueAmount },
                { account: 'GST_PAYABLE', debit: 0, credit: gstAmount },
              ],
            },
          },
        });

        invoices.push(invoice);
      }
    });

    await prisma.billing_run_log.create({
      data: {
        run_date: runDate,
        status: 'SUCCESS',
      },
    });
  } catch (error) {
    await prisma.billing_run_log.create({
      data: {
        run_date: runDate,
        status: 'FAILED',
      },
    });
    throw error;
  }

  return invoices;
}

export async function listRecentInvoices(limit = 20) {
  const config = await getActivePlatformConfig();
  await syncProductionSubscriptionsToBillingStore(config.gstPercent);

  return prisma.invoice.findMany({
    where: {
      subscription: {
        status: 'ACTIVE',
      },
    },
    orderBy: { generated_at: 'desc' },
    take: limit,
  });
}

export async function getInvoiceWithSubscription(invoiceId: string) {
  return prisma.invoice.findUnique({
    where: { invoice_id: invoiceId },
    include: {
      subscription: true,
    },
  });
}

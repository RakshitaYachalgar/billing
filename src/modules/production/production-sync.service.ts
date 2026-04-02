import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import prisma from '../../config/prismaClient';

type ProductionSubscriptionRow = {
  sub_id: string;
  tenant_id: string;
  tenant_name: string | null;
  cp_id: string | null;
  mp_id: string | null;
  cs_plan_name: string;
  cs_plan_currency: string | null;
  monthly_plan_amount: string | number;
  cs_status: string;
  cs_start_date: Date | string;
  cs_end_date: Date | string;
  sp_criteria: string | null;
};

export type ProductionSubscriptionSnapshot = {
  sub_id: string;
  tenant_id: string;
  tenant_name: string | null;
  cp_id: string | null;
  mp_id: string | null;
  cs_plan_name: string;
  cs_plan_currency: string;
  monthly_plan_amount: number;
  annual_billing_amount: number;
  cs_status: string;
  cs_start_date: Date;
  cs_end_date: Date;
  sp_criteria: string | null;
};

const FALLBACK_SUBSCRIPTIONS: ProductionSubscriptionSnapshot[] = [
  {
    sub_id: 'fallback-try-it',
    tenant_id: 'chr_fallback',
    tenant_name: 'Fallback Church',
    cp_id: null,
    mp_id: null,
    cs_plan_name: 'TRY IT',
    cs_plan_currency: 'INR',
    monthly_plan_amount: 0,
    annual_billing_amount: 0,
    cs_status: 'ACTIVE',
    cs_start_date: new Date(),
    cs_end_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
    sp_criteria: '30',
  },
];

let pool: Pool | null = null;

function stripWrappingQuotes(value: string | undefined) {
  if (!value) return null;
  return value.replace(/^['"]|['"]$/g, '').trim();
}

function resolvePowahaDatabaseUrl() {
  const directUrl = stripWrappingQuotes(process.env.POWAHA_DATABASE_URL);
  if (directUrl) {
    return directUrl;
  }

  const siblingEnvPath = path.resolve(process.cwd(), '../../../powaha-backend/.env');
  if (!fs.existsSync(siblingEnvPath)) {
    return null;
  }

  const parsed = dotenv.parse(fs.readFileSync(siblingEnvPath));
  return stripWrappingQuotes(parsed.DATABASE_URL);
}

function getPowahaPool() {
  if (pool) {
    return pool;
  }

  const connectionString = resolvePowahaDatabaseUrl();
  if (!connectionString) {
    return null;
  }

  pool = new Pool({
    connectionString,
  });

  return pool;
}

function toSnapshot(row: ProductionSubscriptionRow): ProductionSubscriptionSnapshot {
  const monthlyPlanAmount = Number(row.monthly_plan_amount || 0);

  return {
    sub_id: row.sub_id,
    tenant_id: row.tenant_id,
    tenant_name: row.tenant_name,
    cp_id: row.cp_id,
    mp_id: row.mp_id,
    cs_plan_name: row.cs_plan_name,
    cs_plan_currency: row.cs_plan_currency || 'INR',
    monthly_plan_amount: monthlyPlanAmount,
    annual_billing_amount: Number((monthlyPlanAmount * 12).toFixed(2)),
    cs_status: row.cs_status,
    cs_start_date: new Date(row.cs_start_date),
    cs_end_date: new Date(row.cs_end_date),
    sp_criteria: row.sp_criteria,
  };
}

function calculateTotalDays(startDate: Date, endDate: Date) {
  const milliseconds = endDate.getTime() - startDate.getTime();
  return Math.max(1, Math.round(milliseconds / (24 * 60 * 60 * 1000)));
}

function round(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

async function fetchFromPowahaDatabase() {
  const db = getPowahaPool();
  if (!db) {
    return null;
  }

  const query = `
    SELECT DISTINCT ON (cs.chr_id)
      cs.cs_id AS sub_id,
      cs.chr_id AS tenant_id,
      ch.chr_name AS tenant_name,
      ch.chr_cp_id AS cp_id,
      ch.chr_mp_id AS mp_id,
      cs.cs_plan_name,
      cs.cs_plan_currency,
      cs.cs_plan_amount AS monthly_plan_amount,
      cs.cs_status,
      cs.cs_start_date,
      COALESCE(cs.cs_end_date, cs.cs_start_date + interval '1 year') AS cs_end_date,
      sp.sp_criteria
    FROM tbl_church_subscription cs
    INNER JOIN tbl_church ch ON ch.chr_id = cs.chr_id
    LEFT JOIN tbl_subscription_plan sp ON sp.sp_id = cs.sp_id
    WHERE cs.cs_status = 'ACTIVE'
      AND COALESCE(cs.cs_end_date, cs.cs_start_date + interval '1 year') > NOW()
    ORDER BY cs.chr_id, cs.cs_start_date DESC, cs.cs_created_at DESC
  `;

  const result = await db.query<ProductionSubscriptionRow>(query);
  return result.rows.map(toSnapshot);
}

export async function fetchProductionSubscriptions() {
  try {
    const subscriptions = await fetchFromPowahaDatabase();
    if (subscriptions && subscriptions.length) {
      return subscriptions;
    }
  } catch (error) {
    console.error('Unable to fetch production subscriptions:', (error as Error).message);
  }

  return FALLBACK_SUBSCRIPTIONS;
}

export async function syncProductionSubscriptionsToBillingStore(gstPercent: number) {
  const subscriptions = await fetchProductionSubscriptions();
  const activeIds = subscriptions.map((subscription) => subscription.sub_id);

  await prisma.$transaction(async (tx) => {
    for (const subscription of subscriptions) {
      const totalDays = calculateTotalDays(subscription.cs_start_date, subscription.cs_end_date);
      const annualBillingAmount = subscription.annual_billing_amount;
      const annualRevenueAmount =
        gstPercent > -100 ? annualBillingAmount / (1 + gstPercent / 100) : annualBillingAmount;

      const billed = await tx.invoice.aggregate({
        where: { sub_id: subscription.sub_id },
        _sum: { total_amount: true },
      });

      const billedAmount = Number(billed._sum.total_amount || 0);
      const advanceBalance = Math.max(round(annualBillingAmount - billedAmount), 0);

      await tx.subscription.upsert({
        where: { sub_id: subscription.sub_id },
        update: {
          tenant_id: subscription.tenant_id,
          cp_id: subscription.cp_id,
          mp_id: subscription.mp_id,
          plan_amount: annualBillingAmount,
          currency: subscription.cs_plan_currency,
          start_date: subscription.cs_start_date,
          end_date: subscription.cs_end_date,
          total_days: totalDays,
          daily_rate: round(annualRevenueAmount / totalDays, 6),
          advance_balance: advanceBalance,
          status: subscription.cs_status,
        },
        create: {
          sub_id: subscription.sub_id,
          tenant_id: subscription.tenant_id,
          cp_id: subscription.cp_id,
          mp_id: subscription.mp_id,
          plan_amount: annualBillingAmount,
          currency: subscription.cs_plan_currency,
          start_date: subscription.cs_start_date,
          end_date: subscription.cs_end_date,
          total_days: totalDays,
          daily_rate: round(annualRevenueAmount / totalDays, 6),
          advance_balance: annualBillingAmount,
          status: subscription.cs_status,
        },
      });
    }

    if (activeIds.length) {
      await tx.subscription.updateMany({
        where: {
          status: 'ACTIVE',
          sub_id: {
            notIn: activeIds,
          },
        },
        data: {
          status: 'INACTIVE',
        },
      });
    }
  });

  return subscriptions;
}

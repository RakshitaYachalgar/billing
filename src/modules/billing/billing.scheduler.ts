import { runMonthlyBilling } from './billing.service';

const DEFAULT_INTERVAL_MINUTES = 60;

let schedulerHandle: NodeJS.Timeout | null = null;
let isRunning = false;

function getIntervalMs() {
  const envValue = Number(process.env.BILLING_RUN_INTERVAL_MINUTES);
  const minutes = Number.isFinite(envValue) && envValue > 0 ? envValue : DEFAULT_INTERVAL_MINUTES;
  return Math.max(minutes, 1) * 60 * 1000;
}

async function executeScheduledRun() {
  if (isRunning) {
    console.info('[billing-scheduler] previous run still active, skipping this cycle');
    return;
  }

  isRunning = true;
  const startTime = new Date();
  console.info(`[billing-scheduler] starting run at ${startTime.toISOString()}`);

  try {
    const invoices = await runMonthlyBilling();
    console.info(
      `[billing-scheduler] completed at ${new Date().toISOString()} (generated ${invoices.length} invoice${invoices.length === 1 ? '' : 's'})`
    );
  } catch (error) {
    console.error('[billing-scheduler] run failed:', error);
  } finally {
    isRunning = false;
  }
}

export function startBillingScheduler() {
  if (schedulerHandle) {
    console.info('[billing-scheduler] already running');
    return;
  }

  const intervalMs = getIntervalMs();
  console.info(
    `[billing-scheduler] scheduling billing runs every ${intervalMs / 60000} minute${intervalMs / 60000 === 1 ? '' : 's'}`
  );

  schedulerHandle = setInterval(() => void executeScheduledRun(), intervalMs);
  void executeScheduledRun();
}

export function stopBillingScheduler() {
  if (!schedulerHandle) {
    return;
  }
  clearInterval(schedulerHandle);
  schedulerHandle = null;
}

import app from './app';
import { startBillingScheduler } from './modules/billing/billing.scheduler';

const port = Number(process.env.PORT ?? 5000);

app.listen(port, () => {
  console.log(`Billing backend listening on http://localhost:${port}`);
  startBillingScheduler();
});

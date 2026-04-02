import { fetchProductionSubscriptions } from '../production/production.service';

export async function listProductionSubscriptions() {
  const subscriptions = await fetchProductionSubscriptions();
  if (!Array.isArray(subscriptions)) {
    return [];
  }
  return subscriptions;
}

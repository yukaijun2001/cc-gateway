import type { BackendRecord } from '../services/backend-contracts.js';

interface PlanDefaultsState {
  plans: BackendRecord[];
  subscriptions: BackendRecord[];
  orders: BackendRecord[];
}

const RETIRED_BOOTSTRAP_PLAN_ID = 'f72994c7-ca16-4e2d-99dd-4f3751baa6fb';

export function removeUnusedBootstrapPlan(state: PlanDefaultsState) {
  const plan = state.plans.find(row => row.id === RETIRED_BOOTSTRAP_PLAN_ID);
  if (!plan || state.subscriptions.some(row => row.plan_id === plan.id) || state.orders.some(row => row.plan_id === plan.id)) return;
  const untouched = plan.name === '管理员套餐'
    && plan.description === '离线部署初始化：管理员默认套餐'
    && plan.type === 'quota' && plan.currency === 'USD'
    && Number(plan.price) === 0 && Number(plan.quota_amount) === 1_000_000_000
    && Number(plan.max_concurrent) === 1 && Number(plan.sort_order ?? 0) === 0
    && plan.enabled === true && plan.recommended === false
    && (plan.features == null || (Array.isArray(plan.features) && plan.features.length === 0))
    && ['subtype', 'duration_days', 'limit_5h_usd', 'limit_1d_usd', 'limit_7d_usd', 'limit_30d_usd'].every(field => plan[field] == null);
  if (untouched) state.plans = state.plans.filter(row => row.id !== plan.id);
}

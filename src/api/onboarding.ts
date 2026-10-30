import type { OnboardingRule, OnboardingConfig, OnboardingTaskPayload } from '../pages/onboarding/onboarding-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

export type OnboardingCounts = {pending:number;running:number;imported:number;failed:number;duplicate:number;proxy_failed:number;quota_blocked:number;sk_invalid:number;reauth_required:number;paused:number;[key:string]:number|undefined};
export interface OnboardingQueueItem {id:string;status:string;session_key_hint:string;config?:JsonObject|null;task_name?:string|null;bound_proxy_display?:string|null;last_error?:string|null;attempt_count:number;created_at?:string|null;updated_at?:string|null}
export interface OnboardingQueueEvent {id:string;created_at?:string|null;session_key_hint:string;task_name?:string|null;outcome:string;proxy_display?:string|null;message?:string|null;event_type:string;queue_id?:string|null;metadata:JsonObject;[key:string]:unknown}
export interface OnboardingRun {id:string;status:string;task_name?:string|null;started_at?:string|null;finished_at?:string|null;last_error?:string|null;progress_done:number;progress_total:number;requested_count:number;succeeded_count:number;failed_count:number}
export interface OnboardingQueuePage {items?:OnboardingQueueItem[];total?:number;page:number;total_pages:number;status_counts?:Partial<OnboardingCounts>}

/** Onboarding endpoints; caller-owned DTO/query serialization is preserved. */
export function createOnboardingApi({ requestJson }: ResourceTransport) {
  return {
    saveTask: (id: string | null, method: "POST" | "PATCH", body: OnboardingTaskPayload) => requestJson<JsonValue>(id === null ? "/admin/sk-onboarding/tasks" : `/admin/sk-onboarding/tasks/${id}`, { method, body: JSON.stringify(body) }),
    listQueueStatusValuePageValuePageSize100Value: (query1: ResourceSegment, query2: ResourceSegment, query3: ResourceSegment) => requestJson<OnboardingQueuePage>(`/admin/sk-onboarding/queue?status=${query1}&page=${query2}&page_size=100${query3}`),
    listTasks: () => requestJson<{items?:OnboardingRule[];automatic_worker_enabled?:boolean}>("/admin/sk-onboarding/tasks"),
    listRunsLimit200: () => requestJson<{items?:OnboardingRun[]}>("/admin/sk-onboarding/runs?limit=200"),
    listQueueEventsLimit200: () => requestJson<{items?:OnboardingQueueEvent[]}>("/admin/sk-onboarding/queue-events?limit=200"),
    createQueue: (body: JsonObject) => requestJson<{inserted:number;duplicate:number;invalid:number}>("/admin/sk-onboarding/queue", { method: 'POST', body: JSON.stringify(body) }),
    createQueueByIdPrebind: (id1: ResourceSegment) => requestJson<{item:OnboardingQueueItem}>(`/admin/sk-onboarding/queue/${id1}/prebind`, { method: 'POST' }),
    createQueueRetry: (body: JsonObject) => requestJson<{proxy_failed:number;retried:number;queued:number}>("/admin/sk-onboarding/queue/retry", { method: 'POST', body: JSON.stringify(body) }),
    createQueueDelete: (body: JsonObject) => requestJson<{deleted:number;not_deleted:number}>("/admin/sk-onboarding/queue/delete", { method: 'POST', body: JSON.stringify(body) }),
    removeQueueById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/sk-onboarding/queue/${id1}`, { method: 'DELETE' }),
    updateQueueByIdConfig: (id1: ResourceSegment, body: JsonObject | OnboardingConfig) => requestJson<JsonValue>(`/admin/sk-onboarding/queue/${id1}/config`, { method: 'PATCH', body: JSON.stringify(body) }),
    removeTasksById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/sk-onboarding/tasks/${id1}`, { method: 'DELETE' }),
  };
}

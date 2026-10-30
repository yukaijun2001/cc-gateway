import type { DashboardFreshness } from '../overview-types.ts';
export interface MetricVolume {id?:string;label:string;n:number}
export interface MetricDistributionRow {id?:string;model:string;n:number;p50:number|null;p95:number|null}
export interface MetricDistribution {n:number;p50:number|null;p95:number|null;byModel:MetricDistributionRow[];note?:string|null}
export interface MetricsReport extends DashboardFreshness {window:string;since:string;until:string;errorRate:{total:number;ok:number;gw:number;up:number;gwRate:number;upRate:number;byReason:Array<{reason:string;source?:string|null;n:number}>};latency:MetricDistribution;firstToken:MetricDistribution;volume:{byModel:MetricVolume[];byAccount:MetricVolume[]}}

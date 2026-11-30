import type { ReactNode } from 'react';
import type { GroupRecord } from '../../api/groups.ts';
import type { AccountRecord } from './page-types.ts';
export interface AccountModelUsageData {
  today: Record<string, unknown>;
  five_hour: Record<string, unknown>;
  seven_day: Record<string, unknown>;
  thirty_day: Record<string, unknown>;
}
export interface AccountCardProps {
  row: AccountRecord; groups: GroupRecord[]; groupsPending?: boolean; onOpen(): void; onReauthorize?(): void;
  selectable?: boolean; selected?: boolean; onSelect?(selected: boolean): void;
  modelUsage?: AccountModelUsageData | null; modelUsageGeneratedAt?: string | null; accountPolicyVisible?: boolean;
  /** Page usage windows / Opus-Fable usage are still being fetched for this card. */
  usageLoading?: boolean; modelUsageLoading?: boolean;
}
export interface AccountMetricProps { label?: ReactNode; value?: ReactNode; hint?: ReactNode; tone?: string; onClick?(): void; title?: string }
export interface AccountUsageSummaryProps {
  usage?: AccountModelUsageData | null; generatedAt?: string | null; onRefresh?(): void;
  loading?: boolean; error?: ReactNode; message?: ReactNode; scopeLabel?: ReactNode;
}
export interface ProviderArtwork { label: string; logoColor: string; fillRule: 'evenodd' | 'nonzero'; path: string }

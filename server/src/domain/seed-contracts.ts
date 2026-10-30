import type { SecretEnvironment } from './secrets.js';
export type SeedRecord = Record<string, unknown>;
export interface DevelopmentProfile {
  key: string; id: string; label: string; identifier: string; password: string;
  role: string; vendor_role: string | null; login_kind: string;
  login_path: string; console_path: string; parent_profile?: string; agent_profile?: string;
}
export interface DevelopmentState { users: SeedRecord[]; vendors: SeedRecord[]; groups: SeedRecord[] }
export interface DevelopmentStore {
  init(): Promise<unknown>;
  transact<T>(operation: (state: DevelopmentState) => Promise<T>): Promise<T>;
}
export interface SeedOptions { env?: SecretEnvironment }
export interface SeedAccountResult extends SeedRecord {
  profile: string; label: string; identifier: string; expected_role: string;
  expected_vendor_role: string | null; login_kind: string; login_path: string; console_path: string;
  status: string; vendor_projection_created?: boolean;
}

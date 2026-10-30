export type ClientRecord = Record<string, unknown>;
export interface ParsedTlsYaml {
  fields: ClientRecord;
  metadata: ClientRecord;
  document: ClientRecord;
}
export interface NormalizedTlsProfile extends ClientRecord {
  name: string;
  description: string | null;
  enable_grease: boolean;
  is_default: boolean;
  ja3_string: string;
  ja3: string;
}
export interface ClientTemplateRecord extends ClientRecord {
  config?: ClientRecord | null;
}
export interface ClientDefaultsState extends ClientRecord {
  disguiseTemplates: ClientTemplateRecord[];
  tlsProfiles: ClientRecord[];
}
export interface InstallClientDefaultsOptions { timestamp?: string }
export interface InstallTlsProfileOptions extends InstallClientDefaultsOptions {
  templateId?: unknown;
  preserveExistingDefault?: boolean;
}

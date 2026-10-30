import type { OutgoingHttpHeaders } from 'node:http';
import type { SecretEnvironment } from './secrets.js';
import type { LicenseVerifierConfiguration } from './license-contracts.js';
import type { UtlsProfile } from './curl-fetch.js';
export type IntegrationRecord = Record<string, unknown>;
export interface IntegrationRequestOptions extends Omit<RequestInit, 'headers'> {
  proxyUrl?: string; headers?: OutgoingHttpHeaders;
}
export interface IntegrationFetchOptions extends IntegrationRequestOptions {
  httpVersion?: unknown; compressed?: boolean; allowConnectionHeader?: boolean;
  tlsProfile?: UtlsProfile | null; decodeResponse?: boolean; headerOrder?: unknown;
}
export type IntegrationFetch = (url: string | URL, options: IntegrationFetchOptions) => Promise<Response>;
export interface IntegrationTransportOptions {
  timeoutMs?: unknown; fetchImpl?: IntegrationFetch | null;
  fetchOptions?: IntegrationFetchOptions;
}
export interface IntegrationRequestResult {
  response: Response | null; body: unknown; error?: unknown;
}
export interface OAuthOptions extends IntegrationRecord {
  env?: SecretEnvironment; oauthFlow?: unknown; flow?: unknown;
  method?: string; scopes?: string; codeChallenge?: unknown; codeChallengeMethod?: string;
  fetchImpl?: IntegrationFetch | null; tlsProfile?: UtlsProfile | null;
  proxyUrl?: string; oauthFingerprint?: unknown;
}
export interface KafkaRuntimeInput extends IntegrationRecord {
  sasl?: IntegrationRecord | null;
}
export interface KafkaClientConfig extends IntegrationRecord {
  runtimeConfigured: boolean; enabled: unknown; restUrl: string; brokers: unknown[];
  tlsEnabled: boolean; apiKey: string | null; timeoutMs: number;
  sasl: IntegrationRecord & { username: string; password: string | null; password_readable: boolean };
}
export interface NativeKafkaConfig extends IntegrationRecord {
  brokers?: unknown; tlsEnabled?: unknown; timeoutMs?: unknown;
  sasl?: IntegrationRecord | null;
}
export interface NativeKafkaOptions {
  clientId: string; brokers: string[]; ssl: boolean; connectionTimeout: number;
  authenticationTimeout: number; requestTimeout: number; logLevel: number;
  sasl?: { mechanism: unknown; username: unknown; password: unknown } | null;
  credentialsError?: string;
}
export interface NativeKafkaProducer {
  connect(): Promise<void>; disconnect(): Promise<void>;
  send(input: { topic: unknown; messages: Array<{ key?: string; value: string | undefined }> }): Promise<unknown>;
}
export interface KafkaPublishOptions {
  config?: KafkaRuntimeInput | null; recordRuntime?: boolean;
}
export interface OfflineLicenseOptions {
  env?: SecretEnvironment; config?: LicenseVerifierConfiguration; clockSkewSec?: unknown;
}
export interface OnlineLicenseOptions {
  serverUrl?: unknown; authorizationCode?: unknown; refreshToken?: unknown;
  env?: SecretEnvironment; config?: LicenseVerifierConfiguration;
}

export interface NotConfiguredDefaults { ok: boolean; status: string; code: string; offline: boolean; message: string }
export interface OAuthHeaderDefaults { accept: string; 'content-type': string; 'user-agent': string; 'accept-encoding': string; connection: string }

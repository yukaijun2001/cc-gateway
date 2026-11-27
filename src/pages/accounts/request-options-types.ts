export interface HeaderOverride { mode: string; value: string | null }
export interface AccountValidationOptions { body: boolean; shape: boolean; shapeAutoComplete: boolean; aggressiveDisguise: boolean; forceDisguiseNonCC: boolean; normalizeTemperature: boolean; model: boolean; fastMode: boolean; strictContract?: boolean; [field: string]: unknown }
export interface AccountCleanOptions {
 ccHeaders: boolean; ccBetaFlags: boolean; systemText: boolean; metadata: boolean; toolUseTrailing: boolean; capCacheControl: boolean;
 forceCacheTtl5m?: boolean; passthroughMaxTokens?: boolean; normalizeSystemToBlocks?: boolean; canonicalizeNonCCTools: boolean;
 thirdPartyAppCompat?: boolean; thirdPartyToolNameRewrite?: boolean; convertOpenAIFunctionTools?: boolean; passthroughHeaders?: boolean;
 thinkingHistoryPolicy?: string; systemRewriteEnabled: boolean; systemRewriteRules: string; blockedAnthropicBetaFlags: string[];
 [field: string]: unknown;
}
export interface AccountRequestOptions {
 validate: AccountValidationOptions; clean: AccountCleanOptions;
 override: {userAgent: HeaderOverride; anthropicVersion: HeaderOverride; anthropicBeta: HeaderOverride; extraHeaders: Record<string, unknown>};
 events: {emitTengu: boolean}; pool: {heartbeatShortcut?: boolean; ignoreAccountErrorCooldown?: boolean};
 billing: {accountSwitchCacheCredit: boolean; minCacheCreationTokens: number; maxCreditTokens: number | null; maxCreditsPerSwitch?: number};
 canonicalCcMessages: boolean; contextGuard?: ContextGuardSettings; [field: string]: unknown;
}
export type ContextGuardMode = 'auto';
export interface ContextGuardSettings { enabled: boolean; mode: ContextGuardMode; limitTokens: number; targetTokens: number }

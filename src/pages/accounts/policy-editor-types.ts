import type { ComponentType, ReactNode } from 'react';
import type { AccountPolicy } from './account-types.ts';
import type { AccountRequestOptions, HeaderOverride } from './request-options-types.ts';
export interface AccountPolicyEditorProps {value: AccountPolicy; onChange(value: AccountPolicy): void; compact?: boolean; provider?: string; backend?: string; vendorLimited?: boolean}
export interface AccountRequestOptionsEditorProps {authKind: string; provider?: string; value: AccountRequestOptions; onChange(value: AccountRequestOptions): void}
export interface AccountNumberInputProps {label: ReactNode; hint?: ReactNode; value: number; onChange(value: number): void; min?: number; max?: number; step?: number; placeholder?: string; zeroIsUnlimited?: boolean}
export interface AccountOptionWarningProps {authKind: string; fieldId: string}
export interface AccountOptionToggleProps extends AccountOptionWarningProps {label: ReactNode; checked?: boolean; onChange(value: boolean): void; disabled?: boolean; reason?: ReactNode}
export interface AccountHeaderOverrideProps extends AccountOptionWarningProps {label: string; value: HeaderOverride; onChange(value: HeaderOverride): void; withAppend?: boolean}
export interface PolicyEditorDependencies {SystemRewriteEditor: ComponentType<{enabled: boolean; rules: string; onChange(enabled: boolean, rules: string): void}>; betaFlagPattern: RegExp}

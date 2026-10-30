import type {ComponentType,ReactNode,MouseEventHandler} from 'react';
import type {OnboardingQueueEvent} from '../../api/onboarding.ts';
import type {AccountRequestOptionsEditorProps} from '../accounts/policy-editor-types.ts';
import type {OnboardingConfig,OnboardingRuleDraft,OnboardingRule,AccountPolicy} from './onboarding-types.ts';
import type {DisguiseTemplate} from '../accounts/account-detail-panels-types.ts';
import type {ImportProxy,ProxyRun,ProxyRunState,ProxyPreview} from '../accounts/create-account-types.ts';
export interface OnboardingGroup {id:string;name:string}
export interface OnboardingHintRow {label:string;value?:ReactNode;tone?:string}
export type OnboardingBindingEvent = OnboardingQueueEvent;
export interface OnboardingTaskEditorProps {draft:OnboardingRuleDraft;tasks:OnboardingRule[];templates:DisguiseTemplate[];groups:OnboardingGroup[];proxies:ImportProxy[];workerEnabled:boolean;onChange(value:OnboardingRuleDraft):void;onPolicyChange(key:string,value:string|number):void;onGroupToggle(id:string,checked:boolean):void;onDeleteTask():unknown;busy:boolean}
export interface OnboardingQueueConfigProps {value:OnboardingConfig;templates:DisguiseTemplate[];groups:OnboardingGroup[];proxies:ImportProxy[];onChange(value:OnboardingConfig):void;onPolicyChange(key:string,value:string|number):void;onGroupToggle(id:string,checked:boolean):void}
export interface OnboardingSectionProps {number:string;title:string;caption:string;children?:ReactNode}
export interface OnboardingGroupsProps {groups:OnboardingGroup[];selected:string[];onToggle(id:string,checked:boolean):void}
export interface OnboardingPolicyProps {policy:AccountPolicy;onChange(key:string,value:string|number):void}
export interface OnboardingHintProps {hint:string;rows:OnboardingHintRow[];className?:string}
export interface OnboardingStatisticProps {label:string;value:number;tone?:string}
export interface OnboardingActionProps {label:string;children?:ReactNode;onClick?:MouseEventHandler<HTMLButtonElement>;disabled?:boolean;danger?:boolean}
export interface OnboardingBindingLogsProps {items:OnboardingBindingEvent[];loading:boolean}
export interface OnboardingComponentDependencies {
 Components:{
  Ck:ComponentType<{content:ReactNode;children:ReactNode}>;
  Pf:ComponentType<AccountRequestOptionsEditorProps>;
  Yk:ComponentType<{compact:boolean;run:ProxyRun;stopping:boolean;onStop():void}>;
  m6:ComponentType<{size:number}>;sS:ComponentType<{size:number}>;i_:ComponentType<{size:number}>;pd:ComponentType<{size:number}>;
  ete:ComponentType<{size:number;className:string}>;Pl:ComponentType<{size:number;className:string}>;
 };
 Vk(config:{resumeLatest:boolean;onFinished(run:ProxyRun):void}):ProxyRunState;
 Jk(run:ProxyRun):string;
 mte(draft:OnboardingRuleDraft):string|null;
 pte(task:OnboardingRule):OnboardingRuleDraft;
 fte():OnboardingRuleDraft;
 vte(proxies:ImportProxy[],query:string,assignedId:string|null,excludeAssigned:boolean):ImportProxy|null;
 iS(proxy:ImportProxy):string;
 gy(template:DisguiseTemplate):string;
 xte(policy:AccountPolicy,key:string,fallback:number):string;
 eN:AccountPolicy;
 LT(event:OnboardingBindingEvent):OnboardingHintRow[];
 aS(event:OnboardingBindingEvent):string;
 Ml(value?:string|null):string;
}
export type OnboardingProxyPreview = ProxyPreview;

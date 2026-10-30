import type { ComponentType, ReactNode } from 'react';
import type { OnboardingHintRow } from './onboarding-component-types.ts';
export type { OnboardingHintRow } from './onboarding-component-types.ts';
import type { OnboardingCounts, OnboardingQueueItem, OnboardingQueueEvent } from '../../api/onboarding.ts';
import type { GroupRecord } from '../../api/groups.ts';
import type { CreateDisguiseTemplate, ImportProxy } from '../accounts/create-account-types.ts';
import type { OnboardingConfig, OnboardingRule, OnboardingRuleDraft, SessionKeyEntry, OnboardingTaskPayload } from './onboarding-types.ts';
interface IconProps {size?:number;className?:string}
interface ConfigProps {value:OnboardingConfig;templates:CreateDisguiseTemplate[];groups:GroupRecord[];proxies:ImportProxy[];onChange(value:OnboardingConfig):void;onPolicyChange(key:string,value:string|number):void;onGroupToggle(id:string,checked:boolean):void}
interface RuleProps {draft:OnboardingRuleDraft;tasks:OnboardingRule[];templates:CreateDisguiseTemplate[];groups:GroupRecord[];proxies:ImportProxy[];workerEnabled:boolean;onChange(value:OnboardingRuleDraft):void;onPolicyChange(key:string,value:string|number):void;onGroupToggle(id:string,checked:boolean):void;onDeleteTask():void;busy:boolean}
export interface OnboardingPageDependencies {
 Components: Record<'Xee'|'Pl'|'ite'|'pd'|'a_'|'lte'|'i_'|'ste'|'kT'|'tp'|'Zee'|'ate'|'f6'|'jT'|'tte'|'wT'|'ST',ComponentType<IconProps>> & {
  Bte:ComponentType<ConfigProps>;_te:ComponentType<RuleProps>;
  Ql:ComponentType<{label:string;value:number;tone?:string}>;
  Vo:ComponentType<{label:string;onClick():void;disabled?:boolean;danger?:boolean;children?:ReactNode}>;
  l_:ComponentType<{hint:string;rows:OnboardingHintRow[];className?:string}>;
  jte:ComponentType<{items:OnboardingQueueEvent[];loading:boolean}>;
  Ck:ComponentType<{content:ReactNode;children:ReactNode}>;
  bd:ComponentType<{open:boolean;title:ReactNode;width:number;onClose():void;footer?:ReactNode;children?:ReactNode}>;
 };
 OT:OnboardingCounts;DT:Record<string,string>;ET:Record<string,string>;np:Set<string>;
 mT(value:OnboardingQueueItem|null):OnboardingConfig;pT():OnboardingRuleDraft;
 s6(value:string):SessionKeyEntry[];XZ(value:string):string[];yte(filter:string,failed:string):readonly string[];
 G0(counts:OnboardingCounts,filter:string):number;At:{confirm(message:ReactNode,options?:{danger?:boolean}):Promise<boolean>};
 Up(value:OnboardingQueueItem):string;eee(value:OnboardingRule):OnboardingRuleDraft;wte(value:OnboardingRuleDraft):OnboardingTaskPayload;
 MT(value:OnboardingQueueItem):OnboardingHintRow[];K0(value:OnboardingQueueItem):string;PT(value:OnboardingQueueItem):boolean;
 df(value:string):string;Zj(value:string):string;sp(value:OnboardingRule):string;ip(value:OnboardingRule):string;ap(value:OnboardingRule):string;Uv(value:OnboardingRule,worker:boolean):string;
 Ml(value?:string|null):string;AT(value:string):string;TT(value:string):string;
 QZ(value:string,index:number,replacement:string):string;ZZ(value:string,index:number):string;Cte(value:OnboardingRuleDraft):boolean;
}

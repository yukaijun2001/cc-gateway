import {isPlatformAdministrator as yl,isVendor as si,isVendorAdministrator as Eu,isVendorAgent,canViewAccountPool as fy} from '../permissions/console-access.ts';
import type {AccessSubject} from '../permissions/console-access.ts';
import type {LucideIcon} from 'lucide-react';
import {Activity,Archive,BarChart3,Bell,Building2,ClipboardList,Cpu,FileText,Fingerprint,Gauge,KeyRound,Layers,LayoutGrid,ListTree,Megaphone,Monitor,Network,Package,Receipt,ScrollText,Send,Server,Settings,ShieldAlert,ShieldCheck,Shuffle,SlidersHorizontal,Tags,Users,WandSparkles,Workflow,Globe} from 'lucide-react';
const navigationIcons:Record<string,LucideIcon> = {
    "/": LayoutGrid,
    "/usage": BarChart3,
    "/logs": ScrollText,
    "/clients": KeyRound,
    "/plans": Package,
    "/billing": Receipt,
    "/settings": Settings,
    "/admin": LayoutGrid,
    "/admin/accounts": Server,
    "/admin/archived-accounts": Archive,
    "/admin/policy-templates": ListTree,
    "/admin/onboarding": WandSparkles,
    "/admin/cc-disguise": ShieldCheck,
    "/admin/tls-profiles": Fingerprint,
    "/admin/groups": Layers,
    "/admin/claude-openai-model-mappings": Shuffle,
    "/admin/users": Users,
    "/admin/vendors": Building2,
    "/admin/plans": Tags,
    "/admin/campaigns": Megaphone,
    "/admin/logs": ScrollText,
    "/admin/log-export": Send,
    "/admin/moderation-logs": ShieldAlert,
    "/admin/key-usage": KeyRound,
    "/admin/metrics": Activity,
    "/admin/account-lifecycle": Workflow,
    "/admin/alerts": Bell,
    "/admin/audit": ClipboardList,
    "/admin/proxies": Network,
    "/admin/system": SlidersHorizontal,
    "/admin/host-monitor": Cpu,
    "/admin/system-monitor": Monitor,
    "/admin/kibana": FileText,
    "/admin/vendor-usage": Gauge
};
export function navigationIcon(path:string):LucideIcon {
    return navigationIcons[path] ?? Globe
}
export interface NavigationItem {label:string;path:string}
export interface NavigationSection {title:string;items:NavigationItem[]}
export interface NavigationOptions {openaiFeaturesEnabled?:boolean}
const pA = [{
        title: "概览",
        items: [{
            label: "总览",
            path: "/"
        }, {
            label: "用量",
            path: "/usage"
        }, {
            label: "请求日志",
            path: "/logs"
        }]
    }, {
        title: "接入",
        items: [{
            label: "令牌管理",
            path: "/clients"
        }]
    }, {
        title: "账户",
        items: [{
            label: "套餐",
            path: "/plans"
        }, {
            label: "账单",
            path: "/billing"
        }, {
            label: "设置",
            path: "/settings"
        }]
    }],
    Q9 = [{
        title: "运营",
        items: [{
            label: "总览",
            path: "/admin"
        }, {
            label: "账号池",
            path: "/admin/accounts"
        }, {
            label: "已归档账号",
            path: "/admin/archived-accounts"
        }, {
            label: "策略模板",
            path: "/admin/policy-templates"
        }, {
            label: "自动上号",
            path: "/admin/onboarding"
        }, {
            label: "CC 伪装模板",
            path: "/admin/cc-disguise"
        }, {
            label: "TLS 指纹",
            path: "/admin/tls-profiles"
        }, {
            label: "账号组",
            path: "/admin/groups"
        }, {
            label: "GPT模型映射",
            path: "/admin/claude-openai-model-mappings"
        }, {
            label: "用户与客户端",
            path: "/admin/users"
        }, {
            label: "供应商",
            path: "/admin/vendors"
        }]
    }, {
        title: "计费",
        items: [{
            label: "套餐与价格",
            path: "/admin/plans"
        }, {
            label: "推广活动",
            path: "/admin/campaigns"
        }]
    }, {
        title: "观测",
        items: [{
            label: "请求日志",
            path: "/admin/logs"
        }, {
            label: "日志推送",
            path: "/admin/log-export"
        }, {
            label: "审核日志",
            path: "/admin/moderation-logs"
        }, {
            label: "Key 用量",
            path: "/admin/key-usage"
        }, {
            label: "指标",
            path: "/admin/metrics"
        }, {
            label: "账号生命周期",
            path: "/admin/account-lifecycle"
        }, {
            label: "告警中心",
            path: "/admin/alerts"
        }, {
            label: "审计日志",
            path: "/admin/audit"
        }]
    }, {
        title: "系统",
        items: [{
            label: "代理配置",
            path: "/admin/proxies"
        }, {
            label: "系统",
            path: "/admin/system"
        }, {
            label: "宿主机监控",
            path: "/admin/host-monitor"
        }, {
            label: "系统监控",
            path: "/admin/system-monitor"
        }, {
            label: "系统日志",
            path: "/admin/kibana"
        }]
    }],
    xA = [{
        title: "运营",
        items: [{
            label: "账号池",
            path: "/admin/accounts"
        }, {
            label: "已归档账号",
            path: "/admin/archived-accounts"
        }, {
            label: "代理配置",
            path: "/admin/proxies"
        }]
    }, {
        title: "观测",
        items: [{
            label: "用量",
            path: "/usage"
        }, {
            label: "用量统计",
            path: "/admin/vendor-usage"
        }]
    }],
    Z9 = {
        title: "观察",
        items: [{
            label: "账号池",
            path: "/admin/accounts"
        }]
    };
function filterNavigation(e:NavigationSection[],t:NavigationOptions) {
    return t.openaiFeaturesEnabled ? e : e.map(r => ({
        ...r,
        items: r.items.filter(s => s.path !== "/admin/claude-openai-model-mappings")
    })).filter(r => r.items.length > 0)
}
export function consoleNavigation(e:AccessSubject,t:string,r:NavigationOptions={}) {
    return yl(e) && t === "admin" ? filterNavigation(Q9, r) : Eu(e) || isVendorAgent(e) ? xA.map(s => s.title === "运营" ? {
        ...s,
        items: [...s.items, {
            label: isVendorAgent(e) ? "下属供应商管理" : "子账号管理",
            path: "/admin/vendors"
        }]
    } : s) : si(e) ? xA : !yl(e) && fy(e) ? [...pA, Z9] : pA
}
export function consoleRoleLabel(e:AccessSubject,t:string) {
    return yl(e) && t === "admin" ? "管理员控制台" : isVendorAgent(e) ? "总代理控制台" : Eu(e) ? "供应商管理员控制台" : si(e) ? "供应商控制台" : !yl(e) && fy(e) ? "账号观察员控制台" : "用户控制台"
}

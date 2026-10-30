// Exact dynamic boundary inventory. Constructors move into resource implementations;
// the surrounding effects/render trees and post-response behavior are untouched.
export const dynamicResourceSeams = [
  {
    "part": "262-GZ.js",
    "before": "Q(sr)",
    "after": "outboundProxiesResources.listValue(sr)",
    "kind": "request"
  },
  {
    "part": "265-fT.js",
    "before": "Q(`${Hp}/${e}?states=failed,slow,disabled&limit=500`)",
    "after": "outboundProxiesResources.failedRunItems(e)",
    "kind": "request"
  },
  {
    "part": "266-Vk.js",
    "before": "Q(`${Hp}/latest`)",
    "after": "outboundProxiesResources.latestRun()",
    "kind": "request"
  },
  {
    "part": "266-Vk.js",
    "before": "Q(`${Hp}/${x}?limit=1`)",
    "after": "outboundProxiesResources.run(x)",
    "kind": "request"
  },
  {
    "part": "266-Vk.js",
    "before": "Q(y, {\n                    method: \"POST\",\n                    body: JSON.stringify(b)\n                })",
    "after": "outboundProxiesResources.startRun(y, b)",
    "kind": "request"
  },
  {
    "part": "266-Vk.js",
    "before": "Q(`${Hp}/${r.id}/cancel`, {\n                        method: \"POST\",\n                        body: \"{}\"\n                    })",
    "after": "outboundProxiesResources.cancelRun(r.id)",
    "kind": "request"
  },
  {
    "part": "276-fee.js",
    "before": "Q(nn)",
    "after": "outboundProxiesResources.listValue(nn)",
    "kind": "request"
  },
  {
    "part": "276-fee.js",
    "before": "Q(sr ? \"/admin/oauth-accounts/import-si-token/batch\" : \"/admin/oauth-accounts/import-access-token/batch\", {\n                    method: \"POST\",\n                    body: JSON.stringify((sr ? TZ : MZ)({\n                        entries: Pr.entries,\n                        expiresAt: ee,\n                        outboundProxyMode: b,\n                        outboundProxyId: j,\n                        ccTemplateId: Yh(cr),\n                        groupIds: Zt,\n                        policy: Gt(),\n                        options: o ? void 0 : Yt,\n                        ...sr ? {\n                            overwriteExisting: Wt,\n                            replaceOutboundProxy: Wt && rt\n                        } : {}\n                    }))\n                })",
    "after": "oauthAccountsResources.importTokens(sr ? \"si\" : \"access\", (sr ? TZ : MZ)({\n                        entries: Pr.entries,\n                        expiresAt: ee,\n                        outboundProxyMode: b,\n                        outboundProxyId: j,\n                        ccTemplateId: Yh(cr),\n                        groupIds: Zt,\n                        policy: Gt(),\n                        options: o ? void 0 : Yt,\n                        ...sr ? {\n                            overwriteExisting: Wt,\n                            replaceOutboundProxy: Wt && rt\n                        } : {}\n                    }))",
    "kind": "request"
  },
  {
    "part": "282-Dee.js",
    "before": "Q(Nr)",
    "after": "oauthAccountsResources.list(Nr)",
    "kind": "request"
  },
  {
    "part": "298-ute.js",
    "before": "Q(m.id ? `/admin/account-policy-templates/${m.id}` : \"/admin/account-policy-templates\", {\n                        method: m.id ? \"PATCH\" : \"POST\",\n                        body: JSON.stringify({\n                            name: m.name.trim(),\n                            description: m.description.trim() || null,\n                            group_ids: m.group_ids,\n                            policy: m.policy,\n                            account_options: m.account_options\n                        })\n                    })",
    "after": "policyTemplatesResources.save(m.id ? `${m.id}` : null, m.id ? \"PATCH\" : \"POST\", {\n                            name: m.name.trim(),\n                            description: m.description.trim() || null,\n                            group_ids: m.group_ids,\n                            policy: m.policy,\n                            account_options: m.account_options\n                        })",
    "kind": "request"
  },
  {
    "part": "314-Ste.js",
    "before": "Q(se, {\n                    method: Ct.id ? \"PATCH\" : \"POST\",\n                    body: JSON.stringify(wte(Ct))\n                })",
    "after": "onboardingResources.saveTask(se, Ct.id ? \"PATCH\" : \"POST\", wte(Ct))",
    "kind": "request"
  },
  {
    "part": "358-ene.js",
    "before": "Q(Vre(u), {\n            signal: M.signal\n        })",
    "after": "monitoringResources.lifecycle(u, M.signal)",
    "kind": "request"
  },
  {
    "part": "262-GZ.js",
    "before": "const sr = `/admin/outbound-proxies?${tr.toString()}`",
    "after": "const sr = tr.toString()",
    "kind": "constructor"
  },
  {
    "part": "276-fee.js",
    "before": "const nn = `/admin/outbound-proxies?${Ve.toString()}`",
    "after": "const nn = Ve.toString()",
    "kind": "constructor"
  },
  {
    "part": "282-Dee.js",
    "before": "if (d) return \"/admin/oauth-accounts\";",
    "after": "if (d) return \"\";",
    "kind": "constructor"
  },
  {
    "part": "282-Dee.js",
    "before": "`/admin/oauth-accounts?${U.toString()}`",
    "after": "U.toString()",
    "kind": "constructor"
  },
  {
    "part": "314-Ste.js",
    "before": "const se = Ct.id ? `/admin/sk-onboarding/tasks/${Ct.id}` : \"/admin/sk-onboarding/tasks\";",
    "after": "const se = Ct.id ? `${Ct.id}` : null;",
    "kind": "constructor"
  },
  {
    "part": "266-Vk.js",
    "before": "async (b, y = Hp) =>",
    "after": "async (b, y = \"selected\") =>",
    "kind": "constructor"
  },
  {
    "part": "293-Uee.js",
    "before": "cr.start({}, \"/admin/outbound-proxies/test-all-disable-failed\")",
    "after": "cr.start({}, \"disable-failed\")",
    "kind": "constructor"
  },
  {
    "part": "265-fT.js",
    "before": "const WZ = 2e3,\n    Hp = \"/admin/outbound-proxies/test-runs\";",
    "after": "const WZ = 2e3;",
    "kind": "constructor"
  },
  {
    "part": "357-D6.js",
    "before": "function Vre(e) {\n    return `/admin/account-lifecycle?${new URLSearchParams({from:e.from,to:e.to}).toString()}`\n}",
    "after": "",
    "kind": "constructor"
  }
];

export function replaceDynamicResourceApiCalls(source) {
  for (const { part, before, after } of dynamicResourceSeams) {
    const start = source.indexOf('// Original page source: ' + part + '\n');
    const next = source.indexOf('// Original page source: ', start + 1);
    const end = next === -1 ? source.length : next;
    const section = source.slice(start, end);
    if (start === -1 || section.split(before).length !== 2) throw new Error('Dynamic resource boundary changed: ' + part + ' ' + before);
    source = source.slice(0, start) + section.replace(before, after) + source.slice(end);
  }
  return source;
}

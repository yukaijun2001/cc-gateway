import {OAuthTokenImportError} from './oauth-token-import.mjs';

const fail=message=>{throw new OAuthTokenImportError(400,'invalid_system_rewrite',message);};
const fields=new Set(['name','find','replace','regex','flags','enabled']);
function rules(text) {
 if(typeof text!=='string'||text.length>32768)fail('规则必须是文本，长度上限 32768');
 const parsed=[];
 for(const [index,line] of text.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  try {
   const rule=JSON.parse(line);
   if(!rule||Array.isArray(rule)||typeof rule!=='object'||Object.keys(rule).some(key=>!fields.has(key)))throw Error('仅支持 name/find/replace/regex/flags/enabled');
   if(typeof rule.find!=='string'||!rule.find.length||rule.find.length>1024)throw Error('find 必须是 1–1024 字符');
   if(typeof rule.replace!=='string'||rule.replace.length>4096)throw Error('replace 必须是文本，长度上限 4096');
   if(rule.name!==undefined&&(typeof rule.name!=='string'||rule.name.length>80))throw Error('name 必须是文本，长度上限 80');
   for(const key of ['regex','enabled'])if(rule[key]!==undefined&&typeof rule[key]!=='boolean')throw Error(`${key} 必须是 true/false`);
   const flags=rule.flags??'g';
   if(typeof flags!=='string'||!/^[gims]*$/.test(flags)||new Set(flags).size!==flags.length)throw Error('flags 仅支持不重复的 g/i/m/s');
   if(!rule.regex&&flags!=='g')throw Error('纯文本匹配不支持 flags');
   if(rule.regex)new RegExp(rule.find,flags); // Compile only; no untrusted pattern is executed here.
   if(parsed.length>=32)throw Error('规则数量上限 32');
   parsed.push({...rule,flags});
  }catch(error){fail(`第 ${index+1} 行：${error.message}`);}
 }
 return parsed;
}
const identity=rule=>JSON.stringify([rule.find,rule.replace,rule.regex===true,rule.flags,rule.enabled!==false]);

/** Keep the editor's options shape and validate all rows before committing. */
export function systemRewriteUpdates(accounts,input) {
 if(!['append','replace'].includes(input.mode))fail('规则更新方式无效');
 if(typeof input.enabled!=='boolean')fail('enabled 必须是 true/false');
 const incoming=rules(input.rules);
 return accounts.map(account=>{
  const options=account.options??{},clean=options.clean??{};
  let text=input.rules.trim();
  if(input.mode==='append'){
   const existing=typeof clean.systemRewriteRules==='string'?clean.systemRewriteRules:'';
   const seen=new Set(rules(existing).map(identity)),lines=[existing.trim()].filter(Boolean);
   for(const rule of incoming)if(!seen.has(identity(rule))){seen.add(identity(rule));lines.push(JSON.stringify(rule));}
   text=lines.join('\n');rules(text);
  }
  return {account,options:{...options,clean:{...clean,systemRewriteEnabled:input.enabled,systemRewriteRules:text}}};
 });
}

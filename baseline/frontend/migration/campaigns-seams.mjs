import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {campaignsCatalog} from './campaigns-catalog.mjs';
export const campaignsImports = "import {CampaignsPage as tre,CampaignToast as Zte,CampaignStatistic as V0} from '/src/pages/campaigns/campaigns.tsx';\nimport {JT,J0,VT,YT,ere} from '/src/pages/campaigns/campaign-helpers.ts';\n";
export const campaignsFactory = '';
export function campaignsEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of campaignsCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Campaigns boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Campaigns boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceCampaigns(source) {
  for(const edit of campaignsEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return campaignsImports+source+campaignsFactory;
}

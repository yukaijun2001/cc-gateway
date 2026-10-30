import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {modelPricingCatalog} from './model-pricing-catalog.mjs';
export const modelPricingImports = "import {createModelPricingPage} from '/src/pages/model-pricing/model-pricing.tsx';\nimport {KT,S6,WT} from '/src/pages/model-pricing/model-pricing-helpers.ts';\n";
export const modelPricingFactory = '\nconst {ModelPricingPage: Jte} = createModelPricingPage({At});\n';
export function modelPricingEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of modelPricingCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Model pricing boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Model pricing boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceModelPricing(source) {
  for(const edit of modelPricingEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return modelPricingImports+source+modelPricingFactory;
}

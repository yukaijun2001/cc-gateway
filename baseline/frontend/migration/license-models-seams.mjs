import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {licenseModelsCatalog} from './license-models-catalog.mjs';
export const licenseModelsImports = "import {LicenseModelsDialog as kne} from '/src/pages/license-models/license-models.tsx';\nimport {jP,Sne} from '/src/pages/license-models/license-model-helpers.ts';\n";
export const licenseModelsFactory = '';
export function licenseModelsEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of licenseModelsCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('License models boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('License models boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceLicenseModels(source) {
  for(const edit of licenseModelsEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return licenseModelsImports+source+licenseModelsFactory;
}

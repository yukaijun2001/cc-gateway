/** Scope-aware ESTree free-reference audit, used on the assembled production console. */
export function unboundReferences(ast, globals = []) {
  const allowed = new Set(globals), references = [];
  const scope = (parent, kind) => ({ parent, kind, bindings: new Set() });
  const root = scope(null, 'program');
  const declare = (name, current, kind) => {
    if (kind === 'var') while (current.parent && !['function', 'program'].includes(current.kind)) current = current.parent;
    current.bindings.add(name);
  };
  function pattern(node, current, kind = 'let') {
    if (!node) return;
    if (node.type === 'Identifier') declare(node.name, current, kind);
    else if (node.type === 'RestElement') pattern(node.argument, current, kind);
    else if (node.type === 'AssignmentPattern') { pattern(node.left, current, kind); visit(node.right, current); }
    else if (node.type === 'ArrayPattern') node.elements.forEach(item => pattern(item, current, kind));
    else if (node.type === 'ObjectPattern') for (const property of node.properties) {
      if (property.type === 'RestElement') pattern(property.argument, current, kind);
      else { if (property.computed) visit(property.key, current); pattern(property.value, current, kind); }
    }
  }
  function visit(node, current) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(item => visit(item, current)); return; }
    switch (node.type) {
      case 'Identifier': references.push({ name: node.name, start: node.start, scope: current }); return;
      case 'ImportDeclaration': for (const specifier of node.specifiers) declare(specifier.local.name, current, 'const'); return;
      case 'VariableDeclaration': for (const declaration of node.declarations) { pattern(declaration.id, current, node.kind); visit(declaration.init, current); } return;
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        if (node.type === 'FunctionDeclaration' && node.id) declare(node.id.name, current, 'let');
        const local = scope(current, 'function');
        if (node.type !== 'ArrowFunctionExpression') local.bindings.add('arguments');
        if (node.id) local.bindings.add(node.id.name);
        node.params.forEach(param => pattern(param, local)); visit(node.body, local); return;
      }
      case 'ClassDeclaration':
      case 'ClassExpression': {
        if (node.type === 'ClassDeclaration' && node.id) declare(node.id.name, current, 'let');
        const local = scope(current, 'class'); if (node.id) local.bindings.add(node.id.name);
        visit(node.superClass, current); visit(node.body, local); return;
      }
      case 'BlockStatement': visit(node.body, scope(current, 'block')); return;
      case 'StaticBlock': visit(node.body, scope(current, 'function')); return;
      case 'CatchClause': { const local = scope(current, 'block'); pattern(node.param, local); visit(node.body, local); return; }
      case 'ForStatement': { const local = scope(current, 'block'); visit(node.init, local); visit(node.test, local); visit(node.update, local); visit(node.body, local); return; }
      case 'ForInStatement':
      case 'ForOfStatement': { const local = scope(current, 'block'); visit(node.left, local); visit(node.right, local); visit(node.body, local); return; }
      case 'SwitchStatement': { visit(node.discriminant, current); visit(node.cases, scope(current, 'block')); return; }
      case 'MemberExpression':
      case 'OptionalMemberExpression': visit(node.object, current); if (node.computed) visit(node.property, current); return;
      case 'Property':
      case 'MethodDefinition':
      case 'PropertyDefinition': if (node.computed) visit(node.key, current); visit(node.value, current); return;
      case 'LabeledStatement': visit(node.body, current); return;
      case 'BreakStatement':
      case 'ContinueStatement':
      case 'MetaProperty':
      case 'PrivateIdentifier': return;
      case 'ExportNamedDeclaration': visit(node.declaration, current); if (!node.source) for (const specifier of node.specifiers) visit(specifier.local, current); return;
      case 'ExportAllDeclaration': return;
    }
    for (const [key, value] of Object.entries(node)) if (!['start', 'end', 'loc', 'range', 'raw'].includes(key)) visit(value, current);
  }
  visit(ast, root);
  return references.filter(reference => {
    for (let current = reference.scope; current; current = current.parent) if (current.bindings.has(reference.name)) return false;
    return !allowed.has(reference.name);
  }).map(({name,start}) => ({name,start}));
}

export const browserGlobals = [
  'undefined','NaN','Infinity','globalThis','console','window','document','navigator','location','history','localStorage','sessionStorage',
  'Object','Array','Boolean','Number','BigInt','String','Symbol','Date','RegExp','Function','Math','JSON','Promise','Map','Set','WeakMap','WeakSet','WeakRef','FinalizationRegistry',
  'Error','TypeError','RangeError','SyntaxError','ReferenceError','URIError','EvalError','AggregateError',
  'parseInt','parseFloat','isNaN','isFinite','decodeURI','decodeURIComponent','encodeURI','encodeURIComponent','escape','unescape','eval',
  'ArrayBuffer','SharedArrayBuffer','DataView','Uint8Array','Uint8ClampedArray','Int8Array','Uint16Array','Int16Array','Uint32Array','Int32Array','Float32Array','Float64Array','BigInt64Array','BigUint64Array',
  'Intl','Reflect','Proxy','Atomics','WebAssembly','URL','URLSearchParams','URLPattern','fetch','Request','Response','Headers','FormData','Blob','File','FileReader',
  'AbortController','AbortSignal','DOMException','Event','CustomEvent','EventTarget','KeyboardEvent','MouseEvent','PointerEvent','InputEvent','TouchEvent','MessageEvent',
  'Node','Element','HTMLElement','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','SVGElement','Document','DocumentFragment','Text','Comment',
  'MutationObserver','ResizeObserver','IntersectionObserver','PerformanceObserver','DOMParser','XMLSerializer','DOMRect','NodeFilter','XPathResult',
  'WebSocket','EventSource','Worker','MessageChannel','MessagePort','Notification','Audio','Image','XMLHttpRequest','TextEncoder','TextDecoder',
  'ReadableStream','WritableStream','TransformStream','CompressionStream','DecompressionStream','atob','btoa','crypto','performance','screen','visualViewport',
  'setTimeout','clearTimeout','setInterval','clearInterval','queueMicrotask','requestAnimationFrame','cancelAnimationFrame','requestIdleCallback','cancelIdleCallback',
  'getComputedStyle','matchMedia','alert','confirm','prompt','open','close','structuredClone','CSS','CSSStyleSheet'
];

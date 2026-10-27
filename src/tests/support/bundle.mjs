/**
 * Lazy single-scope evaluator for the shipped bundle.
 *
 * `source/parts/*.js` are verbatim slices of one pretty-printed module
 * (see build.mjs), so every slice shares one scope. Evaluating a slice on
 * demand inside a shared `with` scope reproduces the bundle's real name
 * resolution without instantiating React, React Router or the DOM layer.
 */
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';

const PART = /^\d{3}-.+\.js$/;
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;
let cache;

/** Top-level declarations must start in column 0 in the pretty-printed slices. */
function declaredNames(text) {
  const names = new Set();
  for (const match of text.matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/gm)) names.add(match[1]);
  for (const match of text.matchAll(/^class\s+([A-Za-z_$][\w$]*)/gm)) names.add(match[1]);
  for (const match of text.matchAll(/^(?:const|let|var)\s+([^=\n;]+?)\s*=/gm)) {
    for (const name of match[1].match(IDENTIFIER) ?? []) names.add(name);
  }
  // Pretty-printed bundle declarations may continue on indented lines:
  // `const first = ...,\n    second = ...`.  The original indexer only
  // saw `first`, which made the shared scope return a permissive stub for
  // real top-level values such as the default rewrite-rule string.  A
  // continuation is only a declaration when the preceding non-empty line
  // ends with a comma at the same four-space indentation used by the pretty
  // printer; this avoids treating ordinary function-local assignments as
  // module exports.
  const lines = text.split(/\r?\n/);
  for (let index = 1; index < lines.length; index++) {
    const match = lines[index].match(/^    ([A-Za-z_$][\w$]*)\s*=/);
    if (!match) continue;
    let previous = index - 1;
    while (previous >= 0 && !lines[previous].trim()) previous--;
    if (previous >= 0 && /,\s*$/.test(lines[previous])) names.add(match[1]);
  }
  names.delete('new');
  return [...names];
}

async function scan(directory) {
  if (cache) return cache;
  const files = (await readdir(directory)).filter(file => PART.test(file)).sort();
  const texts = new Map();
  const declarations = new Map();
  const owners = new Map();
  for (const file of files) {
    const text = await readFile(new URL(file, directory), 'utf8');
    texts.set(file, text);
    const names = declaredNames(text);
    declarations.set(file, names);
    for (const name of names) if (!owners.has(name)) owners.set(name, file);
  }
  cache = { files, texts, declarations, owners };
  return cache;
}

const PERMISSIVE = new Proxy(function permissive() {}, {
  get(_target, key) {
    if (key === Symbol.toPrimitive) return hint => (hint === 'number' ? 0 : '');
    if (key === 'then') return undefined;
    return PERMISSIVE;
  },
  apply() {
    return PERMISSIVE;
  },
  construct() {
    return PERMISSIVE;
  }
});

/**
 * @param {object} options
 * @param {Record<string, unknown>} [options.overrides] values that win over the bundle (React, JSX runtime, API client).
 * @param {Record<string, unknown>} [options.globals] extra browser-ish globals.
 */
export async function createBundle({ overrides = {}, globals = {}, local = false } = {}) {
  const directory = new URL('../../source/parts/', import.meta.url);
  const original = await scan(directory);
  const { declarations, owners } = original;
  const texts = new Map(original.texts);
  if (local) {
    const manifest = JSON.parse(await readFile(new URL('../../source/local-overrides/manifest.json', import.meta.url), 'utf8'));
    for (const file of manifest.parts) texts.set(file, await readFile(new URL(`../../source/local-overrides/${file}`, import.meta.url), 'utf8'));
  }

  const sandbox = {
    console,
    setTimeout: (fn) => (typeof fn === 'function' && fn(), 0),
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    queueMicrotask(fn) {
      if (typeof fn === 'function') fn();
    },
    window: {
      setTimeout: (fn) => (typeof fn === 'function' && fn(), 0),
      clearTimeout() {},
      setInterval: () => 0,
      clearInterval() {},
      addEventListener() {},
      removeEventListener() {},
      confirm: () => true,
      alert() {},
      open() {},
      location: { href: 'http://127.0.0.1/', origin: 'http://127.0.0.1', pathname: '/', search: '', hash: '' },
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      localStorage: memoryStorage()
    },
    document: {
      visibilityState: 'visible',
      addEventListener() {},
      removeEventListener() {},
      body: { style: {} },
      documentElement: { style: {} },
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} })
    },
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'test', language: 'zh-CN', languages: ['zh-CN'] },
    localStorage: memoryStorage(),
    location: { href: 'http://127.0.0.1/', origin: 'http://127.0.0.1' },
    history: { pushState() {}, replaceState() {} },
    fetch: async () => {
      throw Error('network disabled in white-box tests; override the API client');
    },
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    AbortController,
    AbortSignal,
    structuredClone,
    MutationObserver: class {
      constructor() {}
      observe() {}
      disconnect() {}
    },
    FormData,
    Blob,
    atob,
    btoa,
    crypto: globalThis.crypto,
    performance: globalThis.performance,
    Buffer,
    process,
    ...globals
  };
  const context = vm.createContext(sandbox);
  const hasGlobal = vm.runInContext('(function (key) { try { return key in globalThis } catch { return false } })', context);
  const readGlobal = vm.runInContext('(function (key) { return globalThis[key] })', context);
  const globalNames = new Map();

  const registry = Object.create(null);
  const loaded = new Set();
  const loading = new Set();
  const stubbed = new Set();

  const isGlobal = key => {
    if (!globalNames.has(key)) globalNames.set(key, hasGlobal(key));
    return globalNames.get(key);
  };

  const stubs = new Map();
  const stub = key => {
    stubbed.add(key);
    if (!stubs.has(key)) stubs.set(key, PERMISSIVE);
    return stubs.get(key);
  };

  function load(file) {
    if (loaded.has(file)) return;
    if (loading.has(file)) throw Error(`circular part load: ${file}`);
    loading.add(file);
    const names = declarations.get(file);
    const fields = names.map(name => `${name}: ${name}`).join(', ');
    const script = new vm.Script(`(function (__scope) { with (__scope) {\n${texts.get(file)}\n; return { ${fields} };\n} })`, {
      filename: file
    });
    let exported;
    try {
      exported = script.runInContext(context)(scope);
    } finally {
      loading.delete(file);
    }
    for (const [name, value] of Object.entries(exported)) if (!(name in registry)) registry[name] = value;
    loaded.add(file);
  }

  const scope = new Proxy(registry, {
    has(_target, key) {
      return typeof key === 'string';
    },
    get(target, key) {
      if (typeof key !== 'string') return undefined;
      if (key in overrides) return overrides[key];
      if (key in target) return target[key];
      const owner = owners.get(key);
      if (owner) {
        load(owner);
        if (key in target) return target[key];
      }
      if (isGlobal(key)) return readGlobal(key);
      return stub(key);
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  sandbox.__scope = scope;

  return {
    context,
    scope,
    loadedParts: () => [...loaded].sort(),
    stubbedNames: () => [...stubbed].sort(),
    resolve: name => scope[name],
    /** Evaluate every part up to and including `file`; used by slice-based tests. */
    loadPart: file => load(file)
  };
}

export function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    clear: () => map.clear(),
    key: index => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    }
  };
}

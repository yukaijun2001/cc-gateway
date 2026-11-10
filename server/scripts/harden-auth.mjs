// BLA is a build tool, never a runtime dependency. Protect the authentication
// modules only; the frontend keeps its single-bundle performance contract.
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const entry = process.env.BLA_MODULE_ENTRY
  ? pathToFileURL(resolve(process.env.BLA_MODULE_ENTRY))
  : new URL('../../docker/hardening/node_modules/bla-agents/dist/index.js', import.meta.url);
const bla = await import(entry.href);
const { finalizeSelfSealSelfDigest } = await import(new URL('./shields/runtime/self-seal.js', entry).href);
const work = await mkdtemp(join(dist, '.auth-hardening-'));
const input = join(work, 'input');
const output = join(work, 'output');
const names = ['console-auth.js', 'console-sessions.js'];
const sha = value => createHash('sha256').update(value).digest('hex');
// BLA 3.1.2 emits Node CJS measurement code even for ESM. These bindings provide
// actual module-relative filesystem checks; they do not disable any check.
const esm = `import { createRequire as moduleRequire } from 'node:module';
import { fileURLToPath as moduleFile } from 'node:url';
import { dirname as moduleDirectory } from 'node:path';
const require = moduleRequire(import.meta.url);
const __filename = moduleFile(import.meta.url);
const __dirname = moduleDirectory(__filename);
`;
try {
  await mkdir(input);
  for (const name of names) await copyFile(join(dist, 'services', name), join(input, name));
  const gates = bla.scanPackagingGates({ directory: input, intensity: 'bankrupt' });
  if (gates.blocking.length) throw new Error('Authentication packaging gates did not pass');
  const source = bla.verifyWeaveTarget(input);
  if (!source.overallPassed) throw new Error('Authentication source weave did not pass');
  const seed = randomBytes(32).toString('hex');
  const report = bla.hardenProject({ directory: input, outputDirectory: output, intensity: 'bankrupt', seed,
    requireAgentWeave: true, weaveDecoys: true, selfSeal: true, sidecarEntangle: true, maxArtifacts: 8 });
  if (!report.overallSuccess || report.hardenedCount !== names.length || report.truncated) throw new Error('Authentication hardening did not finish');
  const sessionFile = join(output, names[1]);
  const oldSessions = await readFile(sessionFile);
  const sessions = finalizeSelfSealSelfDigest(esm + oldSessions.toString('utf8')).content;
  await writeFile(sessionFile, sessions);
  const authFile = join(output, names[0]);
  const auth = await readFile(authFile, 'utf8');
  const oldBinding = bla.computeSidecarBindingDigest({ pathLabel: names[0], bytes: Buffer.from(auth) }, [{ pathLabel: names[1], bytes: oldSessions }], seed).hex;
  const newBinding = bla.computeSidecarBindingDigest({ pathLabel: names[0], bytes: Buffer.from(auth) }, [{ pathLabel: names[1], bytes: Buffer.from(sessions) }], seed).hex;
  if (!auth.includes(oldBinding) || !auth.includes(sha(oldSessions))) throw new Error('BLA integrity format changed; refusing an unverified adapter');
  await writeFile(authFile, finalizeSelfSealSelfDigest(esm + auth.replaceAll(oldBinding, newBinding).replaceAll(sha(oldSessions), sha(sessions))).content);
  const weave = bla.verifyWeaveTarget(output);
  const verification = bla.verifyTarget(output, input, { selfSealEnabled: true });
  if (!weave.overallPassed || !verification.overallPassed || weave.agentActions?.length || verification.agentActions?.length) throw new Error('Hardened authentication verification failed');
  // Real runtime behavior is a release gate, independent of static scores.
  const smoke = spawnSync(process.execPath, [join(root, 'scripts/verify-auth-artifacts.mjs'), output], { stdio: 'inherit', timeout: 30000 });
  if (smoke.status !== 0) throw new Error('Hardened authentication runtime validation failed');
  const destination = join(dist, 'services');
  for (const name of names) await copyFile(join(output, name), join(destination, name));
  const installed = spawnSync(process.execPath, [join(root, 'scripts/verify-auth-artifacts.mjs'), destination], { stdio: 'inherit', timeout: 30000 });
  if (installed.status !== 0) throw new Error('Installed authentication artifacts failed validation');
  const receipt = { scope: names, blaVersion: report.blaVersion, runId: report.runId,
    adaptation: 'ESM Node bindings, sibling binding and canonical self digests finalized',
    weaveScore: weave.weaveScore, defenseScore: verification.defenseScore,
    tokenAmplificationFactor: verification.tokenAmplificationFactor,
    runtimeVerified: true, createdAt: new Date().toISOString(),
    sha256: Object.fromEntries(await Promise.all(names.map(async name => [name, sha(await readFile(join(destination, name)))]))) };
  await writeFile(join(dist, 'auth-protection.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ scope: names, weaveScore: receipt.weaveScore, runtimeVerified: true }));
} finally { await rm(work, { recursive: true, force: true }); }

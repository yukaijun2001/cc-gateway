import assert from "node:assert/strict";
import { constants, generateKeyPairSync, sign } from "node:crypto";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { licenseConfig, refreshOnlineLicense, verifyOfflineLicense } from "../../backend/integrations.mjs";

const directory = await mkdtemp(path.join(tmpdir(), "license-verifier-"));
const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const now = Math.floor(Date.now() / 1000);
const baseClaims = { iss: "temporary-license-issuer", aud: "temporary-application", sub: "test-customer", iat: now - 10, exp: now + 300 };
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function compact(keys, algorithm = "RS256", claims = baseClaims, additionalHeader = {}, signingOptions = {}) {
  const input = `${encode({ alg: algorithm, kid: "test-key", ...additionalHeader })}.${encode(claims)}`;
  const digest = algorithm === "EdDSA" ? null : `sha${algorithm.slice(2)}`;
  const key = { key: keys.privateKey, ...(algorithm.startsWith("PS") ? { padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: constants.RSA_PSS_SALTLEN_DIGEST } : {}), ...(algorithm.startsWith("ES") ? { dsaEncoding: "ieee-p1363" } : {}), ...signingOptions };
  return `${input}.${sign(digest, Buffer.from(input), key).toString("base64url")}`;
}
const envFor = (keys) => ({ LICENSE_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }), LICENSE_ISSUER: baseClaims.iss, LICENSE_AUDIENCE: baseClaims.aud, LICENSE_CLOCK_SKEW_SEC: "0", SECRET_FILES_DIR: directory });
const env = envFor(rsa);
const verify = (token, options = {}) => verifyOfflineLicense(token, { env, ...options });
const active = compact(rsa);
let issuer;
try {
  for (const algorithm of ["RS256", "RS384", "RS512", "PS256", "PS384", "PS512"]) assert.equal(verify(compact(rsa, algorithm)).ok, true, algorithm);
  for (const [algorithm, curve] of [["ES256", "prime256v1"], ["ES384", "secp384r1"], ["ES512", "secp521r1"]]) {
    const keys = generateKeyPairSync("ec", { namedCurve: curve });
    assert.equal(verifyOfflineLicense(compact(keys, algorithm), { env: envFor(keys) }).ok, true, algorithm);
    assert.equal(verifyOfflineLicense(compact(keys, algorithm, baseClaims, {}, { dsaEncoding: "der" }), { env: envFor(keys) }).ok, false, "JWS must not accept DER-encoded ECDSA signatures");
  }
  const ed = generateKeyPairSync("ed25519");
  assert.equal(verifyOfflineLicense(compact(ed, "EdDSA"), { env: envFor(ed) }).ok, true);
  const wrongCurve = generateKeyPairSync("ec", { namedCurve: "secp384r1" });
  assert.equal(verifyOfflineLicense(compact(wrongCurve, "ES256"), { env: envFor(wrongCurve) }).code, "license_key_algorithm_mismatch");
  assert.equal(verifyOfflineLicense(active, { env: envFor(ed) }).code, "license_key_algorithm_mismatch");

  const expired = verify(compact(rsa, "RS256", { ...baseClaims, exp: now - 20 }));
  assert.equal(expired.status, "expired"); assert.equal(expired.ok, false); assert.equal(expired.claims.sub, "test-customer"); assert.equal(expired.expires_at, new Date((now - 20) * 1000).toISOString());
  const future = verify(compact(rsa, "RS256", { ...baseClaims, nbf: now + 100 }));
  assert.equal(future.code, "license_not_yet_valid"); assert.equal(future.claims.sub, "test-customer");
  for (const field of ["exp", "nbf", "iat"]) {
    for (const value of ["invalid", String(now + 10), null, {}, [], 1e30]) assert.equal(verify(compact(rsa, "RS256", { ...baseClaims, [field]: value })).code, "license_claims_invalid", `${field} ${JSON.stringify(value)}`);
  }
  const wrongIssuer = verify(compact(rsa, "RS256", { ...baseClaims, iss: "wrong", exp: now - 20 }));
  assert.equal(wrongIssuer.code, "license_issuer_mismatch"); assert.equal(wrongIssuer.claims, undefined);
  const wrongAudience = verify(compact(rsa, "RS256", { ...baseClaims, aud: ["wrong"], exp: now - 20 }));
  assert.equal(wrongAudience.code, "license_audience_mismatch"); assert.equal(wrongAudience.claims, undefined);
  assert.equal(verify(compact(rsa, "RS256", { ...baseClaims, aud: [baseClaims.aud, "other"] })).ok, true);
  for (const value of [[], null, "string", 1]) assert.equal(verify(compact(rsa, "RS256", value)).ok, false);
  for (const header of [{ crit: ["custom"] }, { b64: false }, { kid: {} }]) assert.equal(verify(compact(rsa, "RS256", baseClaims, header)).ok, false);
  assert.equal(verify(`${active}=`).ok, false);
  assert.equal(verify(`${active.split(".").slice(0, 2).join(".")}.YmFk`).claims, undefined);
  const forgedFields = verify(compact(rsa, "RS256", { ...baseClaims, ok: false, status: "expired", error: "claims-only" }));
  assert.equal(forgedFields.ok, true); assert.equal(forgedFields.status, "active"); assert.equal(forgedFields.error, undefined);
  assert.equal(verifyOfflineLicense(active, { env: { SECRET_FILES_DIR: directory } }).status, "not_configured");

  const pemFile = path.join(directory, "public.pem"), tokenFile = path.join(directory, "api-token");
  await writeFile(pemFile, env.LICENSE_PUBLIC_KEY); await writeFile(tokenFile, "temporary-license-api-token", { mode: 0o600 });
  const fileEnv = { ...env, LICENSE_PUBLIC_KEY: "", LICENSE_PUBLIC_KEY_FILE: pemFile, LICENSE_API_KEY_FILE: tokenFile };
  assert.equal(licenseConfig(fileEnv).apiKey, "temporary-license-api-token"); assert.equal(verifyOfflineLicense(active, { env: fileEnv }).ok, true);

  const requests = [];
  issuer = http.createServer(async (req, res) => {
    let text = ""; for await (const chunk of req) text += chunk;
    requests.push({ path: req.url, auth: req.headers.authorization, body: JSON.parse(text) });
    res.setHeader("content-type", "application/json");
    if (req.url === "/timeout") return setTimeout(() => res.end("{}"), 250);
    if (req.url === "/error") { res.writeHead(503); return res.end(JSON.stringify({ error: "DO_NOT_ECHO_UPSTREAM_SECRET" })); }
    if (req.url === "/expired") return res.end(JSON.stringify({ license: compact(rsa, "RS256", { ...baseClaims, exp: now - 20 }) }));
    if (req.url === "/bad-token") return res.end(JSON.stringify({ signed_license: active, refresh_token: {} }));
    if (req.url === "/missing") return res.end(JSON.stringify({ ok: true }));
    res.end(JSON.stringify({ signed_license: active, ...(req.url !== "/keep-token" ? { refresh_token: "temporary-rotated-token" } : {}) }));
  });
  issuer.listen(0, "127.0.0.1"); await once(issuer, "listening");
  const base = `http://127.0.0.1:${issuer.address().port}`;
  let result = await refreshOnlineLicense({ serverUrl: base, authorizationCode: "temporary-code", env: fileEnv });
  assert.equal(result.status, "active"); assert.equal(result.ok, true); assert.equal(result.signed_license, active); assert.equal(result.refresh_token, "temporary-rotated-token");
  assert.equal(requests[0].auth, "Bearer temporary-license-api-token"); assert.deepEqual(requests[0].body, { authorization_code: "temporary-code" });
  result = await refreshOnlineLicense({ serverUrl: `${base}/keep-token`, refreshToken: "temporary-old-token", env });
  assert.equal(result.ok, true); assert.equal(Object.hasOwn(result, "refresh_token"), false); assert.deepEqual(requests.at(-1).body, { refresh_token: "temporary-old-token" });
  assert.equal((await refreshOnlineLicense({ serverUrl: `${base}/expired`, refreshToken: "x", env })).status, "expired");
  assert.equal((await refreshOnlineLicense({ serverUrl: `${base}/missing`, refreshToken: "x", env })).code, "license_invalid_response");
  assert.equal((await refreshOnlineLicense({ serverUrl: `${base}/bad-token`, refreshToken: "x", env })).code, "license_invalid_response");
  result = await refreshOnlineLicense({ serverUrl: `${base}/error`, refreshToken: "x", env });
  assert.equal(result.status, "upstream_error"); assert.equal(result.http_status, 503); assert.equal(JSON.stringify(result).includes("DO_NOT_ECHO"), false);
  assert.equal((await refreshOnlineLicense({ serverUrl: `${base}/timeout`, refreshToken: "x", env: { ...env, LICENSE_TIMEOUT_MS: "30" } })).status, "timeout");
  for (const serverUrl of ["file:///tmp/test", "http://user:password@localhost/", "invalid", `${base}/#fragment`, `${base}/?api_key=private-query-secret`]) assert.equal((await refreshOnlineLicense({ serverUrl, authorizationCode: "x", env })).code, "license_server_url_invalid");
  console.log("license verifier: PASS (RSA/PSS/EC/EdDSA, strict claims, verified expiry metadata, secrets, real HTTP refresh/rotation/error transport)");
} finally {
  if (issuer) { issuer.closeAllConnections(); await new Promise((resolve) => issuer.close(resolve)); }
  await rm(directory, { recursive: true, force: true });
}

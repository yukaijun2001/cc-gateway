import assert from "node:assert/strict";
import {
  ipInCidr,
  ipMatchesAllowlist,
  normalizeIp,
  resolveClientIp,
  summarizeClientIpLogs,
} from "../../backend/ip-allowlist.mjs";

assert.equal(normalizeIp("127.0.0.1"), "127.0.0.1");
assert.equal(normalizeIp("::ffff:127.0.0.1"), "127.0.0.1");
assert.equal(normalizeIp("[2001:0db8:0:0:0:0:0:1]:443"), "2001:db8::1");
assert.equal(normalizeIp("2001:db8::1%en0"), "2001:db8::1");
assert.equal(normalizeIp("203.0.113.7:8443"), "203.0.113.7");
assert.equal(normalizeIp("not-an-ip"), "");

assert.equal(ipInCidr("192.0.2.15", "192.0.2.0/24"), true);
assert.equal(ipInCidr("192.0.3.15", "192.0.2.0/24"), false);
assert.equal(ipInCidr("192.0.2.15", "192.0.2.15/32"), true);
assert.equal(ipInCidr("192.0.2.15", "0.0.0.0/0"), true);
assert.equal(ipInCidr("2001:db8:abcd::42", "2001:db8:abcd::/48"), true);
assert.equal(ipInCidr("2001:db8:abce::42", "2001:db8:abcd::/48"), false);
assert.equal(ipInCidr("2001:db8::1", "2001:db8::/32"), true);
assert.equal(ipInCidr("203.0.113.9", "::ffff:0:0/96"), true);
assert.equal(ipInCidr("203.0.113.9", "::ffff:203.0.113.0/120"), true);
assert.equal(ipMatchesAllowlist("198.51.100.8", ["10.0.0.0/8", "198.51.100.7"]), false);
assert.equal(ipMatchesAllowlist("198.51.100.8", ["10.0.0.0/8", "198.51.100.0/24"]), true);

assert.equal(resolveClientIp({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }, "10.0.0.2", { trustProxy: true }), "203.0.113.5");
assert.equal(resolveClientIp({ "x-forwarded-for": "203.0.113.5" }, "10.0.0.2", { trustProxy: false }), "10.0.0.2");
assert.equal(resolveClientIp({ "x-forwarded-for": "invalid" }, "::ffff:127.0.0.1", { trustProxy: true }), "127.0.0.1");

const now = Date.parse("2026-10-24T12:00:00.000Z");
const rows = [
  { client_ip: "203.0.113.5", created_at: "2026-10-24T10:00:00.000Z", blocked: false },
  { client_ip: "203.0.113.5", created_at: "2026-10-24T11:00:00.000Z", blocked: true, block_reason: "ip_not_allowed" },
  { client_ip: "::ffff:203.0.113.5", created_at: "2026-10-24T09:00:00.000Z", ip_allowlist_would_block: true },
  { client_ip: "198.51.100.9", created_at: "2026-10-24T08:00:00.000Z", blocked: false },
  { client_ip: "198.51.100.9", created_at: "2026-01-01T00:00:00.000Z", blocked: false },
  { client_ip: "bad-ip", created_at: "2026-10-24T11:30:00.000Z", blocked: false },
];
const summary = summarizeClientIpLogs(rows, { days: 30, allowedIps: ["203.0.113.0/24"], now });
assert.equal(summary.length, 2);
assert.deepEqual(summary[0], {
  ip: "203.0.113.5",
  last_seen_at: "2026-10-24T11:00:00.000Z",
  request_count: 3,
  blocked_count: 1,
  would_block_count: 1,
  in_allowlist: true,
});
assert.deepEqual(summary[1], {
  ip: "198.51.100.9",
  last_seen_at: "2026-10-24T08:00:00.000Z",
  request_count: 1,
  blocked_count: 0,
  would_block_count: 0,
  in_allowlist: false,
});

console.log("ip-allowlist: PASS (IPv4/IPv6/CIDR, proxy trust, aggregation window)");

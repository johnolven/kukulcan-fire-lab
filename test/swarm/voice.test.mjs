// Voice: providers, metered sessions, and the tools the voice may use.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE, token, visitor } from "./helpers.mjs";

test("voice config lists providers and keeps blocked tools from the voice", async () => {
  const v = await visitor();
  const r = await fetch(`${BASE}/swarm/voice/config`, { headers: { cookie: v.cookie } });
  assert.equal(r.status, 200);
  const c = await r.json();
  assert.ok(c.providers.some((p) => p.id === "browser"));
  const names = (c.tools || []).map((t) => t.name ?? t);
  for (const hidden of ["approval_decide", "permission_set", "approvals_pending", "audit_log"]) assert.ok(!names.includes(hidden), hidden);
});

test("voice sessions are metered, start only from the page, and carry no secret", async () => {
  const v = await visitor();
  const s = await fetch(`${BASE}/swarm/voice/session`, { method: "POST", headers: v.headers, body: JSON.stringify({ provider: "browser" }) });
  assert.equal(s.status, 200);
  const session = await s.json();
  assert.ok(session.session && session.maxSeconds > 0);
  assert.ok(!JSON.stringify(session).match(/sk-|private|secret/i));
  const u = await fetch(`${BASE}/swarm/voice/usage`, { method: "POST", headers: v.headers, body: JSON.stringify({ session: session.session, seconds: 5, end: true }) });
  assert.equal(u.status, 200);
  const tok = await token(v);
  const byToken = await fetch(`${BASE}/swarm/voice/session`, { method: "POST", headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, body: JSON.stringify({ provider: "browser" }) });
  assert.equal(byToken.status, 403);
});

// API and MCP: the lab's tools through the Swarm pipeline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE, rpc, token, tool, visitor } from "./helpers.mjs";

test("manifest is public JSON on the same origin", async () => {
  const r = await fetch(`${BASE}/.well-known/swarm-app.json`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /application\/json/);
  const m = await r.json();
  assert.match(m.protocol, /swarm/);
  assert.equal(new URL(m.api.openapi).host, new URL(BASE).host);
  assert.ok(m.ui.sections.some((s) => s.id === "map"));
  assert.deepEqual([...m.consent.voiceBlacklist].sort(), ["billing", "credentials", "delete"]);
});

test("MCP refuses calls without a token, and a visitor cookie is not enough", async () => {
  const v = await visitor();
  const a = await fetch(`${BASE}/mcp`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  assert.equal(a.status, 401);
  const b = await fetch(`${BASE}/mcp`, { method: "POST", headers: v.headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }) });
  assert.equal(b.status, 401);
});

test("MCP lists the lab tools with their levels", async () => {
  const tok = await token(await visitor());
  const { status, body } = await rpc(tok, "tools/list");
  assert.equal(status, 200);
  const level = Object.fromEntries(body.result.tools.map((t) => [t.name, t._meta["swarm/level"]]));
  for (const n of ["lab_overview", "query_tests", "evidence_for_design", "search_resources", "list_servers"]) assert.equal(level[n], "free", n);
  for (const n of ["consult_swarm", "ask_lab", "ask_chart", "screen_environment"]) assert.equal(level[n], "write", n);
  for (const n of ["app_manifest", "whoami", "ui_state", "ui_open", "approval_decide", "audit_log"]) assert.ok(level[n], n);
  for (const t of body.result.tools) assert.equal(t.inputSchema.type, "object", t.name);
});

test("a tool answers the same over MCP and REST", async () => {
  const tok = await token(await visitor());
  const viaRest = await tool("evidence_for_design", { o2_pct: 34, pressure_psi: 8.2 }, { authorization: `Bearer ${tok}` });
  assert.equal(viaRest.status, 200);
  assert.equal(viaRest.body.design.o2_pct, 34);
  const viaMcp = await rpc(tok, "tools/call", { name: "evidence_for_design", arguments: { o2_pct: 34, pressure_psi: 8.2 } });
  assert.deepEqual(JSON.parse(viaMcp.body.result.content[0].text), viaRest.body);
});

test("invalid arguments come back as a readable error", async () => {
  const tok = await token(await visitor());
  const { body } = await rpc(tok, "tools/call", { name: "screen_environment", arguments: { environment: "submarine" } });
  assert.equal(body.result.isError, true);
});

test("cross-site writes with the visitor cookie are blocked", async () => {
  const v = await visitor();
  const r = await tool("lab_overview", {}, { cookie: v.cookie, origin: "https://evil.example" });
  assert.equal(r.status, 403);
  assert.equal(r.body.code, "csrf");
});

test("tokens are made only from the lab page, and forged ones are refused", async () => {
  const v = await visitor();
  const tok = await token(v);
  const r = await fetch(`${BASE}/swarm/tokens`, { method: "POST", headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, body: "{}" });
  assert.equal(r.status, 403);
  const byVoice = await fetch(`${BASE}/swarm/tokens`, { method: "POST", headers: { ...v.headers, "swarm-actor": "voice" }, body: "{}" });
  assert.equal(byVoice.status, 403);
  const forged = tok.slice(0, -4) + "AAAA";
  assert.equal((await tool("lab_overview", {}, { authorization: `Bearer ${forged}` })).status, 401);
});

test("the existing MCP servers keep working, public as before", async () => {
  for (const path of ["/api/mcp", "/api/resources/mcp", "/api/orchestrator/mcp", "/api/voice/mcp"]) {
    const r = await fetch(`${BASE}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
    assert.equal(r.status, 200, path);
    assert.ok((await r.json()).result.tools.length > 0, path);
  }
});

test("the app skill is public and lists its references", async () => {
  const m = await (await fetch(`${BASE}/.well-known/swarm-app.json`)).json();
  assert.equal(m.skill.name, "app-kukulcan-fire-lab");
  const s = await (await fetch(m.skill.url.replace(/^https?:\/\/[^/]+/, BASE))).json();
  for (const f of ["references/api.md", "references/mcp.md", "references/ui.md", "references/voice.md"]) assert.ok(s.files.includes(f), f);
  assert.match(s.content, /Lab rules/);
  const tok = await token(await visitor());
  const list = await rpc(tok, "tools/call", { name: "skills_list", arguments: {} });
  assert.match(list.body.result.content[0].text, /app-kukulcan-fire-lab/);
});

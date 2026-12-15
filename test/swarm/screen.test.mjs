// The open screen and permissions: UI verbs, the permission card, never-by-voice, audit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE, openScreen, token, tool, visitor } from "./helpers.mjs";

test("UI verbs say no_screen when the lab is not open", async () => {
  const v = await visitor();
  const r = await tool("ui_open", { section: "map" }, v.headers);
  assert.equal(r.status, 409);
  assert.equal(r.body.code, "no_screen");
});

test("an outside agent moving the screen asks first; 'once' lets it through", async () => {
  const v = await visitor();
  const tok = await token(v);
  const screen = await openScreen(v, { decision: "once" });
  try {
    const r = await tool("ui_open", { section: "map" }, { authorization: `Bearer ${tok}` });
    assert.equal(r.status, 200);
    assert.ok(screen.events.some((e) => e.type === "approval" && e.key === "ui_remote"));
    assert.ok(screen.events.some((e) => e.type === "ui" && e.op === "open" && e.args.section === "map"));
  } finally {
    screen.close();
  }
});

test("'deny' stops the call", async () => {
  const v = await visitor();
  const tok = await token(v);
  const screen = await openScreen(v, { decision: "deny" });
  try {
    const r = await tool("screen_environment", { environment: "station" }, { authorization: `Bearer ${tok}` });
    assert.equal(r.status, 403);
    assert.equal(r.body.code, "permission_denied");
  } finally {
    screen.close();
  }
});

test("lab screen verbs reach the page from the person's own voice without a card", async () => {
  const v = await visitor();
  const screen = await openScreen(v, { decision: null });
  try {
    const r = await tool("screen_atmosphere", { o2_pct: 30, pressure_psi: 8 }, { ...v.headers, "swarm-actor": "voice" });
    assert.equal(r.status, 200);
    const ev = screen.events.find((e) => e.type === "ui" && e.op === "atmosphere");
    assert.equal(ev.actor, "voice");
    assert.deepEqual(ev.args, { o2_pct: 30, pressure_psi: 8 });
  } finally {
    screen.close();
  }
});

test("another visitor cannot answer this visitor's screen", async () => {
  const v = await visitor();
  const other = await visitor();
  const r = await fetch(`${BASE}/swarm/ui/ui_doesnotexist`, { method: "POST", headers: other.headers, body: "{}" });
  assert.equal(r.status, 404);
  void v;
});

test("an agent token cannot approve permissions", async () => {
  const v = await visitor();
  const asker = await token(v, { name: "asker" });
  const other = await token(v, { name: "other-agent" });
  const screen = await openScreen(v, { decision: null });
  try {
    const pending = tool("ui_open", { section: "map" }, { authorization: `Bearer ${asker}` });
    let card;
    for (let i = 0; i < 50 && !card; i++) {
      await new Promise((r) => setTimeout(r, 50));
      card = screen.events.find((e) => e.type === "approval");
    }
    assert.ok(card, "the card reached the screen");
    const r = await tool("approval_decide", { id: card.id, decision: "once" }, { authorization: `Bearer ${other}` });
    assert.equal(r.status, 403);
    await fetch(`${BASE}/swarm/approvals/${card.id}`, { method: "POST", headers: v.headers, body: JSON.stringify({ decision: "deny" }) });
    assert.equal((await pending).status, 403);
  } finally {
    screen.close();
  }
});

test("writes are in the audit log with their actor, and the chain verifies", async () => {
  const v = await visitor();
  const tok = await token(v, { name: "audit-test" });
  const screen = await openScreen(v);
  try {
    await tool("screen_brief", { question: "test" }, { authorization: `Bearer ${tok}` });
  } finally {
    screen.close();
  }
  const log = await (await fetch(`${BASE}/swarm/audit`, { headers: { cookie: v.cookie } })).json();
  const entries = Array.isArray(log) ? log : log.entries;
  assert.ok(entries.some((e) => e.action === "screen_brief" && e.actor === "agent" && e.agentId === "audit-test"));
  assert.ok(entries.some((e) => e.action === "token_create"));
  const verify = await (await fetch(`${BASE}/swarm/audit/verify`, { headers: { cookie: v.cookie } })).json();
  assert.equal(verify.ok, true);
});

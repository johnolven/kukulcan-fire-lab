// Helpers for the Swarm Protocol tests. They run against a live copy of the lab:
//   SWARM_SECRET=… npm run dev            (or npm run build && npm start)
//   SWARM_TEST_URL=http://localhost:3000 npm run test:swarm
export const BASE = (process.env.SWARM_TEST_URL || "http://localhost:3000").replace(/\/$/, "");

/** A new anonymous visitor: its cookie, and headers for same-origin calls from its page. */
export async function visitor() {
  const r = await fetch(`${BASE}/swarm/permissions`);
  const set = r.headers.get("set-cookie");
  if (!set) throw new Error("no visitor cookie issued");
  const cookie = set.split(";")[0];
  return { cookie, headers: { cookie, "x-swarm": "1", "content-type": "application/json" } };
}

export async function token(v, { name = "test", approver = false } = {}) {
  const r = await fetch(`${BASE}/swarm/tokens`, { method: "POST", headers: v.headers, body: JSON.stringify({ name, approver }) });
  if (!r.ok) throw new Error(`token: ${r.status} ${await r.text()}`);
  return (await r.json()).token;
}

export async function rpc(tok, method, params = {}) {
  const r = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { authorization: `Bearer ${tok}`, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return { status: r.status, body: await r.json() };
}

export async function tool(name, args, headers) {
  const r = await fetch(`${BASE}/api/tools/${name}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(args) });
  const text = await r.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: r.status, body };
}

/**
 * A fake open screen for a visitor: listens on /swarm/events, answers UI verbs with
 * `onUi(ev)` and permission cards with `decision` ('once', 'deny' or null to leave them).
 */
export async function openScreen(v, { onUi = (ev) => ({ ok: true, op: ev.op }), decision = "once" } = {}) {
  const ac = new AbortController();
  const events = [];
  const r = await fetch(`${BASE}/swarm/events`, { headers: { cookie: v.cookie }, signal: ac.signal });
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let readyResolve;
  const ready = new Promise((res) => (readyResolve = res));
  (async () => {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (!chunk.startsWith("data: ")) continue;
        const ev = JSON.parse(chunk.slice(6));
        events.push(ev);
        if (ev.type === "ready") readyResolve();
        if (ev.type === "approval" && decision) await fetch(`${BASE}/swarm/approvals/${ev.id}`, { method: "POST", headers: v.headers, body: JSON.stringify({ decision }) });
        if (ev.type === "ui") await fetch(`${BASE}/swarm/ui/${ev.id}`, { method: "POST", headers: v.headers, body: JSON.stringify(await onUi(ev)) });
      }
    }
  })().catch(() => {});
  await ready;
  return { events, close: () => ac.abort() };
}

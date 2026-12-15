// The real lab page as a Swarm screen, in a headless browser. Skipped when Playwright is
// not installed (it is not a dependency of the app): PLAYWRIGHT=/path/to/playwright/index.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE } from "./helpers.mjs";

let chromium = null;
try {
  ({ chromium } = await import(process.env.PLAYWRIGHT || "playwright"));
} catch {
  /* not installed */
}

test("agents and the voice drive the open lab page", { timeout: 120_000, skip: !chromium && "Playwright not installed" }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
    await page.goto(BASE, { waitUntil: "load" });
    const H = { "x-swarm": "1", "content-type": "application/json", "swarm-actor": "voice" };
    const call = async (name, data, headers = H) => {
      const r = await page.request.post(`${BASE}/api/tools/${name}`, { headers, data });
      return { status: r.status(), body: await r.json() };
    };
    // wait for the page to connect its screen
    let state;
    for (let i = 0; i < 160; i++) {
      state = await call("ui_state", {});
      if (state.status === 200) break;
      await page.waitForTimeout(250);
    }
    assert.equal(state.status, 200);
    assert.ok(state.body.controls.some((c) => c.id === "scenario.zone" && c.kind === "select"));
    assert.ok(state.body.controls.some((c) => c.id === "table.oxygen_pct"));

    assert.equal((await call("screen_environment", { environment: "station" })).status, 200);
    assert.equal((await call("ui_open", { section: "scenarios" })).status, 200);
    const set = await call("ui_set", { control: "scenario.zone", value: "stowage" });
    assert.equal(set.body.value, "stowage");
    assert.equal((await call("ui_set", { control: "scenario.zone", value: "kitchen" })).status, 400);
    assert.equal((await call("ui_click", { control: "scenario.play" })).status, 200);
    const after = await call("ui_state", {});
    assert.equal(after.body.section, "scenarios");
    assert.equal(after.body.table.environment, "station");

    // an outside agent: the card shows on the page, a click lets it through
    const tok = (await (await page.request.post(`${BASE}/swarm/tokens`, { headers: { "x-swarm": "1", "content-type": "application/json" }, data: { name: "e2e" } })).json()).token;
    const pending = page.request.post(`${BASE}/api/tools/screen_investigation`, { headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, data: { id: "BASS-II" } });
    await page.waitForSelector(".swarm-card", { timeout: 5000 });
    await page.click(".swarm-card button.primary");
    const r = await pending;
    assert.equal(r.status(), 200);
    assert.equal((await call("ui_state", {})).body.section, "detail");
  } finally {
    await browser.close();
  }
});

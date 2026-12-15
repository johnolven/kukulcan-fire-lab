// The lab as a Swarm Protocol app: one tool pipeline for MCP (/mcp), REST (/api/tools/*),
// the voice and the open screen, with permissions and a hash-chained audit log.
// The tools call the same handlers as the lab's existing MCP servers (/api/mcp,
// /api/resources/mcp, /api/orchestrator/mcp), which keep running unchanged.
// Code generated with SI assistance (Claude Code).
import { createSwarmApp, bearer, cookies, readBody, send, sameOrigin } from "@swarmprotocol/server";
import { defineTool, SwarmError } from "@swarmprotocol/core";
import { voicePlugin, VoiceMeter } from "@swarmprotocol/voice";
import { SkillLibrary } from "@swarmprotocol/skills";
import { redisShared, RedisStore } from "@swarmprotocol/redis";
import Redis from "ioredis";
import { ENVIRONMENTS } from "@/lib/environments";
import type { McpTool } from "@/lib/mcp";
import { ORCHESTRATOR_TOOLS } from "@/lib/orchestrator";
import { RESOURCE_TOOLS } from "@/lib/resources";
import { RESEARCH_INFO, RESEARCH_TOOLS } from "@/lib/tools";
import { mintToken, readSession, readToken, SESSION_COOKIE } from "./identity";
import { SCREEN_OPS, SECTIONS } from "./sections";
import appSkill from "./app-skill.json";

export const APP_NAME = "Kukulcan Fire Lab";

/** Tools that may call the language model (and spend Anthropic credits): allowed, but logged. */
const WRITE_TOOLS = new Set(["consult_swarm", "ask_lab", "ask_chart"]);

type Ctx = { userId: string; tenantId: string | null; actor: "user" | "voice" | "agent"; via: string; agentId?: string | null };

function fromMcp(t: McpTool) {
  const level = WRITE_TOOLS.has(t.name) ? "write" : "free";
  return defineTool({
    name: t.name,
    description: t.description,
    input: t.inputSchema,
    level,
    readOnly: level === "free",
    openWorld: t.name === "get_file_link" || WRITE_TOOLS.has(t.name),
    handler: (_ctx: Ctx, args: Record<string, unknown>) => t.handler(args),
  });
}

const envIds = ENVIRONMENTS.map((e) => e.id);

/** Lab-specific screen verbs, relayed to the person's open screen like the ui_* verbs. */
const SCREEN_TOOLS: { op: (typeof SCREEN_OPS)[number]; name: string; level: "free" | "write"; description: string; input: Record<string, unknown> }[] = [
  { op: "environment", name: "screen_environment", level: "write", description: "Show one crewed environment on the person's lab table and load its design atmosphere.", input: { type: "object", required: ["environment"], properties: { environment: { type: "string", enum: envIds } }, additionalProperties: false } },
  { op: "atmosphere", name: "screen_atmosphere", level: "write", description: "Set the design atmosphere on the person's lab table: oxygen percent and/or pressure in psi.", input: { type: "object", properties: { o2_pct: { type: "number", minimum: 10, maximum: 100 }, pressure_psi: { type: "number", minimum: 3, maximum: 45 } }, additionalProperties: false } },
  { op: "investigation", name: "screen_investigation", level: "free", description: "Open the detail of one investigation on the person's screen, by acronym or PSI accession (BASS-II, PSI-25).", input: { type: "object", required: ["id"], properties: { id: { type: "string", maxLength: 40 } }, additionalProperties: false } },
  { op: "filter", name: "screen_filter", level: "write", description: "Filter the test table and evidence map on screen by fuel phase and/or material text. Empty strings clear.", input: { type: "object", properties: { phase: { type: "string", enum: ["", "solid", "liquid", "gas", "smoke"] }, material: { type: "string", maxLength: 80 } }, additionalProperties: false } },
  { op: "video", name: "screen_video", level: "free", description: "Play footage of an experiment on screen, streamed from NASA. investigation: BASS-II, BASS, FLEX, CFI, SPICE, SLICE, SAME-R, ACME BRE, ACME CLD Flame, ACME E-FIELD Flames, ACME s-Flame; search: words from the file name.", input: { type: "object", required: ["investigation"], properties: { investigation: { type: "string", maxLength: 40 }, search: { type: "string", maxLength: 80 } }, additionalProperties: false } },
  { op: "nasa_video", name: "screen_nasa_video", level: "free", description: "Show NASA's ScienceCasts video on combustion on the ISS in the library.", input: { type: "object", properties: {}, additionalProperties: false } },
  { op: "chart", name: "screen_chart", level: "write", description: "Add a chart to the analytics dashboard on screen from a plain-language request (uses the lab's language model).", input: { type: "object", required: ["request"], properties: { request: { type: "string", maxLength: 500 } }, additionalProperties: false } },
  { op: "brief", name: "screen_brief", level: "write", description: "Have the Swarm Mind analysts write the brief for the design on screen (uses the lab's language model).", input: { type: "object", properties: { question: { type: "string", maxLength: 600 } }, additionalProperties: false } },
];

type SwarmApp = ReturnType<typeof createSwarmApp>;

function screenTools(getApp: () => SwarmApp) {
  return SCREEN_TOOLS.map((s) =>
    defineTool({
      name: s.name,
      level: s.level,
      readOnly: s.level === "free",
      tags: ["ui"],
      instant: true,
      label: `Screen: ${s.op}`,
      description: s.description,
      input: s.input,
      handler: async (ctx: Ctx & { via: string }, args: Record<string, unknown>) => {
        const app = getApp();
        // an agent connected from outside needs its own permission to move the person's screen
        if (ctx.actor === "agent" && ctx.via !== "session") await app.permissions.require(ctx, "ui_remote", { summary: `${s.name} ${JSON.stringify(args).slice(0, 200)}` });
        return app.relay.request(ctx, s.op, args);
      },
    }),
  );
}

/** The person's own sign-in: a visitor cookie for the page, a signed token for agents and hubs. */
function auth(req: { headers: Record<string, string | undefined> }) {
  const tok = readToken(bearer(req));
  if (tok) return { userId: tok.u, tenantId: tok.u, via: "token", tokenId: tok.i, approver: tok.a, agentId: tok.n };
  const sid = readSession(cookies(req)[SESSION_COOKIE]);
  if (sid) return { userId: sid, tenantId: sid, via: "session" };
  return null;
}

/** POST /swarm/tokens: the person, from the lab page, makes a token for an agent or a hub. */
const tokensPlugin = {
  name: "tokens",
  async routes(req: { method: string; headers: Record<string, string | undefined> }, res: unknown, url: URL, app: SwarmApp) {
    if (url.pathname !== "/swarm/tokens") return false;
    if (req.method !== "POST") return send(res, 405, { error: "POST only", code: "method" }, { allow: "POST" });
    const ctx = await app.authenticate(req);
    if (!ctx || ctx.via !== "session") return send(res, 403, { error: "tokens are made from the lab page itself", code: "session_only" });
    // a token is a credential: only the person's own click makes one, never the voice or an agent
    if (ctx.actor !== "user") return send(res, 403, { error: "only the person makes tokens, on the screen", code: "not_by_voice" });
    if (!sameOrigin(req)) return send(res, 403, { error: "cross-site request blocked", code: "csrf" });
    const b = (await readBody(req, 4e3)) as { name?: unknown; approver?: unknown };
    const { token, claims } = mintToken(ctx.userId, { name: typeof b.name === "string" ? b.name : "agent", approver: b.approver === true });
    await app.audit.log(ctx, { kind: "system", action: "token_create", detail: { name: claims.n, approver: claims.a, tokenId: claims.i, expires: new Date(claims.e * 1000).toISOString() }, result: "ok" });
    return send(res, 200, { token, name: claims.n, approver: claims.a, expiresAt: new Date(claims.e * 1000).toISOString() });
  },
};

const VOICE_RULES = `This is the Kukulcan Fire Lab: NASA's microgravity combustion records for people designing crewed spacecraft, stations, surface bases, rovers and suits.
- When the user names an environment, call screen_environment, then evidence_for_design, and say what the evidence shows. For numbers, call screen_atmosphere, then evidence_for_design with the same numbers.
- For a material, call material_evidence and ui_open materials. For an investigation, call screen_investigation and get_investigation. For what is missing, call coverage_gaps and ui_open gaps.
- Lab controls (fire bench, scenarios, lab models, live cabin, layout) are set with ui_set and pressed with ui_click; call ui_state to read their ids and values.
- Only state figures that came from a tool. Never say a material or design is safe: say what was tested and what was not. Above the tested oxygen range, call it extrapolation. NASA's repository has no partial-gravity data.
- Reply in the language the user speaks.`;

/**
 * Vercel runs several copies of the Swarm function: the page's stream, an agent's call, the page's
 * answer and the person's click can each land on a different one. With a Redis (REDIS_URL, or the
 * KV_URL that the Upstash integration sets) they meet there; without it everything stays in this
 * process, which is fine for `next dev` and a single server.
 */
const SHARED_PREFIX = "firelab:swarm:";
function sharedState() {
  const url = process.env.REDIS_URL || process.env.KV_URL;
  if (!url) {
    if (process.env.VERCEL) console.warn("[swarm] no REDIS_URL: screens and approvals only work when every request hits the same instance");
    return {};
  }
  const opts = { maxRetriesPerRequest: 3, enableAutoPipelining: true };
  const client = new Redis(url, opts);
  const subscriber = new Redis(url, { ...opts, enableAutoPipelining: false });
  for (const c of [client, subscriber]) c.on("error", (e: Error) => console.error("[swarm] redis:", e.message));
  return { shared: redisShared({ client, subscriber }), store: new RedisStore({ client, prefix: SHARED_PREFIX }), sharedPrefix: SHARED_PREFIX };
}

function build(): SwarmApp {
  // the app skill (skills/app-kukulcan-fire-lab), packed by scripts/swarm-skill-bundle.mjs
  const skills = new SkillLibrary();
  skills.import(appSkill.bundle);
  const app: SwarmApp = createSwarmApp({
    name: APP_NAME,
    version: "1.0.0",
    description: "Fire-safety evidence lab over NASA's microgravity combustion records (PSI): pick a cabin atmosphere and see which tests sit near it, which investigations matter and what nobody has tested.",
    instructions: `${RESEARCH_INFO.instructions} The lab has no accounts: each browser is an anonymous visitor, and an agent token acts for the visitor who made it. screen_* and ui_* tools move that visitor's open lab page.`,
    publicUrl: process.env.PUBLIC_BASE_URL || undefined,
    auth,
    tools: [...RESEARCH_TOOLS, ...RESOURCE_TOOLS, ...ORCHESTRATOR_TOOLS].map(fromMcp).concat(screenTools(() => app)),
    ui: { sections: SECTIONS, ops: [...SCREEN_OPS], remoteUiLevel: "sensitive" },
    voice: { hint: "Ask about a cabin atmosphere, a material or an investigation; the lab moves the table and quotes the records.", language: "en" },
    skills,
    appSkill: appSkill.name,
    rateLimit: { max: 240, windowMs: 60_000 },
    ...sharedState(),
    plugins: [
      tokensPlugin,
      voicePlugin({
        providers: {
          ...(process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY ? { vapi: { publicKey: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY, assistant: { firstMessage: "Fire lab here. Which cabin are you designing?" } } } : {}),
        browser: {},
      },
        default: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY ? "vapi" : "browser",
        // anonymous visitors: 15 voice minutes each (counted per server instance)
        meter: new VoiceMeter({ creditsPerMinute: 1, budget: () => 15 }),
        extraPrompt: () => VOICE_RULES,
      }),
    ],
  });
  return app;
}

/**
 * One app per server process (Next may load this module from several route bundles). Across
 * processes the screens, approvals and audit log are shared through Redis (see sharedState).
 * In `next dev`, restart after editing this file.
 */
export function swarmApp(): SwarmApp {
  const g = globalThis as { __flSwarmApp?: SwarmApp };
  if (!g.__flSwarmApp) g.__flSwarmApp = build();
  return g.__flSwarmApp;
}

export { SwarmError };

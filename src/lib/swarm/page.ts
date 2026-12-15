"use client";
// The lab page as a Swarm screen: agents and the voice open sections, read and set the lab's
// controls and press its buttons through the same actions the voice console already uses.
// The control ids are the ones of the control registry (src/lib/controls.ts), plus the table's
// own state (environment, oxygen, pressure, test filters), so they stay stable across redesigns.
// Code generated with SI assistance (Claude Code).
import { ACTIONS, ACTION_IDS, CONTROLS, CONTROL_IDS, controls, fullSnapshot, type ActionId, type ControlDef, type ControlId } from "@/lib/controls";
import { ENVIRONMENTS } from "@/lib/environments";
import { getInvestigation } from "@/lib/lab";
import type { UiAction } from "@/lib/voiceTools";
import { SECTIONS, type ScreenOp } from "./sections";

type Args = Record<string, unknown>;
type Result = Record<string, unknown>;

export interface LabScreen {
  /** Runs one action on the table (the same switch the voice console uses). */
  act: (a: UiAction) => void;
  /** The stage view on screen now. */
  currentSection: () => string;
  /** Interface language, for the permission card. */
  lang: () => "en" | "es";
}

/** Controls owned by the table itself, not by the registry. */
const TABLE_CONTROLS = {
  "table.environment": { kind: "select", label: "Environment on the table", options: ENVIRONMENTS.map((e) => e.id) },
  "table.oxygen_pct": { kind: "slider", label: "Design oxygen", min: 10, max: 100, step: 0.1, unit: "%" },
  "table.pressure_psi": { kind: "slider", label: "Design pressure", min: 3, max: 45, step: 0.1, unit: "psi" },
  "tests.phase": { kind: "select", label: "Fuel phase filter of the tests and map", options: ["", "solid", "liquid", "gas", "smoke"] },
  "tests.material": { kind: "field", label: "Material filter of the tests and map" },
} as const;
type TableControl = keyof typeof TABLE_CONTROLS;

const KIND: Record<ControlDef["kind"], string> = { number: "slider", choice: "select", toggle: "checkbox" };

function describe(id: ControlId) {
  const d: ControlDef = CONTROLS[id];
  const base = { id, kind: KIND[d.kind], label: d.label, view: d.view, value: controls.get(id) };
  if (d.kind === "number") return { ...base, min: d.min, max: d.max, step: d.step, unit: d.unit };
  if (d.kind === "choice") return { ...base, options: d.options };
  return base;
}

function tableValue(id: TableControl) {
  const t = fullSnapshot().table;
  return { "table.environment": t.environment, "table.oxygen_pct": t.oxygen_pct, "table.pressure_psi": t.pressure_psi, "tests.phase": t.fuel_filter ?? "", "tests.material": t.material_filter ?? "" }[id];
}

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown) => (typeof v === "number" ? v : Number.parseFloat(str(v)));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function labOps(s: LabScreen): Record<string, (args: Args, actor: string) => Promise<Result> | Result> {
  const state = (): Result => ({
    ok: true,
    section: s.currentSection(),
    sections: SECTIONS.map(({ id, label }) => ({ id, label })),
    table: fullSnapshot().table,
    controls: [
      ...(Object.keys(TABLE_CONTROLS) as TableControl[]).map((id) => ({ id, ...TABLE_CONTROLS[id], value: tableValue(id) })),
      ...CONTROL_IDS.map(describe),
      ...ACTION_IDS.map((id) => ({ id, kind: "button", label: ACTIONS[id].label, view: ACTIONS[id].view })),
    ],
  });

  const set = async ({ control, value }: Args): Promise<Result> => {
    const id = str(control);
    if (id in CONTROLS) {
      if (controls.set(id as ControlId, value) === null) return { error: `"${str(value)}" is not a valid value for ${id}`, code: "bad_value", control: describe(id as ControlId) };
      s.act({ tool: "set_controls", args: { changes: [{ control: id, value: controls.get(id as ControlId) }] } });
      return { ok: true, control: id, value: controls.get(id as ControlId) };
    }
    if (id === "table.environment") {
      if (!ENVIRONMENTS.some((e) => e.id === str(value))) return { error: `valid options: ${ENVIRONMENTS.map((e) => e.id).join(", ")}`, code: "bad_option" };
      s.act({ tool: "show_environment", args: { environment: str(value) } });
    } else if (id === "table.oxygen_pct" || id === "table.pressure_psi") {
      const n = num(value);
      if (!Number.isFinite(n)) return { error: "send a number", code: "bad_value" };
      s.act({ tool: "set_atmosphere", args: id === "table.oxygen_pct" ? { o2_pct: n } : { pressure_psi: n } });
    } else if (id === "tests.phase" || id === "tests.material") {
      const t = fullSnapshot().table;
      const phase = id === "tests.phase" ? str(value) : str(t.fuel_filter);
      if (!TABLE_CONTROLS["tests.phase"].options.includes(phase as never)) return { error: "valid options: solid, liquid, gas, smoke or empty", code: "bad_option" };
      s.act({ tool: "filter_tests", args: { phase, material: id === "tests.material" ? str(value) : str(t.material_filter) } });
    } else {
      return { error: `no control "${id}"; call ui_state for the ids`, code: "no_control" };
    }
    await wait(60);
    return { ok: true, control: id, value: tableValue(id as TableControl) };
  };

  const click = async ({ control }: Args): Promise<Result> => {
    const id = str(control);
    if (!ACTION_IDS.includes(id as ActionId)) return { error: `no button "${id}"; buttons: ${ACTION_IDS.join(", ")}`, code: "no_control" };
    s.act({ tool: "press_control", args: { action: id } });
    await wait(200);
    return { ok: true, clicked: ACTIONS[id as ActionId].label, section: s.currentSection() };
  };

  const custom: Record<ScreenOp, (a: Args) => Result> = {
    environment: (a) => {
      if (!ENVIRONMENTS.some((e) => e.id === str(a.environment))) return { error: `unknown environment; options: ${ENVIRONMENTS.map((e) => e.id).join(", ")}`, code: "bad_option" };
      s.act({ tool: "show_environment", args: a });
      return { ok: true, environment: a.environment };
    },
    atmosphere: (a) => (s.act({ tool: "set_atmosphere", args: a }), { ok: true }),
    investigation: (a) => {
      const inv = getInvestigation(str(a.id));
      if (!inv) return { error: `no investigation "${str(a.id)}"`, code: "not_found" };
      s.act({ tool: "focus_investigation", args: { id: inv.accession } });
      return { ok: true, investigation: inv.accession };
    },
    filter: (a) => (s.act({ tool: "filter_tests", args: { phase: str(a.phase), material: str(a.material) } }), { ok: true }),
    video: (a) => (s.act({ tool: "play_video", args: a }), { ok: true }),
    nasa_video: () => (s.act({ tool: "watch_nasa_video", args: {} }), { ok: true }),
    chart: (a) => (s.act({ tool: "build_chart", args: a }), { ok: true, note: "the chart is being built on the analytics stage" }),
    brief: (a) => (s.act({ tool: "write_brief", args: a }), { ok: true, note: "the analysts are writing on the brief stage" }),
  };

  return { state, set, click, ...custom };
}

const ES = {
  actorBadge: { agent: "agente", voice: "voz", user: "tú" },
  actorName: { voice: "La voz", agent: "Un agente", user: "Tú" },
  actorUnknown: "La IA",
  permissionsRegion: "Permisos",
  permissionTitle: "✋ Permiso",
  wants: "quiere",
  criticalWarning: "Acción crítica: siempre pregunta y solo se aprueba con un clic.",
  allowOnce: "Permitir una vez",
  allowAlways: "Permitir siempre",
  deny: "Negar",
};

/** Connects the page to the Swarm server. Returns a stop function. */
export async function startLabScreen(s: LabScreen): Promise<() => void> {
  const { startSwarmPage, toast } = await import("@swarmprotocol/web");
  // the person sees what the voice or an agent does on their screen
  const who = (actor: string) => (s.lang() === "es" ? ES.actorName : { voice: "The voice", agent: "An agent", user: "You" })[actor as "voice" | "agent" | "user"] ?? actor;
  const ops = Object.fromEntries(
    Object.entries(labOps(s)).map(([op, fn]) => [
      op,
      async (args: Args, actor: string) => {
        const out = await fn(args, actor);
        if (actor !== "user" && op !== "state" && !out.error) toast(`${who(actor)} · ${op}${args.control ? ` ${str(args.control)}` : ""}${args.value !== undefined ? ` → ${str(args.value)}` : ""}${args.environment ? ` ${str(args.environment)}` : ""}${args.id ? ` ${str(args.id)}` : ""}`);
        return out;
      },
    ]),
  );
  const sections = Object.fromEntries(
    SECTIONS.map(({ id, label, description }) => [
      id,
      {
        label,
        description,
        open: (_params: Args, itemId?: string) => {
          if (id === "investigations" && itemId) s.act({ tool: "focus_investigation", args: { id: itemId } });
          else s.act({ tool: "open_panel", args: { panel: id } });
        },
      },
    ]),
  );
  const swarm = startSwarmPage({
    sections,
    currentSection: s.currentSection,
    ops,
    label: "Kukulcan Fire Lab",
    strings: s.lang() === "es" ? ES : undefined,
    // the lab registers its tools for in-browser agents only where the browser offers WebMCP
    webmcp: "auto",
  });
  return () => swarm.connection?.close?.();
}

// The lab's screens as Swarm sections: the views of the centre stage. Shared by the
// server (manifest, ui_open) and the page (startSwarmPage).
// Code generated with SI assistance (Claude Code).

export const SECTIONS: { id: string; label: string; description: string }[] = [
  { id: "fire", label: "Fire", description: "What happens to a flame in this cabin, and what the nearest tests did" },
  { id: "ranking", label: "Ranking", description: "Investigations ranked for the design on the table, with the reasons" },
  { id: "ask", label: "Ask + Library", description: "The orchestrator and the library of NASA and partner-agency resources" },
  { id: "videos", label: "Videos", description: "Footage of the experiments, streamed from NASA" },
  { id: "timeline", label: "Timeline", description: "Incidents, Earth technology and investigations since 1967" },
  { id: "scenarios", label: "Scenarios", description: "Cabin fire simulator: a fire starts and the crew responds" },
  { id: "lab", label: "Lab", description: "Live cabin with flame and smoke, and five published fire models" },
  { id: "environment", label: "Environment", description: "The 3D model of the cabin on the table, in full size" },
  { id: "analytics", label: "Analytics", description: "Charts and tables built on request" },
  { id: "voice", label: "Voice", description: "The voice visualizer at full size" },
  { id: "map", label: "Evidence map", description: "Every test by oxygen and pressure, with the design point" },
  { id: "investigations", label: "Investigations", description: "All combustion investigations; pass id (acronym or PSI accession) to open one" },
  { id: "tests", label: "Test records", description: "Every harmonized test record" },
  { id: "materials", label: "Materials", description: "What was burned or overheated, and at what oxygen level" },
  { id: "gaps", label: "Gaps", description: "What nobody has tested yet" },
  { id: "brief", label: "Analysts", description: "A cited brief from the Swarm Mind agents" },
  { id: "connect", label: "Connections", description: "How the voice, the MCP servers and NASA PSI connect" },
];

/** Custom screen verbs the page runs (beyond the standard ui_* verbs). */
export const SCREEN_OPS = ["environment", "atmosphere", "investigation", "filter", "video", "nasa_video", "chart", "brief"] as const;
export type ScreenOp = (typeof SCREEN_OPS)[number];

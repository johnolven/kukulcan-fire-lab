---
name: app-kukulcan-fire-lab
description: "Use Kukulcan Fire Lab for the user: Fire-safety evidence lab over NASA's microgravity combustion records (PSI): pick a cabin atmosphere and see which tests sit near it, which investigations matter and what nobody has tested. Read this before calling its tools, moving its screen or talking to it by voice."
license: Apache-2.0
metadata:
  swarm.kind: app
  swarm.version: 1.0.0
  swarm.protocol: "0.1"
  swarm.applies-to: agents,voice
  swarm.generated: swarm-build
---

# Kukulcan Fire Lab

Fire-safety evidence lab over NASA's microgravity combustion records (PSI): pick a cabin atmosphere and see which tests sit near it, which investigations matter and what nobody has tested.

## Start here
1. Call `app_manifest` (or read references/mcp.md) to see the screens and rules.
2. Data changes go through the app's tools; the `ui_*` tools only move the user's open screen.
3. Delicate actions show a permission card to the person. Wait for it; never try to approve it yourself.
4. Never by voice: delete, credentials, billing.

## Connecting
- The lab has no accounts. Each browser is an anonymous visitor. The person makes a token in the lab (Connections → Swarm Protocol → Make a token) and gives it to the agent: `claude mcp add --transport http fire-lab-swarm https://kukulcan-fire-lab.vercel.app/mcp --header "Authorization: Bearer <token>"`.
- The token acts for that visitor only: `screen_*` and `ui_*` move their open lab page, after they allow it once on the screen.
- The older public MCP servers (`/api/mcp`, `/api/resources/mcp`, `/api/orchestrator/mcp`, `/api/voice/mcp`) still work without a token, but cannot move the screen.

## Lab rules
- Only state figures that came from a tool. Records say what was tested; never call a material or design safe. Above the tested oxygen range, call it extrapolation.
- NASA's PSI repository holds no partial-gravity data: Moon and Mars can only be bounded between microgravity and Earth gravity. Rockets and propellants are outside the lab.
- `consult_swarm`, `ask_lab`, `ask_chart`, `screen_chart` and `screen_brief` call the lab's language model: use them when a written answer or chart is wanted, not for lookups.

## What you can do
- `lab_overview`: Start here. Headline numbers for the harmonized NASA PSI microgravity combustion dataset, the list of crewed environments with their design 
- `search_investigations`: Find combustion investigations by free text (acronym, fuel, material, hardware, topic). Optional filters: pillar (prevention, detection, sup
- `get_investigation`: Full record for one investigation by accession (PSI-25) or acronym (BASS-II): objective, approach, hypothesis, Earth benefits, hardware, peo
- `query_tests`: Filter the harmonized test records. Each record is one burn (granularity test), one test day (session) or a planned range (matrix). Units ar
- `evidence_for_design`: The core question of the lab: for a crewed environment or a specific atmosphere, return the closest real test records, the investigations ra
- `rank_investigations`: Rank all combustion investigations for a design atmosphere. Score out of 100 = directness to fire safety (30) + proximity of tested conditio
- `material_evidence`: What the repository holds for a material (PMMA, SIBAL, Nomex, silicone, Kapton, Teflon, Pyrell, lamp wick, wax). Returns record counts, oxyg
- `coverage_gaps`: Where the evidence is thin. Returns the list of gaps (optionally relative to a design atmosphere) and a coverage grid: number of records per
- `list_files`: List documents and directly playable videos that PSI holds for an investigation (engineering and science documents, reports, presentations, 
- `get_file_link`: Ask NASA PSI for a short-lived download link to one file. Use the exact file_name from list_files. The file stays on NASA's servers.
- `run_fire_scenario`: Simulate a fire in a sealed crew module and report what happens to the crew over ten minutes: fire size, oxygen, carbon monoxide, temperatur
- `fire_models`: Evaluate the lab's published fire models at a design atmosphere: thin-fuel flammability limit and flame spread rate for an airflow, Earth-te
- `build_chart`: Compute a chart or table from the harmonized records with an explicit specification. Returns the aggregated numbers, so a client can render 
- `ask_chart`: Describe a chart or table in plain language; the lab's language model turns it into a specification and code computes the numbers from the h
- `consult_swarm`: Ask the Swarm Mind agents (prevention, detection, suppression, lead) for a cited fire-safety brief on a design question. Each agent reads it
- `list_resources`: List the resource library: every item on the challenge's Resources tab (NASA PSI, NASA Combustion Science, the ScienceCasts video, the Resea
- `search_resources`: Search the text of the library and return the best passages, each with a citation id, its source, section and link. Use for history and less
- `get_resource`: One resource in full: summary, link and its passages in order (paged). Use the id from list_resources, for example apollo-1, mir-fire, fire-
- `incident_lessons`: What happened and what was learned in a spaceflight fire or oxygen incident: apollo-1 (cabin fire in pure oxygen on the pad, 1967), apollo-1
- `earth_benefits`: NASA fire-safety technology that reached Earth, from the Spinoff articles on the challenge's list: firefighter air tanks, the smoke-versus-d
- `partner_agencies`: Work on spacecraft fire safety by other space agencies and international teams: JAXA's FLARE experiment on Kibo with NASA and ESA, JAXA's so
- `ask_lab`: Ask one fire-safety question and get one cited answer drawn from every server: the NASA PSI test records, the published fire models, the cab
- `list_servers`: The MCP servers behind the lab, what each holds and its tools. Use it to call a server directly instead of going through ask_lab.
- `screen_environment`: Show one crewed environment on the person's lab table and load its design atmosphere.
- `screen_atmosphere`: Set the design atmosphere on the person's lab table: oxygen percent and/or pressure in psi.
- `screen_investigation`: Open the detail of one investigation on the person's screen, by acronym or PSI accession (BASS-II, PSI-25).
- `screen_filter`: Filter the test table and evidence map on screen by fuel phase and/or material text. Empty strings clear.
- `screen_video`: Play footage of an experiment on screen, streamed from NASA. investigation: BASS-II, BASS, FLEX, CFI, SPICE, SLICE, SAME-R, ACME BRE, ACME C
- `screen_nasa_video`: Show NASA's ScienceCasts video on combustion on the ISS in the library.
- `screen_chart`: Add a chart to the analytics dashboard on screen from a plain-language request (uses the lab's language model).
- `screen_brief`: Have the Swarm Mind analysts write the brief for the design on screen (uses the lab's language model).

## Screens
- `fire`: Fire — What happens to a flame in this cabin, and what the nearest tests did
- `ranking`: Ranking — Investigations ranked for the design on the table, with the reasons
- `ask`: Ask + Library — The orchestrator and the library of NASA and partner-agency resources
- `videos`: Videos — Footage of the experiments, streamed from NASA
- `timeline`: Timeline — Incidents, Earth technology and investigations since 1967
- `scenarios`: Scenarios — Cabin fire simulator: a fire starts and the crew responds
- `lab`: Lab — Live cabin with flame and smoke, and five published fire models
- `environment`: Environment — The 3D model of the cabin on the table, in full size
- `analytics`: Analytics — Charts and tables built on request
- `voice`: Voice — The voice visualizer at full size
- `map`: Evidence map — Every test by oxygen and pressure, with the design point
- `investigations`: Investigations — All combustion investigations; pass id (acronym or PSI accession) to open one
- `tests`: Test records — Every harmonized test record
- `materials`: Materials — What was burned or overheated, and at what oxygen level
- `gaps`: Gaps — What nobody has tested yet
- `brief`: Analysts — A cited brief from the Swarm Mind agents
- `connect`: Connections — How the voice, the MCP servers and NASA PSI connect

## References
- [API](references/api.md): REST endpoints, auth and errors.
- [MCP](references/mcp.md): connecting, every tool with its level.
- [UI](references/ui.md): moving the user's screen with ui_* verbs.
- [Voice](references/voice.md): what the voice can and cannot do.

# Kukulcan Fire Lab over MCP

URL: `https://kukulcan-fire-lab.vercel.app/mcp` (Streamable HTTP, stateless). Auth: bearer.

## Tools by level
- **free** (runs at once): `lab_overview`, `search_investigations`, `get_investigation`, `query_tests`, `evidence_for_design`, `rank_investigations`, `material_evidence`, `coverage_gaps`, `list_files`, `get_file_link`, `run_fire_scenario`, `fire_models`, `build_chart`, `list_resources`, `search_resources`, `get_resource`, `incident_lessons`, `earth_benefits`, `partner_agencies`, `list_servers`, `screen_investigation`, `screen_video`, `screen_nasa_video`, `app_manifest`, `whoami`, `ui_state`, `ui_open`, `ui_scroll`, `ui_highlight`, `ui_notify`, `approvals_pending`, `permissions_list`, `audit_log`
- **write** (allowed by default, can be set to ask): `ask_chart`, `consult_swarm`, `ask_lab`, `screen_environment`, `screen_atmosphere`, `screen_filter`, `screen_chart`, `screen_brief`, `ui_set`, `ui_click`, `approval_decide`, `permission_set`
- **sensitive** (asks the person): —
- **critical** (asks every time, click only): —

## Every tool
### `lab_overview` (free)
Start here. Headline numbers for the harmonized NASA PSI microgravity combustion dataset, the list of crewed environments with their design atmospheres, the agent roster, and the main evidence gaps.

```json
{
 "type": "object",
 "properties": {}
}
```

### `search_investigations` (free)
Find combustion investigations by free text (acronym, fuel, material, hardware, topic). Optional filters: pillar (prevention, detection, suppression, fundamentals, modeling) and fuel phase (solid, liquid, gas, smoke).

```json
{
 "type": "object",
 "properties": {
  "query": {
   "type": "string"
  },
  "pillar": {
   "type": "string"
  },
  "phase": {
   "type": "string"
  }
 }
}
```

### `get_investigation` (free)
Full record for one investigation by accession (PSI-25) or acronym (BASS-II): objective, approach, hypothesis, Earth benefits, hardware, people, publications with DOI, tested ranges, fuels and materials, file counts.

```json
{
 "type": "object",
 "properties": {
  "id": {
   "type": "string",
   "description": "Accession or acronym."
  }
 },
 "required": [
  "id"
 ]
}
```

### `query_tests` (free)
Filter the harmonized test records. Each record is one burn (granularity test), one test day (session) or a planned range (matrix). Units are common across investigations: oxygen in percent, pressure in atm, flow in cm/s. Fields that the source table does not give are null; assumed values are listed in `assumed`.

```json
{
 "type": "object",
 "properties": {
  "investigation": {
   "type": "string",
   "description": "Accession or acronym."
  },
  "phase": {
   "type": "string",
   "description": "solid, liquid, gas or smoke."
  },
  "material": {
   "type": "string",
   "description": "Material or fuel name contains this text."
  },
  "o2_min": {
   "type": "number"
  },
  "o2_max": {
   "type": "number"
  },
  "pressure_min_psi": {
   "type": "number"
  },
  "pressure_max_psi": {
   "type": "number"
  },
  "outcome": {
   "type": "string",
   "description": "e.g. Extinction, Self-extinguished."
  },
  "text": {
   "type": "string",
   "description": "Free text across id, fuel, geometry, notes."
  },
  "limit": {
   "type": "number",
   "description": "Default 25, max 200."
  },
  "include_raw": {
   "type": "boolean",
   "description": "Include the original source row."
  }
 }
}
```

### `evidence_for_design` (free)
The core question of the lab: for a crewed environment or a specific atmosphere, return the closest real test records, the investigations ranked by relevance with the reasons, and the evidence gaps. Distance is in steps, where one step is 10 oxygen points or 0.25 atm (3.7 psi).

```json
{
 "type": "object",
 "properties": {
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  },
  "phase": {
   "type": "string",
   "description": "Restrict nearest records to solid, liquid, gas or smoke."
  },
  "material": {
   "type": "string"
  },
  "limit": {
   "type": "number"
  }
 }
}
```

### `rank_investigations` (free)
Rank all combustion investigations for a design atmosphere. Score out of 100 = directness to fire safety (30) + proximity of tested conditions (30) + relevance of the fuel or material (20) + evidence volume (10) + data availability (10). Each entry lists the reasons.

```json
{
 "type": "object",
 "properties": {
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  },
  "pillar": {
   "type": "string",
   "description": "prevention, detection or suppression."
  }
 }
}
```

### `material_evidence` (free)
What the repository holds for a material (PMMA, SIBAL, Nomex, silicone, Kapton, Teflon, Pyrell, lamp wick, wax). Returns record counts, oxygen and flow ranges tested, outcomes, and sample records. Leave `material` empty to list every material. Says so plainly when a material was never tested.

```json
{
 "type": "object",
 "properties": {
  "material": {
   "type": "string"
  }
 }
}
```

### `coverage_gaps` (free)
Where the evidence is thin. Returns the list of gaps (optionally relative to a design atmosphere) and a coverage grid: number of records per oxygen band and pressure band, split by solid, liquid and gas fuel.

```json
{
 "type": "object",
 "properties": {
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  }
 }
}
```

### `list_files` (free)
List documents and directly playable videos that PSI holds for an investigation (engineering and science documents, reports, presentations, analyzed data, mp4 video). Raw zipped image sets are not indexed here; see the investigation page for those.

```json
{
 "type": "object",
 "properties": {
  "investigation": {
   "type": "string"
  },
  "kind": {
   "type": "string",
   "description": "video, document, or a folder name such as Reports."
  },
  "search": {
   "type": "string"
  },
  "limit": {
   "type": "number"
  }
 },
 "required": [
  "investigation"
 ]
}
```

### `get_file_link` (free)
Ask NASA PSI for a short-lived download link to one file. Use the exact file_name from list_files. The file stays on NASA's servers.

```json
{
 "type": "object",
 "properties": {
  "investigation": {
   "type": "string"
  },
  "file_name": {
   "type": "string"
  }
 },
 "required": [
  "investigation",
  "file_name"
 ]
}
```

### `run_fire_scenario` (free)
Simulate a fire in a sealed crew module and report what happens to the crew over ten minutes: fire size, oxygen, carbon monoxide, temperature, pressure, events and outcome. Also ranks the standard crew responses and gives the latest detection time that keeps the crew within every limit. This is a simplified engineering model with stated assumptions, separate from the PSI test records; it compares decisions and certifies nothing.

```json
{
 "type": "object",
 "properties": {
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  },
  "zone": {
   "type": "string",
   "enum": [
    "cabin",
    "stowage",
    "avionics"
   ],
   "description": "Where the fire starts."
  },
  "detection_s": {
   "type": "number",
   "description": "Seconds until the fire is detected (10-300). Default 60."
  },
  "gravity_g": {
   "type": "number",
   "description": "0 for microgravity, 0.17 Moon, 0.38 Mars, 1 Earth. Defaults by environment."
  },
  "ventilation_off": {
   "type": "boolean"
  },
  "extinguisher": {
   "type": "boolean"
  },
  "masks": {
   "type": "boolean"
  },
  "leave_module": {
   "type": "boolean"
  },
  "nitrogen_flood": {
   "type": "boolean"
  },
  "relief_valve": {
   "type": "boolean",
   "description": "Default true."
  }
 }
}
```

### `fire_models` (free)
Evaluate the lab's published fire models at a design atmosphere: thin-fuel flammability limit and flame spread rate for an airflow, Earth-test versus orbit margin, test burn probability, NASA CEA flame temperature, and droplet burning with cool flames. Models with stated assumptions, separate from the PSI test records.

```json
{
 "type": "object",
 "properties": {
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  },
  "airflow_cm_s": {
   "type": "number",
   "description": "Airflow at the flame, default 10."
  },
  "fuel_half_thickness_mm": {
   "type": "number",
   "description": "Default 0.1."
  },
  "material_limit_earth_pct": {
   "type": "number",
   "description": "Oxygen limit of the material in the Earth test (MOC), default 30."
  },
  "orbit_shift_pts": {
   "type": "number",
   "description": "How many oxygen points lower the limit is in orbit, 0-4, default 4."
  },
  "scatter_pts": {
   "type": "number",
   "description": "Scatter between samples in oxygen points, default 1."
  },
  "droplet_mm": {
   "type": "number",
   "description": "Initial heptane droplet diameter, default 3."
  }
 }
}
```

### `build_chart` (free)
Compute a chart or table from the harmonized records with an explicit specification. Returns the aggregated numbers, so a client can render or reason over them. bar/table: x is a category or a number field (binned); aggregate is count, mean/median/min/max (need y), or share_extinguished. scatter: x and y are number fields. group_by splits into series.

```json
{
 "type": "object",
 "properties": {
  "title": {
   "type": "string"
  },
  "chart": {
   "type": "string",
   "enum": [
    "bar",
    "scatter",
    "table"
   ]
  },
  "x": {
   "type": "string",
   "enum": [
    "investigation",
    "phase",
    "material",
    "fuel",
    "diluent",
    "outcome",
    "ignited",
    "row_type",
    "o2_pct",
    "pressure_psi",
    "flow_cm_s",
    "burn_time_s"
   ]
  },
  "y": {
   "type": "string",
   "enum": [
    "o2_pct",
    "pressure_psi",
    "flow_cm_s",
    "burn_time_s"
   ]
  },
  "aggregate": {
   "type": "string",
   "enum": [
    "count",
    "mean",
    "median",
    "min",
    "max",
    "share_extinguished"
   ]
  },
  "group_by": {
   "type": "string",
   "enum": [
    "investigation",
    "phase",
    "material",
    "fuel",
    "diluent",
    "outcome",
    "ignited",
    "row_type"
   ]
  },
  "filters": {
   "type": "object",
   "properties": {
    "investigation": {
     "type": "string"
    },
    "phase": {
     "type": "string"
    },
    "material": {
     "type": "string"
    },
    "fuel": {
     "type": "string"
    },
    "diluent": {
     "type": "string"
    },
    "outcome": {
     "type": "string"
    },
    "o2_min": {
     "type": "number"
    },
    "o2_max": {
     "type": "number"
    }
   }
  }
 },
 "required": [
  "chart",
  "x"
 ]
}
```

### `ask_chart` (write)
Describe a chart or table in plain language; the lab's language model turns it into a specification and code computes the numbers from the harmonized records. Returns the specification used and the aggregated numbers.

```json
{
 "type": "object",
 "properties": {
  "request": {
   "type": "string"
  }
 },
 "required": [
  "request"
 ]
}
```

### `consult_swarm` (write)
Ask the Swarm Mind agents (prevention, detection, suppression, lead) for a cited fire-safety brief on a design question. Each agent reads its own evidence pack from the PSI records. Takes up to a minute with the language model; set fast=true for an instant evidence-only brief.

```json
{
 "type": "object",
 "properties": {
  "question": {
   "type": "string"
  },
  "environment": {
   "type": "string",
   "description": "One of: suit, capsule, spacecraft, station, base, rover. Sets the design atmosphere to that environment's preset."
  },
  "o2_pct": {
   "type": "number",
   "description": "Oxygen concentration in percent by volume. Overrides the environment preset."
  },
  "pressure_psi": {
   "type": "number",
   "description": "Cabin pressure in psi. Overrides the environment preset."
  },
  "flow_cm_s": {
   "type": "number",
   "description": "Ventilation air speed in cm/s, if it matters for the question."
  },
  "material": {
   "type": "string"
  },
  "fast": {
   "type": "boolean"
  }
 },
 "required": [
  "question"
 ]
}
```

### `list_resources` (free)
List the resource library: every item on the challenge's Resources tab (NASA PSI, NASA Combustion Science, the ScienceCasts video, the Researcher's Guide, Apollo 1, Apollo 13, the Mir fire, and the three Spinoff articles) plus partner-agency resources (JAXA, ESA). Optional topic filter: incident, lessons, prevention, detection, suppression, earth, spinoff, partner, overview, hardware.

```json
{
 "type": "object",
 "properties": {
  "topic": {
   "type": "string"
  }
 }
}
```

### `search_resources` (free)
Search the text of the library and return the best passages, each with a citation id, its source, section and link. Use for history and lessons (Apollo 1, Apollo 13, Mir), for how the station's combustion facilities work, for what an investigation is about, and for technology that reached Earth.

```json
{
 "type": "object",
 "properties": {
  "query": {
   "type": "string"
  },
  "resource": {
   "type": "string",
   "description": "Limit to one resource id."
  },
  "topic": {
   "type": "string"
  },
  "limit": {
   "type": "number"
  }
 },
 "required": [
  "query"
 ]
}
```

### `get_resource` (free)
One resource in full: summary, link and its passages in order (paged). Use the id from list_resources, for example apollo-1, mir-fire, fire-detector, researchers-guide.

```json
{
 "type": "object",
 "properties": {
  "id": {
   "type": "string"
  },
  "from": {
   "type": "number",
   "description": "First passage to return, 1-based. Default 1."
  },
  "count": {
   "type": "number",
   "description": "Default 12, max 40."
  }
 },
 "required": [
  "id"
 ]
}
```

### `incident_lessons` (free)
What happened and what was learned in a spaceflight fire or oxygen incident: apollo-1 (cabin fire in pure oxygen on the pad, 1967), apollo-13 (oxygen tank explosion, 1970) or mir-fire (oxygen generator fire, 1997). Returns the passages on the accident, the investigation and the lessons.

```json
{
 "type": "object",
 "properties": {
  "incident": {
   "type": "string",
   "enum": [
    "apollo-1",
    "apollo-13",
    "mir-fire"
   ]
  }
 },
 "required": [
  "incident"
 ]
}
```

### `earth_benefits` (free)
NASA fire-safety technology that reached Earth, from the Spinoff articles on the challenge's list: firefighter air tanks, the smoke-versus-dust fire detector, and firefighter protective clothing.

```json
{
 "type": "object",
 "properties": {}
}
```

### `partner_agencies` (free)
Work on spacecraft fire safety by other space agencies and international teams: JAXA's FLARE experiment on Kibo with NASA and ESA, JAXA's solid combustion experiments, and the international Saffire team.

```json
{
 "type": "object",
 "properties": {}
}
```

### `ask_lab` (write)
Ask one fire-safety question and get one cited answer drawn from every server: the NASA PSI test records, the published fire models, the cabin fire simulator, and the library of NASA and partner-agency resources (Apollo 1, Apollo 13, Mir, Researcher's Guide, Spinoff, JAXA FLARE). The orchestrator decides which tools to call and returns the answer with the trace of calls it made.

```json
{
 "type": "object",
 "properties": {
  "question": {
   "type": "string"
  },
  "environment": {
   "type": "string",
   "description": "suit, capsule, spacecraft, station, base or rover."
  },
  "o2_pct": {
   "type": "number"
  },
  "pressure_psi": {
   "type": "number"
  }
 },
 "required": [
  "question"
 ]
}
```

### `list_servers` (free)
The MCP servers behind the lab, what each holds and its tools. Use it to call a server directly instead of going through ask_lab.

```json
{
 "type": "object",
 "properties": {}
}
```

### `screen_environment` (write)
Show one crewed environment on the person's lab table and load its design atmosphere.

```json
{
 "type": "object",
 "required": [
  "environment"
 ],
 "properties": {
  "environment": {
   "type": "string",
   "enum": [
    "suit",
    "capsule",
    "spacecraft",
    "station",
    "base",
    "rover"
   ]
  }
 },
 "additionalProperties": false
}
```

### `screen_atmosphere` (write)
Set the design atmosphere on the person's lab table: oxygen percent and/or pressure in psi.

```json
{
 "type": "object",
 "properties": {
  "o2_pct": {
   "type": "number",
   "minimum": 10,
   "maximum": 100
  },
  "pressure_psi": {
   "type": "number",
   "minimum": 3,
   "maximum": 45
  }
 },
 "additionalProperties": false
}
```

### `screen_investigation` (free)
Open the detail of one investigation on the person's screen, by acronym or PSI accession (BASS-II, PSI-25).

```json
{
 "type": "object",
 "required": [
  "id"
 ],
 "properties": {
  "id": {
   "type": "string",
   "maxLength": 40
  }
 },
 "additionalProperties": false
}
```

### `screen_filter` (write)
Filter the test table and evidence map on screen by fuel phase and/or material text. Empty strings clear.

```json
{
 "type": "object",
 "properties": {
  "phase": {
   "type": "string",
   "enum": [
    "",
    "solid",
    "liquid",
    "gas",
    "smoke"
   ]
  },
  "material": {
   "type": "string",
   "maxLength": 80
  }
 },
 "additionalProperties": false
}
```

### `screen_video` (free)
Play footage of an experiment on screen, streamed from NASA. investigation: BASS-II, BASS, FLEX, CFI, SPICE, SLICE, SAME-R, ACME BRE, ACME CLD Flame, ACME E-FIELD Flames, ACME s-Flame; search: words from the file name.

```json
{
 "type": "object",
 "required": [
  "investigation"
 ],
 "properties": {
  "investigation": {
   "type": "string",
   "maxLength": 40
  },
  "search": {
   "type": "string",
   "maxLength": 80
  }
 },
 "additionalProperties": false
}
```

### `screen_nasa_video` (free)
Show NASA's ScienceCasts video on combustion on the ISS in the library.

```json
{
 "type": "object",
 "properties": {},
 "additionalProperties": false
}
```

### `screen_chart` (write)
Add a chart to the analytics dashboard on screen from a plain-language request (uses the lab's language model).

```json
{
 "type": "object",
 "required": [
  "request"
 ],
 "properties": {
  "request": {
   "type": "string",
   "maxLength": 500
  }
 },
 "additionalProperties": false
}
```

### `screen_brief` (write)
Have the Swarm Mind analysts write the brief for the design on screen (uses the lab's language model).

```json
{
 "type": "object",
 "properties": {
  "question": {
   "type": "string",
   "maxLength": 600
  }
 },
 "additionalProperties": false
}
```

### `app_manifest` (free)
What this app is: its screens (sections), UI verbs, permission rules, voice hints and the name of its skill. Call it first.

```json
{
 "type": "object",
 "properties": {}
}
```

### `whoami` (free)
Who is calling: user, organization, actor (user, voice or agent) and whether this connection may approve permissions.

```json
{
 "type": "object",
 "properties": {}
}
```

### `ui_state` (free)
What the user sees right now on their open screen: the section, its panels and every control (id, kind, label, value). Use the ids with ui_set and ui_click.

```json
{
 "type": "object",
 "properties": {
  "all": {
   "type": "boolean",
   "description": "include menus and headers"
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_open` (free)
Open a section of the app on the user's screen (fire, ranking, ask, videos, timeline, scenarios, lab, environment, analytics, voice, map, investigations, tests, materials, gaps, brief, connect), optionally with an item id or params.

```json
{
 "type": "object",
 "required": [
  "section"
 ],
 "properties": {
  "section": {
   "type": "string",
   "enum": [
    "fire",
    "ranking",
    "ask",
    "videos",
    "timeline",
    "scenarios",
    "lab",
    "environment",
    "analytics",
    "voice",
    "map",
    "investigations",
    "tests",
    "materials",
    "gaps",
    "brief",
    "connect"
   ]
  },
  "id": {
   "type": "string"
  },
  "params": {
   "type": "object"
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_set` (write)
Set a value on a control of the open screen (type in a field, pick an option, move a slider, tick a box). Get control ids from ui_state.

```json
{
 "type": "object",
 "required": [
  "control",
  "value"
 ],
 "properties": {
  "control": {
   "type": "string"
  },
  "value": {
   "type": [
    "string",
    "number",
    "boolean"
   ]
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_click` (write)
Press a button or link on the open screen. Delicate buttons ask the user first. Get control ids from ui_state.

```json
{
 "type": "object",
 "required": [
  "control"
 ],
 "properties": {
  "control": {
   "type": "string"
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_scroll` (free)
Scroll the open screen to top, bottom or a control id.

```json
{
 "type": "object",
 "required": [
  "to"
 ],
 "properties": {
  "to": {
   "type": "string"
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_highlight` (free)
Point something out to the user: outline a control with an optional short text.

```json
{
 "type": "object",
 "required": [
  "control"
 ],
 "properties": {
  "control": {
   "type": "string"
  },
  "text": {
   "type": "string",
   "maxLength": 140
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `ui_notify` (free)
Show a short message on the open screen.

```json
{
 "type": "object",
 "required": [
  "text"
 ],
 "properties": {
  "text": {
   "type": "string",
   "maxLength": 300
  },
  "level": {
   "type": "string",
   "enum": [
    "info",
    "success",
    "warning",
    "error"
   ]
  },
  "device": {
   "type": "string",
   "description": "web, desktop, ios or android; default: the screen used last"
  }
 },
 "additionalProperties": false
}
```

### `approvals_pending` (free)
What is waiting for the user's permission right now. A hub that may approve polls this.

```json
{
 "type": "object",
 "properties": {}
}
```

### `approval_decide` (write)
Answer a pending permission for the user: once, always or deny. Only a connection the user marked "may approve" can allow; agents never approve; critical actions are approved only with a click on the app screen.

```json
{
 "type": "object",
 "required": [
  "id",
  "decision"
 ],
 "properties": {
  "id": {
   "type": "string"
  },
  "decision": {
   "type": "string",
   "enum": [
    "once",
    "always",
    "deny"
   ]
  },
  "via": {
   "type": "string",
   "enum": [
    "click",
    "voice"
   ]
  }
 },
 "additionalProperties": false
}
```

### `permissions_list` (free)
The user's permission settings: each action, its level and whether it asks, is allowed or denied, and whether the voice may do it.

```json
{
 "type": "object",
 "properties": {}
}
```

### `permission_set` (write)
Change one permission setting (ask, allow, deny). An AI can only make it stricter, and only through a connection the user marked "may approve".

```json
{
 "type": "object",
 "required": [
  "key",
  "value"
 ],
 "properties": {
  "key": {
   "type": "string"
  },
  "value": {
   "type": "string",
   "enum": [
    "ask",
    "allow",
    "deny"
   ]
  }
 },
 "additionalProperties": false
}
```

### `audit_log` (free)
Recent entries of the audit log: who did what (user, voice or agent), when, and the result.

```json
{
 "type": "object",
 "properties": {
  "limit": {
   "type": "integer",
   "minimum": 1,
   "maximum": 200
  }
 },
 "additionalProperties": false
}
```

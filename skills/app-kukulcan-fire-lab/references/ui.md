# Moving the screen of Kukulcan Fire Lab

The `ui_*` tools act on the screen the person has open (the one used last, or `device`). If the app is not open you get `no_screen`: ask them to open it.

| Verb | Use |
|---|---|
| `ui_state` | what is on screen: section, panels, controls with ids |
| `ui_open` | open a section (fire, ranking, ask, videos, timeline, scenarios, lab, environment, analytics, voice, map, investigations, tests, materials, gaps, brief, connect) |
| `ui_set` | type or choose a value in a control (id from ui_state) |
| `ui_click` | press a button; delicate ones ask the person first |
| `ui_scroll` | top, bottom or a control |
| `ui_highlight` | point something out with a short text |
| `ui_notify` | a short message on screen |

Rules: call `ui_state` before `ui_set`/`ui_click`; passwords, keys and the permission card can never be touched; an agent connected from outside needs the person's permission (`ui_remote`) the first time.

Extra verbs of this app: environment, atmosphere, investigation, filter, video, nasa_video, chart, brief.


## Control ids of this lab

`ui_set` takes these ids (they do not change when the page is redesigned). The matching view opens by itself.

| Control | What | Values |
|---|---|---|
| `table.environment` | Environment on the table | suit, capsule, spacecraft, station, base, rover |
| `table.oxygen_pct` | Design oxygen | 10 to 100 % |
| `table.pressure_psi` | Design pressure | 3 to 45 psi |
| `tests.phase` | Fuel phase filter of the tests and map | solid, liquid, gas, smoke, or empty |
| `tests.material` | Material filter of the tests and map | text |
| `fire.fuel` | Fuel type on the flame bench | solid, liquid, gas |
| `fire.flow` | Air flow on the flame bench | 0 to 60 cm/s |
| `fire.diluent` | Diluent gas on the flame bench | none, N2, CO2, He |
| `scenario.zone` | Where the fire starts | cabin, stowage, avionics |
| `scenario.detection` | Time to detect the fire | 10 to 300 s |
| `scenario.gravity` | Gravity in the scenario | auto, microgravity, moon, mars, earth |
| `scenario.fans_off` | Crew turns the ventilation off | true, false |
| `scenario.masks` | Crew puts masks on | true, false |
| `scenario.extinguisher` | Crew uses the extinguisher | true, false |
| `scenario.nitrogen` | Flood the module with nitrogen | true, false |
| `scenario.leave` | Crew leaves the module | true, false |
| `scenario.relief` | Pressure relief valve | true, false |
| `lab.case` | Which lab case is shown | cabin, map, margin, test, flame, droplet |
| `lab.dimension` | Lab graph in 2D or 3D | 2d, 3d |
| `lab.airflow` | Airflow at the flame (flammability map) | 0.3 to 100 cm/s |
| `lab.thickness` | Fuel half-thickness (flammability map) | 0.03 to 1 mm |
| `lab.material_limit` | Material oxygen limit in the Earth test | 14 to 60 % O2 |
| `lab.orbit_shift` | How much lower the limit is in orbit | 0 to 4 points |
| `lab.scatter` | Scatter between samples | 0.2 to 3 points |
| `lab.samples` | Samples tested | 1 to 10 |
| `lab.droplet` | Droplet size | 1 to 9 mm |
| `cabin.fans` | Cabin ventilation fans running | true, false |
| `cabin.gravity` | Gravity in the live cabin | auto, microgravity, moon, mars, earth |
| `cabin.show` | What the live cabin shows | flame, o2, co |
| `cabin.running` | Live cabin simulation running | true, false |
| `env.drawing` | Environment drawing in 3D or 2D | 3d, 2d |
| `ui.theme` | Appearance of the whole site: dark or light mode | dark, light |
| `ui.lang` | Language of the interface: English (en) or Spanish (es) | en, es |
| `layout.voice` | Voice panel docked on the right or floating | docked, floating |
| `layout.left` | Width of the environment column | 200 to 620 px |
| `layout.right` | Width of the voice column | 200 to 620 px |

`ui_click` presses these buttons:

| Button | What |
|---|---|
| `scenario.play` | Play the fire scenario from the start |
| `scenario.pause` | Pause the fire scenario playback |
| `cabin.extinguisher` | Fire the extinguisher in the live cabin |
| `cabin.restart` | Restart the fire in the live cabin |

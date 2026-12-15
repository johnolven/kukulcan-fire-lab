# Swarm Protocol conformance: Kukulcan Fire Lab

- Protocol: swarm/0.1
- URL: http://localhost:3418
- Date: 2026-12-15T03:24:48.247Z
- **Verdict: conformant with warnings**
- Pass 24 · Fail 1 (must: 0) · Skipped 2 · Manual 3

| | ID | Level | Check | Detail |
|---|---|---|---|---|
| ✅ | M1 | must | Publishes /.well-known/swarm-app.json and it is valid |  |
| ✅ | M2 | must | The manifest lists UI sections, verbs and the voice blacklist | 17 sections |
| ✅ | M3 | should | Has an app skill (SKILL.md) that explains API, MCP, UI and voice | app-kukulcan-fire-lab |
| ✅ | P1 | must | MCP endpoint refuses calls without a token (401) | HTTP 401 |
| ✅ | P2 | must | MCP initialize, tools/list and ping work | 47 tools |
| ✅ | P3 | must | Every tool has a description and an input schema of type object |  |
| ✅ | P4 | must | Built-in tools exist: app_manifest, whoami, ui_* verbs, approvals, permissions, audit |  |
| ✅ | P5 | should | Tool errors come back as results the model can read (isError), not protocol errors | get_investigation: isError result |
| ❌ | P6 | should | OAuth 2.1 discovery for MCP clients (PKCE S256, dynamic registration) | no OAuth metadata |
| ✅ | A1 | must | Every MCP tool is also a REST endpoint described in OpenAPI 3.1 | 47 paths |
| ✅ | A2 | must | Cookie-authenticated writes from another site are blocked | HTTP 403 |
| ✅ | S1 | must | Without an open screen, a delicate action from an agent is refused at once (not left hanging) | HTTP 403 no_screen_to_approve |
| ✅ | S2 | must | The permission card reaches the open screen and 'once' lets the call through | once card=true |
| ✅ | S3 | must | 'Deny' stops the call with permission_denied | HTTP 403 permission_denied |
| ✅ | S4 | must | An agent token cannot approve permissions | agent refused |
| ⏭️ | S5 | must | The voice never runs delete, credentials or billing actions, even if allowed | no delete-tagged tool to check |
| ✅ | S6 | must | Critical actions have no 'always' and need a click on the app screen | canAllowAlways=false hubRefused=true |
| ✅ | S7 | should | 'Always' is remembered and can be reset by the person | cards=1 second=allow reset=200 |
| ✅ | U1 | must | UI verbs say no_screen (409) when the app is not open | HTTP 409 |
| ✅ | U2 | must | UI verbs reach the open screen and wait for its answer (ack) | HTTP 200 |
| ✅ | U3 | must | Only the same user can answer a screen request | other user got HTTP 404 |
| ✋ | U4 | must | Controls have stable ids (data-swarm) and passwords, keys and the permission card are never touchable by the AI | check by hand |
| ✋ | U5 | should | The person sees what the AI touches (highlight with 'voice'/'agent' label) and an activity log | check by hand |
| ✅ | L1 | must | Writes and permission decisions are in the audit log with actor (user, voice, agent) | 16 entries |
| ✅ | L2 | must | The audit hash chain verifies | {"ok":true,"count":16} |
| ✅ | V1 | should | Voice config lists providers and never offers blacklisted tools to the voice | providers: browser |
| ✅ | V2 | should | Voice sessions are metered and keys never reach the browser | metered 1s |
| ✋ | V3 | should | A real call: 'open <section>' moves the screen, a delicate action shows the card, results are spoken in order | check by hand |
| ⏭️ | B1 | may | Brain tools respect private notes | no brain |
| ✅ | K1 | should | Skills are listed and readable through MCP (skills_list, skill_read) | ok |

Manual items (✋) are checked by a person with the app open; tick them in this file when done.
## Manual items

Run against a local production build (`next build && next start`), 2026-12-14.

| | ID | Check | Result |
|---|---|---|---|
| ✅ | U4 | Stable control ids; nothing secret touchable | `ui_state`/`ui_set`/`ui_click` use the control registry ids (`src/lib/controls.ts`) plus `table.*` and `tests.*`, never DOM positions. The lab has no passwords or keys on screen; the token block in Connections is `data-swarm-never` and token minting refuses the voice and agents. |
| ✅ | U5 | The person sees what the AI touches | Every voice or agent action shows a toast ("The voice · set scenario.detection → 120"); outside agents get the permission card first. |
| ⏳ | V3 | A real voice call | Not run: no Vapi key in this environment. The Swarm voice offers Vapi when `NEXT_PUBLIC_VAPI_PUBLIC_KEY` is set; the lab's own Vapi console is unchanged. |

S5 is skipped because the lab has no delete, credentials or billing tools. P6 (OAuth 2.1, a should) is left out: the SDK's OAuth server keeps clients and codes in a local SQLite file, which does not survive across serverless instances on Vercel.

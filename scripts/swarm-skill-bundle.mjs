// Packs skills/app-kukulcan-fire-lab/ into src/lib/swarm/app-skill.json so the server can
// serve the app skill without reading files at runtime (serverless). Run after editing it:
//   npm run swarm:skill-bundle
// Code generated with SI assistance (Claude Code).
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const name = "app-kukulcan-fire-lab";
const dir = path.join(root, "skills", name);
const bundle = {};
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(d, e.name);
    if (e.isDirectory()) walk(full);
    else bundle[`${name}/${path.relative(dir, full).split(path.sep).join("/")}`] = fs.readFileSync(full, "utf8");
  }
};
walk(dir);
fs.writeFileSync(path.join(root, "src/lib/swarm/app-skill.json"), JSON.stringify({ name, bundle }, null, 1) + "\n");
console.log(`packed ${Object.keys(bundle).length} files of ${name}`);

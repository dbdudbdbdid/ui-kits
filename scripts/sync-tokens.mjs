import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(path.join(root, "packages/tokens/tokens.css"));
const check = process.argv.includes("--check");
const requested = process.argv.filter((arg) => !arg.startsWith("--")).slice(2);
const templates = (
  await readdir(path.join(root, "templates"), { withFileTypes: true })
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
for (const name of requested) {
  if (!templates.includes(name)) throw new Error(`Unknown template: ${name}`);
}
let drift = false;
for (const name of requested.length ? requested : templates) {
  const target = path.join(root, "templates", name, "src/styles/tokens.css");
  if (check) {
    const current = await readFile(target).catch(() => Buffer.alloc(0));
    if (!source.equals(current)) {
      console.error(`Token drift: ${name}`);
      drift = true;
    } else console.log(`Verified: ${name}`);
  } else {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, source);
    console.log(`Synced: ${name}`);
  }
}
if (drift) process.exitCode = 1;

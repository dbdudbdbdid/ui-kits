import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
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
  const implemented = await readFile(
    path.join(root, "templates", name, "package.json"),
  ).then(
    () => true,
    () => false,
  );
  for (const file of implemented
    ? ["tokens.css", "accents.css"]
    : ["tokens.css"]) {
    const source = await readFile(path.join(root, "packages/tokens", file));
    const target = path.join(root, "templates", name, "src/styles", file);
    if (check) {
      const current = await readFile(target).catch(() => Buffer.alloc(0));
      if (!source.equals(current)) {
        console.error(`Token drift: ${name}/${file}`);
        drift = true;
      } else console.log(`Verified: ${name}/${file}`);
    } else {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, source);
      console.log(`Synced: ${name}/${file}`);
    }
  }
}
if (drift) process.exitCode = 1;

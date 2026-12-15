// Fetch once. The comparison, tests and deployment must use the same snapshots.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { digest, readReport, reports } from "./reports.js";

const dir = join(process.env.RUNNER_TEMP, "reports");
mkdirSync(dir, { recursive: true });
const hashes = {};
for (const key of Object.keys(reports)) {
  const text = readReport(key);
  writeFileSync(join(dir, key + ".md"), text);
  hashes[key] = digest(text);
}
let changed = true;
if (process.env.GITHUB_EVENT_NAME === "schedule") {
  try {
    const res = await fetch("https://casruta.github.io/report-hashes.json", { signal: AbortSignal.timeout(15000) });
    if (res.ok) changed = JSON.stringify(await res.json()) !== JSON.stringify(hashes);
  } catch (error) {
    console.warn("Could not compare published hashes, rebuilding", error.message);
  }
}
appendFileSync(process.env.GITHUB_ENV, "REPORT_DIR=" + dir + "\n");
appendFileSync(process.env.GITHUB_OUTPUT, "changed=" + changed + "\n");

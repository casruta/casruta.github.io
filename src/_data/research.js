import { execFileSync } from "node:child_process";

// Build the two views from the same reviewed CSVs. Never read a remote working copy.
export default function () {
  return JSON.parse(execFileSync("python3", ["-B", "reports/projects/verification/web.py"], {
    encoding: "utf8", maxBuffer: 4 * 1024 * 1024,
  }));
}

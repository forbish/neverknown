import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Prettier's directory scan does not honour Git's clone-local exclusions.
const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(existsSync);

const prettier = fileURLToPath(
  import.meta.resolve("prettier/bin/prettier.cjs"),
);
const result = spawnSync(
  process.execPath,
  [prettier, "--check", "--ignore-unknown", "--", ...files],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

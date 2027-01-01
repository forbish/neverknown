import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Read only the proposed HTML. The caller supplies both programs from trusted pins.
export function verifyLink(html, release) {
  const urls = html.match(/https:\/\/cdn\.jsdelivr\.net[^\s;"]+/g);
  assert.equal(urls?.length, 2, "Expected one CSP source and one CDN link");
  const [source, href] = urls;
  assert.equal(source, href);
  const version =
    /^https:\/\/cdn\.jsdelivr\.net\/gh\/forbish\/GlassKitPreset@v(\d+\.\d+\.\d+)\/dist\/glasskit-preset\.css$/.exec(
      href,
    )?.[1];
  assert.ok(version, "Expected a versioned GlassKitPreset URL");
  const policy =
    /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*\/?>/i.exec(
      html,
    )?.[1];
  assert.ok(policy);
  const styles = policy
    .split(";")
    .map((rule) => rule.trim().split(/\s+/))
    .filter(([name]) => /^style-src/i.test(name));
  assert.deepEqual(styles, [["style-src", "'self'", href]]);
  const link =
    /<link\s+rel="stylesheet"\s+href="(https:[^"]+)"\s+integrity="(sha384-[A-Za-z0-9+/]{64})"\s+crossorigin="anonymous"\s+referrerpolicy="no-referrer"\s*\/?>/.exec(
      html,
    );
  assert.equal(link?.[1], href);
  const expected = release(version);
  assert.deepEqual({ href, integrity: link[2] }, expected);
  return expected;
}

if (import.meta.main) {
  const verified = verifyLink(readFileSync(0, "utf8"), (version) =>
    JSON.parse(
      execFileSync(process.execPath, [process.argv[2], "release", version], {
        encoding: "utf8",
      }),
    ),
  );
  console.log(JSON.stringify(verified));
}

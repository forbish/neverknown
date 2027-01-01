import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyLink } from "../.github/scripts/verify-preset-link.mjs";

test("the protected check binds both stylesheet URLs and SRI to the release", () => {
  const href =
    "https://cdn.jsdelivr.net/gh/forbish/GlassKitPreset@v1.2.3/dist/glasskit-preset.css";
  const integrity = "sha384-" + "A".repeat(64);
  const html = `<meta http-equiv="Content-Security-Policy" content="style-src 'self' ${href}" />
    <link rel="stylesheet" href="${href}" integrity="${integrity}" crossorigin="anonymous" referrerpolicy="no-referrer" />`;
  const release = (version) => {
    assert.equal(version, "1.2.3");
    return { href, integrity };
  };
  assert.deepEqual(verifyLink(html, release), { href, integrity });
  assert.deepEqual(
    verifyLink(html.replace(href, href + "; script-src 'self'"), release),
    { href, integrity },
  );
  for (const invalid of [
    html.replace("1.2.3", "1.2.4"),
    html.replace("'self'", "'self' *"),
    html.replace("sha384-A", "sha384-B"),
    html.replaceAll("1.2.3", "main"),
    html + html,
  ])
    assert.throws(() => verifyLink(invalid, release));
});

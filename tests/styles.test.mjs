import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("all referenced theme properties have a declaration", async () => {
  const css = await readFile(
    new URL("../dist/style.css", import.meta.url),
    "utf8",
  );
  const names = new Set(
    Array.from(css.matchAll(/(--[\w-]+)\s*:/g), (match) => match[1]),
  );
  for (const [, name] of css.matchAll(/var\((--[\w-]+)\b/g)) {
    assert.ok(names.has(name), "Missing CSS property " + name);
  }
});

test("the only external stylesheet is a versioned GlassKitPreset with SRI", async () => {
  const html = await readFile(
    new URL("../dist/index.html", import.meta.url),
    "utf8",
  );
  const urls = html.match(/https:\/\/cdn\.jsdelivr\.net[^"]+/g);
  assert.equal(urls?.length, 2);
  const [source, href] = urls;
  assert.equal(source, href);
  assert.ok(html.includes(`style-src 'self' ${source}"`));
  assert.match(
    href,
    /^https:\/\/cdn\.jsdelivr\.net\/gh\/forbish\/GlassKitPreset@v\d+\.\d+\.\d+\/dist\/glasskit-preset\.css$/,
  );
  assert.match(
    html,
    /integrity="sha384-[A-Za-z0-9+/]{64}"\s+crossorigin="anonymous"\s+referrerpolicy="no-referrer"/,
  );
});

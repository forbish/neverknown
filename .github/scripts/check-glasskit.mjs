import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { chromium, devices } from "playwright-core";
import { exercise } from "./glasskit-exercise.mjs";

const { href, integrity } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const origin = "https://neverknown.invalid/";
const files = new Set(readdirSync("dist"));
const browser = await chromium.launch();
try {
  for (const [viewport, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
  ]) {
    for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({
        viewport: { width, height },
        userAgent:
          viewport === "mobile" ? devices["iPhone 13"].userAgent : undefined,
        colorScheme: theme,
        isMobile: viewport === "mobile",
        hasTouch: viewport === "mobile",
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(10000);
      let requests = 0;
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url === href) {
          requests++;
          return route.continue();
        }
        const name = url.slice(origin.length) || "index.html";
        if (!url.startsWith(origin) || !files.has(name)) {
          errors.push("Unexpected request");
          return route.abort();
        }
        return route.fulfill({ path: "dist/" + name });
      });
      const [css] = await Promise.all([
        page.waitForResponse(href),
        page.goto(origin),
      ]);
      assert.equal(css.status(), 200);
      assert.match(css.headers()["content-type"], /^text\/css(?:;|$)/i);
      const link = page.locator('link[href*="glasskit-preset.css"]');
      assert.equal(requests, 1);
      assert.equal(await link.getAttribute("href"), href);
      assert.equal(await link.getAttribute("integrity"), integrity);
      assert.equal(await link.getAttribute("crossorigin"), "anonymous");
      assert.ok(
        await link.evaluate((el) => el.sheet?.cssRules.length > 0),
        "Browser rejected the stylesheet",
      );
      await exercise(page, { theme, viewport });
      assert.deepEqual(errors, []);
      await page.close();
      console.log(viewport, theme, "passed");
    }
  }
} finally {
  await browser.close();
}

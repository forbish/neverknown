import assert from "node:assert/strict";

export async function exercise(page, { theme, viewport }) {
  const byId = (id) => page.locator("#" + id);
  const readTheme = () => page.locator("html").getAttribute("data-theme");
  const initial = await readTheme();
  assert.equal(initial, theme);
  await page.keyboard.press("Tab");
  assert.ok(
    await byId("background-mode").evaluate(
      (el) =>
        el.matches(":focus-visible") &&
        getComputedStyle(el).outlineStyle !== "none",
    ),
    "Missing keyboard focus",
  );
  for (const expected of [initial === "dark" ? "light" : "dark", initial]) {
    await byId("background-mode").click();
    assert.equal(await readTheme(), expected);
  }

  const output = byId("placeholder");
  async function masked(length) {
    assert.equal(await output.getAttribute("aria-hidden"), "true");
    assert.ok(
      await output.evaluate(
        (el, n) => el.textContent === "*".repeat(n),
        length,
      ),
      "Unexpected mask",
    );
  }
  await masked(32);
  await byId("generate").click();
  await masked(32);
  for (const name of ["Copy password", "Show password"])
    assert.ok(
      await page.getByRole("button", { name, exact: true }).isEnabled(),
    );

  const strength = byId("strength");
  const tooltip = (opacity) =>
    page.waitForFunction(
      (expected) =>
        getComputedStyle(document.querySelector("#strength"), "::after")
          .opacity === expected,
      opacity,
      { timeout: 2000 },
    );
  if (
    viewport === "mobile" &&
    (await page.evaluate(() => navigator.maxTouchPoints > 0))
  )
    await strength.tap();
  else await strength.click();
  await tooltip("1");
  await strength.press("Escape");
  await tooltip("0");
  const symbols = page.getByRole("combobox", { name: "Symbols", exact: true });
  assert.equal(await symbols.inputValue(), "common");
  await symbols.selectOption("extended");
  assert.equal(await symbols.inputValue(), "extended");
  await symbols.selectOption("common");

  const type = page.getByLabel("Type", { exact: true });
  await type.selectOption("pin");
  await byId("length-number").fill("1");
  await masked(1);
  assert.equal(await strength.getAttribute("data-rating"), "weak");
  await byId("length-number").fill("20");
  await byId("length-slider").press("Home");
  assert.equal(await byId("length-number").inputValue(), "1");
  await masked(1);
  await type.selectOption("hex");
  await byId("length-number").fill("19");
  await masked(19);
  await type.selectOption("base64");
  const url = byId("urlSafe");
  const before = await url.isChecked();
  await url.click();
  assert.equal(await url.isChecked(), !before);
  await type.selectOption("uuid");
  assert.ok(await byId("length-number").isHidden());
  await page.getByLabel("Wrapper").selectOption("{}");
  await masked(38);
  await type.selectOption("alphanumeric");
  assert.ok(await byId("symbols").isVisible());
  assert.ok(!(await byId("save-settings").isChecked()));
  const link = page.locator(".signature a");
  assert.equal(
    await link.getAttribute("href"),
    "https://github.com/forbish/neverknown",
  );
  assert.equal(await link.locator("#app-version").count(), 1);
  await link.scrollIntoViewIfNeeded();
  const gap = await page.locator(".signature").evaluate((el) => {
    const r = el.getBoundingClientRect();
    if (
      r.top <
      document.querySelector("main").getBoundingClientRect().bottom - 1
    )
      return -1;
    const pane = el.closest(".scroll-pane");
    return pane
      ? pane.scrollHeight -
          pane.scrollTop -
          (r.bottom - pane.getBoundingClientRect().top)
      : document.documentElement.scrollHeight - scrollY - r.bottom;
  });
  assert.ok(gap >= 12 && gap <= 20, "Footer gap " + gap);
  if (viewport === "mobile") {
    await byId("customEnabled").click();
    await byId("custom").focus();
    const visible = await byId("custom").evaluate(async (field) => {
      const pane = field.closest(".scroll-pane");
      pane.scrollTop = pane.scrollHeight;
      // Simulate a keyboard that leaves the layout viewport unchanged.
      Object.defineProperty(visualViewport, "height", { value: 500 });
      visualViewport.dispatchEvent(new Event("resize"));
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const rect = field.getBoundingClientRect();
      const style = getComputedStyle(field);
      const width = parseFloat(style.outlineWidth);
      const ring = Math.max(0, width + parseFloat(style.outlineOffset));
      return (
        document.activeElement === field &&
        width > 0 &&
        style.outlineStyle !== "none" &&
        rect.top >= ring &&
        rect.bottom + ring <= visualViewport.height
      );
    });
    assert.ok(visible, "Keyboard obscures the custom field focus ring");
  }
}

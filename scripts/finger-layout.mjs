// node scripts/finger-layout.mjs [port|live]
// Requires Chrome and Playwright on NODE_PATH. Defaults to localhost.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] === "live"
  ? "https://mwohaji.kr"
  : "http://127.0.0.1:" + (Number(process.argv[2]) || 3000);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await page.route("**/*", (route) =>
    route
      .request()
      .url()
      .startsWith(base + "/")
      ? route.continue()
      : route.abort(),
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(18000);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 10,
  });
  const touch = (type, touchPoints = []) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
  const phase = (name) =>
    page.locator('.chase-panel[data-phase="' + name + '"]').waitFor();
  const field = page.locator(".chase-field");
  const scene = async (width, height, large) => {
    await page.setViewportSize({ width, height });
    await page.goto(base + "/game/finger", { waitUntil: "domcontentloaded" });
    // Rendering is suspended when the playfield starts below the fold.
    await field.scrollIntoViewIfNeeded();
    await page.locator("canvas[data-drawn]").waitFor();
    const mode = page.getByRole("button", { name: "동시에 터치", exact: true });
    if ((await mode.getAttribute("aria-pressed")) !== "true") await mode.tap();
    if (large) {
      await page.locator(".expand-btn").tap();
      await page.locator(".party.expanded").waitFor();
    }
    await page.evaluate(() => document.fonts.ready);
    await field.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await page.waitForTimeout(200);
  };
  // Measure in viewport CSS pixels, not percentages of the board: normalized
  // coordinates can look perfect even when a phase change moves the whole board.
  const measure = async (initial, points) => {
    const actual = await field.evaluate((el) => {
      const field = el.getBoundingClientRect();
      const centers = Array.from(el.querySelectorAll("circle"), (circle) => {
        const rect = circle.getBoundingClientRect();
        return [rect.x + rect.width / 2, rect.y + rect.height / 2];
      });
      return { box: [field.x, field.y, field.width, field.height], centers };
    });
    assert.equal(actual.centers.length, points.length);
    const drift = Math.max(
      ...points.map(({ x, y }, i) =>
        Math.hypot(actual.centers[i][0] - x, actual.centers[i][1] - y),
      ),
    );
    const change = Math.max(
      ...actual.box.map((v, i) =>
        Math.abs(v - [initial.x, initial.y, initial.width, initial.height][i]),
      ),
    );
    assert(
      change < 0.5 && drift < 1,
      JSON.stringify({ initial, actual, change, drift }),
    );
    return drift;
  };
  for (const [width, height, large, finish] of [
    [765, 845, false],
    [765, 845, true, true],
    [845, 765, true, true],
    [345, 812, true],
    [360, 800, false],
    [390, 844, true],
    [430, 932, false],
    [844, 390, true],
    [320, 680, true],
  ]) {
    await scene(width, height, large);
    const box = await field.boundingBox();
    const points = [
      [0.22, 0.21],
      [0.73, 0.26],
      [0.35, 0.71],
      [0.82, 0.79],
    ].map(([x, y], i) => ({
      id: i + 1,
      x: Math.round(box.x + box.width * x),
      y: Math.round(box.y + box.height * y),
    }));
    if (finish) {
      await touch("touchStart", points.slice(0, 2));
      await phase("counting");
      await touch("touchCancel");
      await phase("idle");
      assert.equal(await field.locator("circle").count(), 0);
    }
    await touch("touchStart", points);
    await phase("counting");
    const drift = [await measure(box, points)];
    if (finish) {
      points[0].x = Math.round(box.x + 9);
      await touch("touchMove", points);
      await page.waitForTimeout(120);
      drift.push(await measure(box, points));
    }
    await phase("hunting");
    await page.waitForTimeout(160);
    drift.push(await measure(box, points));
    await touch("touchEnd");
    drift.push(await measure(box, points));
    if (finish) {
      await phase("bitten");
      await page.waitForTimeout(140);
      drift.push(await measure(box, points));
      await page.waitForTimeout(500);
      assert.equal(await field.locator('circle[r="40"]').count(), 1);
      drift.push(await measure(box, points));
      await page.locator(".chase-reset button").tap();
      await phase("idle");
      assert.equal(await field.locator("circle").count(), 0);
    }
    console.log(
      width,
      height,
      large ? "fullscreen" : "standard",
      Math.max(...drift).toFixed(3),
      "px",
    );
  }
  // A separate start button must not reclaim space when the round begins.
  for (const [w, h] of [
    [390, 844],
    [845, 765],
  ]) {
    await scene(w, h, true);
    await page
      .getByRole("button", { name: "한 명씩 자리 선택", exact: true })
      .tap();
    const box = await field.boundingBox();
    const points = [0.25, 0.75].map((u) => ({
      x: Math.round(box.x + box.width * u),
      y: Math.round(box.y + box.height * u),
    }));
    for (const point of points) await page.touchscreen.tap(point.x, point.y);
    await measure(box, points);
    await page.locator(".chase-start").tap();
    assert.equal(await page.locator(".chase-panel").getAttribute("data-phase"), "hunting");
    await measure(box, points);
    console.log("seat selection stable", w, h);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

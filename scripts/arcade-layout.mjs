// Node 24 + Chrome + Playwright. Run against a local production server first.
// node scripts/arcade-layout.mjs [port|live] [fullscreen|normal] [id,id,...]
// The simultaneous touch game has its own four-pointer test in finger-layout.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { games } from "../components/arcade/catalog.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const [target, mode, subset] = process.argv.slice(2);
const base = target === "live" ? "https://mwohaji.kr" : "http://127.0.0.1:" + (Number(target) || 3000);
const full = mode !== "normal";
const ids = subset?.split(",") ?? Object.keys(games).filter((id) => id !== "finger");
const sizes = [[345, 812], [360, 800], [390, 844], [430, 932], [765, 845], [844, 390], [845, 765]];
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failures = [];
try {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, deviceScaleFactor: 1.5 });
  page.setDefaultTimeout(20000);
  await page.route("**/*", r => r.request().url().startsWith(base + "/") ? r.continue() : r.abort());
  page.on("pageerror", e => failures.push(e.message));
  const board = page.locator(".arena");
  const at = name => page.locator('.arena[data-phase="' + name + '"]').waitFor();
  const measure = () => board.evaluate(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return {
      phase: el.dataset.phase, rect: [x, y, width, height],
      offset: scrollY, outerWidth: innerWidth, outerHeight: innerHeight,
      expanded: !!el.closest(".expanded"),
    };
  });
  const resize = async ([width, height]) => {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height], { timeout: 5000 });
  };
  // Compare document coordinates across rotations and viewport coordinates within
  // a turn. A deliberate scroll between scenarios must not hide a mid-turn jump.
  const inspect = async () => {
    const result = [];
    for (const size of sizes) {
      await resize(size);
      const box = await measure();
      assert.equal(box.expanded, full);
      const [x, y, w, h] = box.rect;
      assert(x >= 0 && w > 150 && h >= 175 && x + w <= size[0] + 1, JSON.stringify(box));
      if (full) assert(y >= 0 && y + h <= size[1] + 1, JSON.stringify(box));
      result.push([x, y + box.offset, w, h]);
    }
    return result;
  };
  for (const id of ids) {
    try {
      assert(Object.hasOwn(games, id) && id !== "finger");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(base + "/game/" + id, { waitUntil: "domcontentloaded" });
      await page.locator("canvas[data-drawn]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      if (full) {
        await page.locator(".expand-btn").tap();
        await page.locator(".expanded").waitFor();
      }
      const setup = await inspect();
      if (!full) await resize([390,844]);
      const begin = page.locator(".setup-panel .primary");
      await begin.scrollIntoViewIfNeeded();
      const initial = await measure();
      const phases = new Set();
      let worst = 0;
      const compare = (before, after, phase) => {
        phases.add(phase);
        const drift = Math.max(...before.map((v, i) => Math.abs(v - after[i])));
        worst = Math.max(worst, drift);
        assert(drift < 0.5, JSON.stringify({ id, before, after, phase, drift }));
      };
      const check = async () => {
        const next = await measure();
        compare(initial.rect, next.rect, next.phase);
      };
      await begin.tap();
      await page.locator(".arena:not(.preview)").waitFor();
      await check();
      if ((await measure()).phase === "ready") {
        await page.getByRole("button", { name: "1번 시작", exact: true }).tap();
        const firstPhase = (await measure()).phase;
        assert(["play", "show", "wait", "permission", "calibrate"].includes(firstPhase), id + " " + firstPhase);
        if (firstPhase === "permission") await page.locator(".arena:not([data-phase=permission])").waitFor();
        await check();
      }
      if (id === "tap") {
        const [x, y, w, h] = initial.rect;
        await page.touchscreen.tap(Math.round(x + w * 0.87), Math.round(y + h * 0.9));
        await page.locator(".arena strong").filter({hasText: "1회"}).waitFor({timeout: 2800});
        if (full) {
          await page.waitForTimeout(90);
          // Check the area previously covered by the handoff.
          await page.touchscreen.tap(726, 655);
          await page.locator(".arena strong").filter({hasText: "2회"}).waitFor({timeout: 2800});
        }
        await check();
      }
      if (["russian", "bridge", "memory"].includes(id)) {
        await at("play");
        await check();
      }
      const play = await inspect();
      for (let i = 0; i < sizes.length; i++) compare(setup[i], play[i], sizes[i].join("x"));
      if (id === "roulette") {
        const first = await measure();
        await page.locator(".play-panel .primary").tap();
        await at("play");
        assert.equal(await page.locator(".turn-start").count(), 0);
        assert.match(await page.locator(".play-panel .next-player").innerText(), /탈출/);
        assert.equal((await measure()).phase, "play");
        compare(first.rect, (await measure()).rect, "resumed");
      }
      console.log(id, mode, [...phases].filter(x => !x.includes("x")).join("/"), sizes.length, "sizes", worst.toFixed(3), "px");
    } catch (e) {
      failures.push(id + " " + e.message.slice(0, 240));
      console.log(failures.at(-1));
    } finally {
      if (await page.locator(".expanded .expand-btn").count()) await page.locator(".expand-btn").tap();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

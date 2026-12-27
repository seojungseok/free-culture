// node scripts/board-browser.mjs [port|live] [--quick]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { boards, games } from "../components/arcade/catalog.ts";
const { chromium } = createRequire(import.meta.url)("playwright");
const [target, quick] = process.argv.slice(2);
const base =
  target === "live"
    ? "https://mwohaji.kr"
    : "http://127.0.0.1:" + Number(target || 3000);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const out = ".cache/board-qa/";
mkdirSync(out, { recursive: true });
const issues = [];
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 800 },
    reducedMotion: quick ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(7500);
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400 && /\/arcade\/|\/_next\/static\//.test(r.url()))
      issues.push(r.url().slice(-70));
  });
  const el = (q) => p.locator(q);
  const tap = async (q) => el(q).first().tap();
  const phase = () => el(".arena").getAttribute("data-phase");
  const snap = async (name) =>
    p.screenshot({ path: out + "club-" + name + ".png" });
  await p.goto(base + "/game", { waitUntil: "domcontentloaded" });
  await el(".club a").first().waitFor();
  assert.equal(await el(".shelf a,.club a").count(), Object.keys(games).length);
  await p.getByRole("button", { name: "보드게임", exact: true }).tap();
  await el(".shelf a").first().waitFor({ state: "detached" });
  await el(".club").scrollIntoViewIfNeeded();
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll(".club img")).every(
      (i) => i.naturalWidth,
    ),
  );
  await snap("hall");
  for (const id of boards) {
    await p.goto(base + "/game/" + id, { waitUntil: "domcontentloaded" });
    await el("canvas[data-drawn]").waitFor();
    await tap(".expand-btn");
    await el(".people select").selectOption("3");
    await el(".task select").selectOption("4");
    await tap(".setup-panel .primary");
    assert.equal(await el(".tile,.game-table,.deck").count(), 0);
    for (let t = 0; t < 12; t++) {
      if (t === 3) {
        await p.reload({ waitUntil: "domcontentloaded" });
        await tap(".resume-match");
        await tap(".expand-btn");
      }
      if (!t) {
        assert.equal(await el(".turn-start").textContent(), "1번 시작");
        await tap(".turn-start");
      }
      const turn = async () =>
        Number(await el(".arena").getAttribute("data-turn"));
      assert.equal(await turn(), t);
      assert.equal(await el(".turn-start").count(), 0);
      assert.equal(
        (await el(".whose-turn").innerText()).trim(),
        (t % 3) + 1 + "번 차례",
      );
      assert.equal(await phase(), "play");
      if (!t) {
        await p.waitForTimeout(420);
        await snap(id);
        await p.setViewportSize({ width: 765, height: 845 });
        await snap(id + "-wide");
        await p.setViewportSize({ width: 360, height: 800 });
      }
      if (id === "bloom") {
        for (
          let j = 0;
          j < 2 && (await phase()) === "play" && (await turn()) === t;
          j++
        )
          await tap(".rail");
      } else if (id === "orbit") {
        await el(".ice-space svg").tap({ position: { x: 128 + t * 5, y: 88 } });
        await tap(".fire");
        await p.waitForSelector(
          '.arena[data-turn="' + (t + 1) + '"],.arena[data-phase="done"]',
        );
      } else if (id === "orchard") {
        await el(".fruit")
          .nth(t % 4)
          .tap();
        await tap(".basket");
        if (t % 3 !== 2) {
          assert.equal(
            await el(".fruit[aria-pressed=true],.secret").count(),
            0,
          );
          assert.equal(await el(".crew-list em").count(), t < 2 ? 0 : 3);
        } else assert.equal(await el(".crew-list em").count(), 3);
      } else if (id === "relic") {
        await tap(".fork-0");
        if (t < 3) await tap(".lock-box");
        await tap(".fork-1");
        if ((await phase()) === "play" && (await turn()) === t)
          await tap(".return-shaft");
      } else {
        if (t % 3 === 0) await tap(".rudder button");
        for (
          let j = 0;
          j < 2 && (await phase()) === "play" && (await turn()) === t;
          j++
        )
          await tap(".turn-wheel:enabled");
      }
      assert.equal(await phase(), t === 11 ? "done" : "play", id + " #" + t);
      if (t === 2) await snap(id + "-round");
    }
    await snap(id + "-end");
    assert.match(await el(".board-end").innerText(), /우승[\s\S]*미션 담당/);
    await tap(".crew .primary");
    assert.equal(await phase(), "ready");
    await tap(".crew .sub");
    await tap(".restart-check button");
    assert.equal(await phase(), "setup");
    await tap(".expand-btn");
    console.log(id, "3 seats x 4 rounds / resume / restart OK");
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}

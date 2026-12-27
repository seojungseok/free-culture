// node scripts/turn-start.mjs [port|live] — click to first committed game phase, not device FPS.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] === "live" ? "https://mwohaji.kr" : "http://127.0.0.1:" + Number(process.argv[2] || 3000);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await browser.newPage({ viewport: { width: 345, height: 812 }, hasTouch: true, isMobile: true });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await p.route("**/*", (r) => r.request().url().startsWith(base + "/") ? r.continue() : r.abort());
  const board = p.locator(".arena");
  const button = (name) => p.getByRole("button", {name, exact:true});
  const phase = () => board.getAttribute("data-phase");
  for (const id of ["number", "timer", "bloom", "reaction", "catch"]) {
    await p.goto(base + "/game/" + id, { waitUntil:"domcontentloaded" });
    await p.locator("canvas[data-drawn]").waitFor();
    await p.locator(".expand-btn").tap();
    await p.locator(".people select").selectOption("2");
    await p.locator(".setup-panel .primary").tap();
    await board.evaluate(el => {
      window.starts = [];
      let waiting = null;
      document.addEventListener("click", e => {
        if (e.target.closest(".turn-start")) waiting = performance.now();
      }, true);
      new MutationObserver(() => {
        if (waiting === null) return;
        window.starts.push({ms: Math.round(performance.now() - waiting), phase: el.dataset.phase});
        waiting = null;
      }).observe(el, {attributes:true,attributeFilter:["data-phase"]});
    });
    for (let i = 1; i <= 2; i++) {
      const begin = button(i + "번 시작");
      const automatic = i === 2 && (id === "number" || id === "bloom");
      if (automatic) {
        assert.equal(await board.getAttribute("data-turn"), "1");
        assert.equal(await p.locator(".turn-start").count(),0);
      } else await begin.waitFor({timeout:14000});
      if (i === 2 && id === "timer") {
        await p.waitForTimeout(3200);
        assert.equal(await phase(), "between");
        await p.setViewportSize({width:765, height:845});
      }
      if(!automatic) await begin.tap();
      const expected = id === "reaction" ? "wait" : "play";
      assert.equal(await phase(), expected);
      const starts = await p.evaluate(() => window.starts);
      assert.equal(starts.length, automatic ? 1 : i);
      assert.equal(starts.at(-1).phase, expected);
      assert(starts.at(-1).ms < 1000, JSON.stringify(starts));
      if (id === "timer" || id === "reaction") {
        if (id === "timer" && i === 1) {
          await p.waitForTimeout(1700);
          assert.match(await board.innerText(), /\?\.\?\?/);
        }
        await p.locator(".play-panel .primary").tap();
      } else if (id === "bloom") {
        for(let k=0;k<2;k++) await p.locator(".rail:enabled").first().tap();
      } else if (id === "number") {
        await p.locator(".keypad button").nth(i).tap();
        await button("결정").tap();
      } else if (i === 2) {
        await button("처음으로").tap();
        assert.equal(await phase(), "setup");
      }
    }
    console.log(id, await p.evaluate(() => window.starts));
    if (id !== "bloom" && id !== "catch") assert.equal(await phase(), "done");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

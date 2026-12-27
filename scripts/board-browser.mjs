// node scripts/board-browser.mjs [local port | live] [--quick]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { boards, games } from "../components/arcade/catalog.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const [target, quick] = process.argv.slice(2);
const base =
  target === "live"
    ? "https://mwohaji.kr"
    : "http://127.0.0.1:" + (Number(target) || 3000);
const out = ".cache/board-qa/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const issues = [];
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1.25,
    viewport: { width: 360, height: 800 },
  });
  p.setDefaultTimeout(10000);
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
  const l = (s) => p.locator(s),
    phase = (s) => l('.arena[data-phase="' + s + '"]').waitFor();
  const button = (name) => p.getByRole("button", { name, exact: true });
  const go = (id) =>
    p.goto(base + "/game/" + id, { waitUntil: "domcontentloaded" });
  const shot = (key) => p.screenshot({ path: out + key + ".png" });
  await go("balloon");
  assert.equal(new URL(p.url()).pathname, "/game");
  await l(".shelf a").first().waitFor();
  assert.equal(await l(".shelf a").count(), Object.keys(games).length);
  await button("보드게임").tap();
  await p.waitForFunction(
    () => document.querySelectorAll(".shelf a").length === 6,
  );
  await p.waitForFunction(() =>
    [...document.querySelectorAll(".shelf img")].every(
      (i) => i.naturalWidth > 0,
    ),
  );
  await shot("lobby");
  for (const [idx, id] of boards.entries()) {
    try {
      await p.setViewportSize(
        [
          { width: 345, height: 812 },
          { width: 765, height: 845 },
          { width: 390, height: 844 },
          { width: 844, height: 390 },
          { width: 360, height: 800 },
        ][idx],
      );
      await go(id);
      await l("canvas[data-drawn]").waitFor();
      await l(".expand-btn").tap();
      await l(".party.expanded").waitFor();
      const count = p.getByLabel("참가 인원", { exact: true });
      await count.selectOption("4");
      await button("참가 인원 늘리기").tap();
      assert.equal(await count.inputValue(), "5");
      await count.selectOption("10");
      await button("이름 변경").tap();
      await l("dialog[open] input")
        .last()
        .fill(await l("dialog[open] input").first().inputValue());
      await button("저장").tap();
      await l("dialog [role=alert]").waitFor();
      await button("취소").tap();
      await count.selectOption("2");
      await button("이름 변경").tap();
      await l("dialog[open] input").first().fill("가족A");
      await button("저장").tap();
      await shot(id + "-setup");
      await l(".setup-panel .primary").tap();
      await phase("ready");
      assert.match(await l(".relay b").innerText(), /가족A/);
      for (let k = 0; k < 8; k++) {
        const start = l(".turn-start");
        if (k < 6)
          assert.equal(await start.innerText(), (k % 2 ? "2번" : "가족A") + " 시작");
        await start.tap();
        assert.equal(await l(".arena").getAttribute("data-phase"), "play");
        if (k === 0) {
          await p.waitForTimeout(350);
          await shot(id);
          const cells = await l(".tile:enabled").evaluateAll((els) =>
            els.map((el) => {
              const { x, y, width: w, height: h } = el.getBoundingClientRect();
              return [
                x,
                y,
                w,
                h,
                document
                  .elementFromPoint(x + w / 2, y + h / 2)
                  ?.closest("button") === el,
                x + w <= innerWidth,
                y + h <= innerHeight,
              ];
            }),
          );
          assert(
            cells.length &&
              cells.every(
                ([x, y, w, h, hit, r, b]) =>
                  x >= 0 && y >= 0 && w >= 24 && h >= 24 && hit && r && b,
              ),
            JSON.stringify(cells.slice(0, 4)),
          );
        }
        if (k >= 6) {
          await p.waitForTimeout(k === 6 ? 500 : 1800);
          await button("멈추기").tap();
        } else {
          if (await button("도움 한 번").count()) {
            await button("도움 한 번").tap();
            await l(".tile.hint").waitFor();
          }
          for (
            let m = 0;
            m < (["orbit", "orchard"].includes(id) ? 3 : 1);
            m++
          ) {
            const tile = l(".tile:enabled").first();
            await tile.tap();
            await p.waitForTimeout(120);
            if (m === 0 && k === 0 && ["orbit", "orchard"].includes(id)) {
              await button("한 칸 취소").tap();
              await p.waitForTimeout(120);
              await tile.tap();
              await p.waitForTimeout(120);
            }
          }
        }
        if (k === 0) await shot(id + "-pass");
        if (quick) {
          await phase("pass");
          break;
        }
        if (await l(".outcome").count()) break;
        await phase("pass");
      }
      if (!quick) {
        await phase("done");
        assert.match(await l(".outcome h2").innerText(), /^(가족A|2번)$/);
        assert.equal(await l(".outcome h2").count(), 1);
        await p.waitForTimeout(400);
        await shot(id + "-done");
        await l(".outcome .primary").tap();
        await phase("ready");
        await button("처음으로").tap();
        await phase("setup");
      }
      assert.equal(await l(".party.expanded").count(), 1);
      console.log(id, quick ? "move" : "end + rematch", "ok");
    } catch (e) {
      issues.push(id + " " + e.message.slice(0, 230));
      console.log(issues.at(-1));
      await shot(id + "-error");
    } finally {
      if (await l(".expanded .expand-btn").count())
        await l(".expand-btn").tap();
    }
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}

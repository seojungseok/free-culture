// node scripts/mind-browser.mjs [port|live]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import {
  suspects,
  trace,
  routes,
  actor,
  advanceMind,
} from "../components/arcade/mind.ts";
const { chromium } = createRequire(import.meta.url)("playwright");
const base =
  process.argv[2] === "live"
    ? "https://mwohaji.kr"
    : "http://127.0.0.1:" + Number(process.argv[2]);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const out = ".cache/board-qa/";
mkdirSync(out, { recursive: true });
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(10000);
  const issues = [];
  p.on("pageerror", (e) => issues.push(e.message));
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  const el = (q) => p.locator(q),
    tap = (q) => el(q).first().tap(),
    goto = (path) => p.goto(base + path, { waitUntil: "domcontentloaded" });
  const snap = (name) =>
    p.screenshot({
      path:
        out +
        (process.argv[2] === "live" ? "live-" : "") +
        "mind-" +
        name +
        ".png",
    });
  await goto("/game");
  await p.getByRole("button", { name: "두뇌게임", exact: true }).tap();
  await p.waitForFunction(
    () =>
      document.querySelectorAll(".club a").length === 6 &&
      Array.from(document.querySelectorAll(".club img")).every(
        (i) => i.naturalWidth,
      ),
  );
  await el(".club").scrollIntoViewIfNeeded();
  await snap("hub");
  assert.equal(await el(".shelf a").count(), 0);
  for (const id of ["spires", "sleuth", "floe"]) {
    const state = () =>
      p.evaluate((k) => JSON.parse(sessionStorage.getItem("mind-1-" + k)), id);
    const at = (i) => tap('.mind-cell[data-k="' + i + '"]');
    const stage = el(".arena");
    await goto("/game/" + id);
    await el("canvas[data-drawn]").waitFor();
    await tap(".expand-btn");
    await el(".people select").selectOption("4");
    const rounds = id === "spires" ? 8 : 2,
      turns = rounds * (id === "spires" ? 2 : 4);
    await el(".task select").selectOption(String(rounds));
    await tap(".setup-panel .primary");
    await tap(".turn-start");
    await el("canvas.mind-canvas[data-drawn]").waitFor();
    for (let i = 0; i < turns; i++) {
      assert.equal(await stage.getAttribute("data-turn"), String(i));
      const s = await state(),
        b = s.pos;
      assert.equal(await el(".turn-start").count(), 0);
      assert(
        (await el(".mind-status").innerText()).includes(actor(s) + " 차례"),
      );
      if (!i) {
        for (const [width, height] of [
          [345, 812],
          [765, 845],
          [845, 765],
          [844, 390],
          [320, 680],
          [390, 844],
          [360, 800],
        ]) {
          await p.setViewportSize({ width, height });
          await p.waitForTimeout(170);
          const visible = await el(
            ".mind-cell:enabled,.mind-act button",
          ).evaluateAll((items) =>
            items.every((e) => {
              const r = e.getBoundingClientRect();
              return (
                e.contains(
                  document.elementFromPoint(
                    r.x + r.width / 2,
                    r.y + r.height / 2,
                  ),
                ) &&
                r.bottom <= innerHeight + 1 &&
                r.left >= 0 &&
                r.right <= innerWidth + 1
              );
            }),
          );
          if (!visible) issues.push(id + " controls " + width);
          if ([360, 765, 844].includes(width)) await snap(id + "-" + width);
        }
      }
      if (i === 1) {
        await snap(id + "-auto");
        await p.reload({ waitUntil: "domcontentloaded" });
        await tap(".mind-resume");
        await tap(".expand-btn");
        await el("canvas.mind-canvas[data-drawn]").waitFor();
        assert.deepEqual(await state(), s);
      }
      const rect = await stage.boundingBox();
      let action;
      if (id === "spires") {
        const k = [12, 12, 12, 2, 16, 16, 16, 6, 10, 10, 10, 0, 22, 22, 22, 4][
          i
        ];
        if (i === 3) assert(await el('.mind-cell[data-k="12"]').isDisabled());
        await at(k);
        assert((await el(".nearby").count()) >= 2);
        action = { id, at: k };
        if (i === 9) await snap("towers");
      } else if (id === "sleuth") {
        if (!i) await tap(".mind-act button:first-child");
        const ans = suspects(b)[0];
        const k = i === 2 ? suspects(b, []).find((x) => x !== ans) : ans;
        await at(k);
        action = { id, at: k, hint: !i };
        if (!i) await snap("clues");
      } else {
        const ends = routes(b).find((p) => trace(b, p).score === 10);
        if (!i) {
          await at(ends[0]);
          await tap(".mind-act button:first-child");
        }
        await at(ends[0]);
        if (!i) {
          assert.equal(
            await el(".mind-act button:first-child").isDisabled(),
            true,
          );
          const current = await state();
          assert(current.undone);
          assert.deepEqual(current.draft, [ends[0]]);
          await p.reload({ waitUntil: "domcontentloaded" });
          await tap(".mind-resume");
          await tap(".expand-btn");
          await el("canvas.mind-canvas[data-drawn]").waitFor();
          assert.deepEqual(await state(), current);
          assert.equal(
            await el(".mind-act button:first-child").isDisabled(),
            true,
          );
        }
        for (const k of ends.slice(1)) await at(k);
        action = { id, ends };
        if (!i) {
          await p.waitForTimeout(300);
          await snap("route");
        }
      }
      const prediction = advanceMind(s, action).scores;
      await tap(".mind-act .primary");
      assert.deepEqual(await stage.boundingBox(), rect);
      if (i + 1 < turns) assert.deepEqual((await state()).scores, prediction);
    }
    assert.equal(await stage.getAttribute("data-phase"), "done");
    assert.equal(await state(), null);
    assert.equal(await el(".lane,.turn-start").count(), 0);
    await snap(id + "-end");
    await tap(".mind-footer button");
    await tap(".mind-log .primary");
    await tap(".mind-panel > .primary");
    assert.equal(await el(".turn-start").innerText(), "2번 시작");
    console.log(id, turns, "moves, 7 sizes, restore, score & rematch OK");
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}

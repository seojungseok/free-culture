// Run against a production build on localhost with Playwright on NODE_PATH.
// node scripts/party-browser.mjs [port|live] [--edges]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] === "live" ? "https://mwohaji.kr" : "http://127.0.0.1:" + (Number(process.argv[2]) || 3000);
const out = ".cache/party-browser/";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const p = await b.newPage({ hasTouch: true });
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  p.on("pageerror", (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
  const go = (id) =>
    p.goto(base + "/game/" + id, { waitUntil: "domcontentloaded" });
  if (process.argv.includes("--edges")) {
    p.setDefaultTimeout(18000);
    await p.setViewportSize({ width: 360, height: 740 });
    const start = () => p.locator(".primary").tap();
    const ready = async (id) => {
      await go(id);
      await p.locator("canvas[data-drawn]").waitFor();
    };
    await ready("number");
    await p.getByRole("button", { name: "이름 변경", exact: true }).tap();
    await p.locator(".name-fields input").nth(1).fill("1번");
    await p.getByText("저장", { exact: true }).tap();
    await p.locator(".cabinet [role=alert]").waitFor();
    await p.locator(".name-fields input").nth(1).fill("2번");
    await p.getByText("저장", { exact: true }).tap();
    await start();
    await start();
    await p.locator(".keypad button").nth(0).tap();
    await p.locator(".keypad button").nth(9).tap();
    assert.equal(await p.locator("form input").inputValue(), "");
    for (const i of [0, 10, 10]) await p.locator(".keypad button").nth(i).tap();
    assert.equal(await p.locator("form input").inputValue(), "100");
    await p.screenshot({ path: out + "keypad.png" });
    await p.locator("form button").tap();
    await p.locator('[data-phase=play][data-turn="1"]').waitFor();
    assert.equal(await p.locator(".turn-start").count(),0);
    console.log("duplicate, keypad, handoff ok");
    for (const id of ["memory", "bridge"]) {
      await ready(id);
      await start();
      await p.evaluate(() => {
        window.sequence = [];
        const observer = new MutationObserver(() => {
          let lit = document.querySelector(".choices button.lit");
          if (!lit) {
            window.prev = null;
            return;
          }
          if (lit !== window.prev)
            window.sequence.push(
              [...document.querySelectorAll(".choices button")].indexOf(lit),
            );
          window.prev = lit;
        });
        observer.observe(document.querySelector(".cabinet"), {
          childList: true,
          attributes: true,
          subtree: true,
        });
      });
      await start();
      await p.locator("[data-phase=play]").waitFor();
      const order = await p.evaluate(() => window.sequence);
      assert.equal(order.length, id === "bridge" ? 6 : 8);
      for (const i of order) await p.locator(".choices button").nth(i).tap();
      await p.locator("[data-phase=between]").waitFor();
      const score = await p.locator(".relay .last-turn").innerText();
      assert(score.includes(id === "bridge" ? "6칸" : "8개"));
      console.log(id, order.join(""), score);
    }
    await ready("roulette");
    await p.getByLabel("참가 인원", { exact: true }).selectOption("10");
    await start();
    const names = new Set();
    for (let r = 10; r > 1; r--) {
      assert.equal(await p.locator(".turn-start").count(),0);
      await start();
      await p
        .locator(r === 2 ? "[data-phase=done]" : "[data-phase=play]")
        .waitFor();
      const top = await p
        .locator(".spoke b")
        .evaluateAll(
          (es) =>
            es
              .map((e) => [e.innerText, e.getBoundingClientRect().y])
              .sort((a, b) => a[1] - b[1])[0][0],
        );
      assert.equal(await p.locator(".spoke").count(), r);
      assert(
        (await p.locator(r === 2 ? ".outcome" : ".play-panel").innerText()).includes(
          top + " 탈출",
        ),
      );
      assert(!names.has(top));
      names.add(top);
      if (r === 10) await p.screenshot({ path: out + "wheel10.png" });
    }
    assert(!names.has(await p.locator(".outcome h2").innerText()));
    console.log("10-player consecutive wheel 9 distinct escapes verified");
    await ready("finger");
    await p.getByText("동시에 터치", { exact: true }).tap();
    const client = await p.context().newCDPSession(p);
    const r = await p.locator(".chase-field").boundingBox();
    const touches = [
      { x: r.x + 52, y: r.y + 90, id: 7 },
      { x: r.x + 233, y: r.y + 190, id: 13 },
    ];
    const send = (type, touchPoints = []) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", touches);
    await p.waitForTimeout(380);
    await send("touchCancel");
    await p.waitForTimeout(250);
    assert.equal(await p.locator(".chase-field circle").count(), 0);
    await send("touchStart", touches);
    await p.waitForTimeout(3400);
    await send("touchEnd");
    await p
      .locator(".chase-panel [role=status]")
      .waitFor({ state: "attached" });
    assert.equal(await p.locator(".chase-field circle").count(), 2);
    console.log(
      "multitouch cancel then result",
      await p.locator(".chase-panel [role=status]").textContent(),
    );
  } else {
    p.setDefaultTimeout(10000);
    const primary = () => p.locator(".primary").tap();
    const phase = (state) =>
      p.locator('[data-phase="' + state + '"]').waitFor();
    const wait = (ms) => p.waitForTimeout(ms);
    const turn = async () => {
      await p.locator("[data-phase=between]").waitFor({ timeout: 16000 });
    };
    const finish = async (id) => {
      await p.locator("[data-phase=done]").waitFor({ timeout: 16000 });
      const name = await p.locator(".outcome h2").innerText();
      assert.match(name, /^[12]번$/);
      assert.equal(await p.locator(".outcome h2").count(), 1);
      const msg = await p.locator(".outcome").innerText();
      assert(!/undefined|NaN/.test(msg));
      console.log(id, name, msg.split("\n").slice(3, 6).join(" "));
      await primary();
      await p.locator(".round-controls > .sub").click();
      await phase("setup");
    };
    await p.setViewportSize({ width: 360, height: 740 });
    await p.addInitScript(() =>
      sessionStorage.setItem("party-players", JSON.stringify(["1번", "2번"])),
    );
    for (const id of [
      "number",
      "mission",
      "roulette",
      "pick",
      "ladder",
      "vault",
      "reef",
      "bomb",
      "timer",
      "stop",
      "reaction",
      "tap",
      "dice",
      "catch",
      "voice",
      "memory",
      "russian",
      "bridge",
      "slot",
    ]) {
      if (process.argv[3] && !process.argv[3].split(",").includes(id)) continue;
      try {
        await go(id);
        await p.locator("canvas[data-drawn]").waitFor();
        await p.waitForFunction(() => document.querySelector(".people select")?.value === "2");
        if (id === "catch")
          await p.getByRole("button", { name: "돈벌레", exact: true }).click();
        await primary();
        if (id === "mission" || id === "roulette") {
          await primary();
          await phase("done");
          await p.screenshot({ path: out + "end-" + id + ".png" });
          const top = await p
            .locator(".spoke b")
            .evaluateAll(
              (es) =>
                es
                  .map((e) => [e.innerText, e.getBoundingClientRect().y])
                  .sort((a, b) => a[1] - b[1])[0][0],
            );
          const loser = await p.locator(".outcome h2").innerText();
          assert.equal(top === loser, id === "mission");
        } else if (id === "reef" || id === "ladder" || id === "pick") {
          for (let i = 0; i < 11; i++) {
            if (await p.locator(".outcome").count()) break;
            assert.equal(await p.locator(".turn-start").count(), 0);
            assert.equal(await p.locator(".arena").getAttribute("data-turn"),String(i%2));
            if (id === "reef" && i === 0) {
              const r = await p
                .locator(".tooth-guide span")
                .first()
                .boundingBox();
              await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
            } else await p.locator(".choices button:enabled").first().tap();
            await wait(id === "ladder" ? 2280 : id === "pick" ? 730 : 420);
          }
        } else if (id === "vault") {
          for (
            let k = 0;
            k < 8 && !(await p.locator(".outcome").count());
            k++
          ) {
            assert.equal(await p.locator(".turn-start").count(), 0);
            assert.equal(await p.locator(".arena").getAttribute("data-turn"),String(k%2));
            const [lo, hi] = (await p.locator("form label").innerText())
              .split("~")
              .map(Number);
            await p
              .locator("form input")
              .fill(String(Math.floor((lo + hi) / 2)));
            await p.locator("form button").click();
          }
        } else if (id === "bomb") {
          await primary();
          await phase("play");
          await primary();
          await p.locator(".outcome").waitFor({ timeout: 14500 });
        } else {
          for (let j = 0; j < 2; j++) {
            if (j && ["number", "dice", "slot"].includes(id)) {
              await p.locator('[data-phase=play][data-turn="1"]').waitFor();
              assert.equal(await p.locator(".turn-start").count(), 0);
            } else {
              if (j) await turn();
              await p.getByRole("button", { name: (j + 1) + "번 시작", exact: true }).tap();
            }
            const now = await p.locator(".arena").getAttribute("data-phase");
            assert(["wait", "show", "play", "permission", "calibrate"].includes(now), id + " " + now);
            await p
              .locator(
                id === "reaction" ? "[data-phase=wait]" : "[data-phase=play]",
              )
              .waitFor({ timeout: 15000 });
            if (id === "number") {
              await p.locator("form input").fill(j ? "96" : "15");
              await p.locator("form button").tap();
              if (!j)
                assert(
                  !(await p.locator(".play-panel .next-player").innerText()).includes(
                    "15",
                  ),
                );
            }
            if (id === "timer" || id === "stop") {
              await wait(j ? 720 : 200);
              await primary();
            }
            if (id === "reaction") {
              if (j) await phase("play");
              await primary();
            }
            if (id === "dice") {
              await primary();
              await wait(1870);
            }
            if (id === "tap") {
              for (let i = 0; i < j + 3; i++) {
                await primary();
                await wait(100);
              }
            }
            if (id === "catch") {
              await wait(550);
              const r = await p.locator(".aim").boundingBox();
              await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
            }
            if (id === "voice") await phase("play");
            if (id === "russian") {
              for (let k = 0; k < 6; k++)
                await p.locator(".pack-grid button").nth(k).tap();
              await primary();
            }
            if (["memory", "bridge"].includes(id)) {
              await phase("play");
              for (
                let i = 0;
                i < 8 && (await p.locator(".choices button:enabled").count());
                i++
              ) {
                await p.locator(".choices button").first().tap();
                await wait(80);
              }
            }
            if (id === "slot") {
              const cards = p.locator(".photos button"),
                seen = {};
              for (let k = 0; k < 8; k++) {
                await cards.nth(k).tap();
                const v = (await cards.nth(k).getAttribute("aria-label")).split(
                  " · ",
                )[1];
                (seen[v] ??= []).push(k);
                if (k % 2) await wait(820);
              }
              for (const [x, y] of Object.values(seen)) {
                if (!(await p.locator('[data-phase=play][data-turn="' + j + '"]').count())) break;
                if (await cards.nth(x).isEnabled()) {
                  await cards.nth(x).tap();
                  await cards.nth(y).tap();
                  await wait(820);
                }
              }
            }
          }
        }
        if (id === "number") {
          await p.locator(".score-list summary").tap();
          assert((await p.locator(".outcome").innerText()).includes("15 선택"));
        }
        await finish(id);
      } catch (e) {
        console.log(
          "FAIL",
          id,
          e.message.slice(0, 170),
          (
            await p
              .locator(".cabinet")
              .innerText()
              .catch(() => "")
          ).slice(-160),
        );
        await p.screenshot({ path: out + "fail-" + id + ".png" });
        process.exitCode = 1;
      }
    }
  }
} finally {
  await b.close();
}

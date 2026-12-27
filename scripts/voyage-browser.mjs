// node scripts/voyage-browser.mjs [port|live] [players] [rounds]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const base =
  process.argv[2] === "live"
    ? "https://mwohaji.kr"
    : "http://127.0.0.1:" + process.argv[2];
const n = Number(process.argv[3] || 2),
  rounds = Number(process.argv[4] || 6);
const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch({
  headless: true,
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 360, height: 800 },
  isMobile: true,
  hasTouch: true,
});
const out = ".cache/board-qa/";
mkdirSync(out, { recursive: true });
const shot = (key) => p.screenshot({ path: out + "sea-" + key + ".png" });
const issues = [];
p.on("pageerror", (e) => issues.push(e.message));
p.on("response", (r) => {
  if (r.status() >= 400 && r.url().includes("/arcade/")) issues.push(r.url());
});
const l = (sel) => p.locator(sel),
  phase = () => l(".arena").getAttribute("data-phase");
const click = (name) => p.getByRole("button", { name, exact: true }).tap();
p.setDefaultTimeout(11000);
try {
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  await p.goto(base + "/game/voyage", {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  await l("canvas[data-drawn]").waitFor({ timeout: 45000 });
  await l(".expand-btn").tap();
  await l(".people select").selectOption(String(n));
  await l(".task select").selectOption(String(rounds));
  await shot("setup");
  await l(".setup-panel .primary").tap();
  let votes = 0,
    offers = 0;
  for (let k = 0; k < n * rounds; k++) {
    if ((await phase()) === "vote") {
      if (!votes) await shot("vote");
      for (let v = 0; v < n; v++)
        await l(".sea-vote")
          .nth(v % 2)
          .tap();
      votes++;
    }
    const rect = await l(".arena").boundingBox();
    if (k === 0) {
      assert.equal(await phase(), "ready");
      await shot("ready0");
      await click("1번 시작");
    } else {
      assert.equal(await l(".turn-start").count(), 0);
      if (k === 1) await shot("auto1");
    }
    assert.equal(Number(await l(".arena").getAttribute("data-turn")), k);
    assert.equal(await phase(), "play");
    assert.deepEqual(await l(".arena").boundingBox(), rect);
    if (k === 0) {
      await p.waitForTimeout(720);
      await shot("play");
      const old = await l(".sea-way b").allInnerTexts();
      await l(".sea-boost").tap();
      assert.notDeepEqual(await l(".sea-way b").allInnerTexts(), old);
      await l(".sea-boost").tap();
      assert.deepEqual(await l(".sea-way b").allInnerTexts(), old);
      for (const [width, height] of [
        [320, 680],
        [765, 845],
        [845, 765],
        [844, 390],
        [640, 320],
        [360, 800],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(140);
        await shot("s" + width);
        const hits = await l(".sea-way,.pickable,.sea-boost").evaluateAll(
          (els) =>
            els.map((el) => {
              const r = el.getBoundingClientRect();
              return (
                el.contains(
                  document.elementFromPoint(
                    r.x + r.width / 2,
                    r.y + r.height / 2,
                  ),
                ) &&
                r.x >= 0 &&
                r.y >= 0 &&
                r.bottom <= innerHeight + 1
              );
            }),
        );
        if (!hits.every(Boolean)) issues.push([width, hits]);
      }
    }
    if (k === 1) {
      const way = await l(".sea-way").allInnerTexts();
      await p.reload({ waitUntil: "domcontentloaded" });
      await click("이어서 항해하기");
      assert.deepEqual(await l(".sea-way").allInnerTexts(), way);
      await l(".expand-btn").tap();
    }
    assert.equal(await l(".pickable").count(), 2);
    if (k % 3 === 0) await l(".pickable").first().tap();
    else
      await l(".sea-way")
        .nth(k % 2)
        .tap();
    await l(".sea-act:enabled").first().waitFor();
    if (k === 0) await shot("land");
    if (k === n * 3) {
      await click("순위·기록");
      await shot("log");
      await click("게임으로 돌아가기");
    }
    if ((await l(".sea-act").count()) === 3) {
      await l(".sea-act").nth(2).tap();
      assert.equal(await phase(), "offer");
      if (!offers) await shot("offer");
      await l(".sea-answer")
        .nth(offers % 2)
        .tap();
      offers++;
    } else await l(".sea-act:enabled").first().tap();
    if (k === n * 3 + 1) await shot("later");
  }
  assert.equal(votes, Math.floor(rounds / 3));
  assert.equal(await phase(), "done");
  assert.equal(await l(".sea-panel .sea-ranking li").count(), n);
  await shot("done");
  await click("새 지도로 한 판 더");
  assert.equal(await phase(), "ready");
  await click("처음으로");
  await click("끝내고 처음으로");
  assert.equal(await phase(), "setup");
  assert.deepEqual(issues, []);
  console.log(
    "voyage",
    n,
    rounds,
    n * rounds,
    "turns",
    votes,
    "elections",
    offers,
    "offers, reload, rematch, controls ok",
  );
} catch (e) {
  console.log(
    await l(".cabinet")
      .innerText({ timeout: 800 })
      .catch(() => ""),
    issues,
  );
  await shot("error");
  throw e;
} finally {
  await b.close();
}

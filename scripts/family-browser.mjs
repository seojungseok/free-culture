import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const base =
  process.argv[2] === "live"
    ? "https://mwohaji.kr"
    : "http://127.0.0.1:" + Number(process.argv[2]);
const out = ".cache/board-qa/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  const el = (q) => p.locator(q);
  const tap = (q) => el(q).first().tap();
  const snap = (name) => p.screenshot({ path: out + "club-" + name + ".png" });
  const phase = () => el(".arena").getAttribute("data-phase");
  for (const id of ["yut", "gates"]) {
    await p.goto(base + "/game/" + id, { waitUntil: "domcontentloaded" });
    await el("canvas[data-drawn]").waitFor();
    await tap(".expand-btn");
    await el(".people select").selectOption("4");
    if (id === "yut") await el(".yut-options select").last().selectOption("2");
    await snap(id + "-intro");
    await tap(".setup-panel .primary");
    assert.equal(await phase(), "ready");
    assert.equal(await el(".turn-start").textContent(), "1번 시작");
    let n = 0,
      wall = 0,
      reloaded = false;
    while ((await phase()) !== "done" && n++ < 310) {
      const action = el(
        ".turn-start,.again,.horse-choices button,.runner:enabled,.skip,.yut-end,.gates-info h2",
      );
      await action.first().waitFor();
      if ((await phase()) === "done") break;

      const turn = Number(await el(".arena").getAttribute("data-turn"));
      if (turn === 1 && !reloaded) {
        assert.equal(await el(".turn-start").count(), 0);
        assert.equal(await phase(), "play");
        assert.match(await el(".round-controls").innerText(), /2번 차례/);
        await snap(id + "-auto");
        await p.reload({ waitUntil: "domcontentloaded" });
        await tap(id === "yut" ? ".load-yut" : ".gates-load");
        await tap(".expand-btn");
        reloaded = true;
        assert.equal(await phase(), "play");
        assert.equal(await el(".turn-start").count(), 0);
        assert.match(await el(".round-controls").innerText(), /2번 차례/);
      }
      if (await el(".turn-start").count()) {
        assert.equal(n, 1);
        await tap(".turn-start");
        assert.equal(await phase(), "play");
        if (id === "gates" && n === 1) await snap(id);
      } else if (id === "yut") {
        if (await el(".again").count()) await tap(".again");
        else {
          if (n <= 4) await snap(id);
          if (n === 11) await snap(id + "-later");
          await el(".horse-choices button").last().tap();
        }
      } else {
        if (await el(".skip").count()) {
          if (wall++ === 0) await snap(id + "-wall");
          await tap(wall === 2 ? ".skip" : ".runner.block");
          if ((await phase()) !== "done")
            assert.equal(
              Number(await el(".arena").getAttribute("data-turn")),
              turn + 1,
            );
        } else {
          const pawns = el(".runner:enabled");
          if (
            await pawns.first().evaluate((e) => e.classList.contains("piece-1"))
          )
            await pawns.last().tap();
          else await pawns.first().tap();
          if (n === 2) await snap(id + "-choice");
          await tap(".runner.goal");
          if ((await phase()) !== "done")
            assert.equal(
              Number(await el(".arena").getAttribute("data-turn")),
              turn + ((await el(".skip").count()) ? 0 : 1),
            );
        }
      }
    }
    assert(reloaded);
    assert.equal(await phase(), "done");
    assert.match(await el(".round-controls").innerText(), /미션 담당/);
    await snap(id + "-end");
    await tap(".round-controls .primary");
    assert.equal(await phase(), "ready");
    if (id === "gates")
      assert.equal(await el(".turn-start").textContent(), "2번 시작");
    await tap(".expand-btn");
    console.log(
      id,
      "finished",
      n,
      "interactions",
      wall,
      "barriers, restore + restart OK",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

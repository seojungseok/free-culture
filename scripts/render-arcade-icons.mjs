// NODE_PATH should include Playwright. Run from the project root with
// node scripts/render-arcade-icons.mjs [optional space-separated game IDs].
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import sharp from "sharp";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  // Serve just the game modules and Three.js in memory. No running site,
  // network fetch, user browser session, or per-card WebGL context needed.
  const origin = "http://localhost:4019";
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = url.pathname;
    if (file === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script>',
      });
    let body;
    if (file === "/studio")
      body = await readFile("scripts/arcade-studio.mjs", "utf8");
    else if (/^\/three\/[\w./-]+\.js$/.test(file))
      body = await readFile("node_modules" + file, "utf8");
    else if (/^\/[a-zA-Z]+$/.test(file)) {
      const source = await readFile("components/arcade" + file + ".ts", "utf8");
      body = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
      }).outputText;
    } else return route.abort();
    return route.fulfill({ body, contentType: "text/javascript" });
  });
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(origin);
  const games = await page.evaluate(async () => {
    const { studio } = await import("/studio");
    // Reproducible scales and skin texture, scoped to the offline render only.
    let seed = 12345;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    window.renderIcon = studio();
    return [...Object.keys((await import("/catalog")).games), ...(await import("/boardModel")).pieces.map(k=>"piece-"+k)];
  });
  const targets = process.argv.slice(2);
  for (const id of targets.length ? targets : games) {
    if (!games.includes(id)) throw Error("Unknown game " + id);
    const source = await page.evaluate((id) => window.renderIcon(id), id);
    const image = sharp(Buffer.from(source.split(",")[1], "base64"));
    const info = await (id.startsWith("piece-") ? image.resize(160,160) : image.resize(600, 400))
      .webp({ quality: 88, effort: 6 })
      .toFile("public/arcade/" + id + ".webp");
    console.log(id, info.size);
  }
} finally {
  await browser.close();
}

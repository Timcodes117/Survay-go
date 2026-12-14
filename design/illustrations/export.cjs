/**
 * Exports the hi-fi canvas illustrations in ./src to vector SVGs in
 * public/illustrations (one light and one "-dark" file each).
 *
 * Each source is an HTML fragment copied from the "Survay Go hi-fi screens"
 * Claude Design canvas, styled by ./base.css (the canvas's shared sheet).
 * Chromium prints it to PDF and poppler's pdftocairo turns that into SVG,
 * so text is outlined and the files need no web fonts.
 *
 * svgo then shrinks the cairo output.
 *
 * Needs: Playwright with Chromium, and pdftocairo (poppler-utils).
 * Run:   node design/illustrations/export.cjs [name ...]
 */
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const { optimize } = require("svgo");

const here = __dirname;
const outDir = path.join(here, "../../public/illustrations");
const css = fs.readFileSync(path.join(here, "base.css"), "utf8");
const fonts =
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Caveat:wght@500&display=swap";

function shrink(text) {
  try {
    return optimize(text, { multipass: true, floatPrecision: 1 }).data;
  } catch {
    // svgo's path merging trips on a few cairo paths; skip that one step.
    const preset = {
      name: "preset-default",
      params: {
        overrides: { convertPathData: { curveSmoothShorthands: false } },
      },
    };
    return optimize(text, {
      multipass: true,
      floatPrecision: 1,
      plugins: [preset],
    }).data;
  }
}

function page(fragment, theme, box) {
  const [w, h] = box.size;
  const [t, r, b, l] = box.pad;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${fonts}">
<style>${css}
html,body{margin:0;background:transparent}
@page{margin:0}
.frame{width:${w}px;height:${h}px;padding:${t}px ${r}px ${b}px ${l}px;box-sizing:content-box!important;background:transparent!important}
.frame>*{width:${w}px!important;height:${h}px!important;margin:0!important;transform-origin:center}
</style></head><body><div class="sg frame ${theme}">${fragment}</div></body></html>`;
}

(async () => {
  const only = process.argv.slice(2);
  const files = fs
    .readdirSync(path.join(here, "src"))
    .filter((f) => f.endsWith(".html"))
    .filter((f) => !only.length || only.includes(f.replace(/\.html$/, "")));
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sg-ill-"));
  const browser = await chromium.launch();
  for (const file of files) {
    const name = file.replace(/\.html$/, "");
    const src = fs.readFileSync(path.join(here, "src", file), "utf8");
    const m = src.match(
      /<!-- size (\d+)x(\d+) pad (\d+) (\d+) (\d+) (\d+) -->/,
    );
    if (!m) throw new Error(`${file}: missing size comment`);
    const box = { size: [+m[1], +m[2]], pad: [+m[3], +m[4], +m[5], +m[6]] };
    const fragment = src.slice(m[0].length);
    const W = box.size[0] + box.pad[1] + box.pad[3];
    const H = box.size[1] + box.pad[0] + box.pad[2];
    for (const theme of ["", "dark"]) {
      const tab = await browser.newPage({ viewport: { width: W, height: H } });
      await tab.setContent(page(fragment, theme, box), {
        waitUntil: "networkidle",
      });
      await tab.evaluate(() => document.fonts.ready);
      const pdf = path.join(tmp, `${name}-${theme || "light"}.pdf`);
      await tab.pdf({
        path: pdf,
        width: `${W}px`,
        height: `${H + 1}px`,
        printBackground: true,
        pageRanges: "1",
      });
      await tab.close();
      const svg = path.join(outDir, `${name}${theme ? "-dark" : ""}.svg`);
      execFileSync("pdftocairo", ["-svg", "-f", "1", "-l", "1", pdf, svg]);
      // Size the SVG in CSS pixels (PDF points are 0.75px) and trim decimals.
      const text = fs
        .readFileSync(svg, "utf8")
        .replace(
          / width="[\d.]+" height="[\d.]+"/,
          ` width="${W}" height="${H + 1}"`,
        );
      fs.writeFileSync(svg, shrink(text));
      console.log(path.relative(process.cwd(), svg), fs.statSync(svg).size);
    }
  }
  await browser.close();
})();

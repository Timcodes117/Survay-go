/**
 * Builds the small illustrations for empty, loading, error and success
 * moments. Sources in design/illustrations/moments use the design tokens as
 * CSS variables; this writes a light and a "-dark" file for each one to
 * public/illustrations with the variables filled in.
 *
 *   node design/illustrations/export-moments.cjs
 *
 * Illustrations that move carry their own keyframes. They hold still for
 * people who ask for less motion, either in the system settings or with
 * `#still` on the image URL (used by the in-app "Reduce motion" setting).
 */
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join(__dirname, "moments");
const OUT = path.join(__dirname, "../../public/illustrations");

const THEMES = {
  light: {
    bg: "#ffffff",
    fg: "#0b0b0f",
    muted: "#5f5f69",
    subtle: "#8a8a94",
    surface: "#f0f0f3",
    "surface-2": "#dcdde3",
    card: "#ffffff",
    border: "#dadbe1",
    "border-strong": "#d4d4d8",
    primary: "#2563eb",
    "primary-soft": "#eef3ff",
    success: "#15803d",
    "success-soft": "#e8f6ed",
    danger: "#dc2626",
    "danger-soft": "#fdecec",
  },
  dark: {
    bg: "#151515",
    fg: "#f5f5f6",
    muted: "#a3a3ad",
    subtle: "#7c7c86",
    surface: "#2c2c31",
    "surface-2": "#424249",
    card: "#1b1b1e",
    border: "rgba(255,255,255,.16)",
    "border-strong": "rgba(255,255,255,.16)",
    primary: "#3b7bf6",
    "primary-soft": "#212b41",
    success: "#4ade80",
    "success-soft": "#1b2d22",
    danger: "#f87171",
    "danger-soft": "#302020",
  },
};

const MOTION = `
[class^="a-"]{transform-box:fill-box;transform-origin:center}
.a-bob,.a-bob2{animation:bob 2.4s ease-in-out infinite}
.a-bob2{animation-delay:-1.2s}
@keyframes bob{50%{transform:translateY(-6px)}}
.a-pulse,.a-pulse2,.a-pulse3{animation:pulse 1.6s ease-in-out infinite}
.a-pulse2{animation-delay:-.5s}.a-pulse3{animation-delay:-1s}
@keyframes pulse{50%{opacity:.25}}
.a-grow{transform-origin:left center;animation:grow 2.2s ease-in-out infinite}
@keyframes grow{0%{transform:scaleX(.15)}60%,100%{transform:scaleX(1)}}
.a-rise,.a-rise2,.a-rise3{transform-origin:center bottom;animation:rise 1.8s ease-in-out infinite alternate}
.a-rise2{animation-delay:-.6s}.a-rise3{animation-delay:-1.2s}
@keyframes rise{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
.a-drop{animation:drop 2.4s cubic-bezier(.3,1.3,.5,1) infinite}
@keyframes drop{0%{transform:translateY(-34px);opacity:0}35%,85%{transform:none;opacity:1}100%{opacity:0}}
.a-fly{animation:fly 2s ease-in-out infinite}
@keyframes fly{50%{transform:translate(8px,-8px)}}
#still:target *{animation:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`.replace(/\n/g, "");

for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith(".svg"))) {
  const source = fs.readFileSync(path.join(SRC, file), "utf8");
  const moves = /class="a-/.test(source);
  for (const [theme, tokens] of Object.entries(THEMES)) {
    const svg = source
      .replace(/var\(--([\w-]+)\)/g, (_, name) => {
        if (!tokens[name]) throw new Error(`${file}: unknown token ${name}`);
        return tokens[name];
      })
      .replace(/<(rect|circle|path|ellipse)([^>]*)><\/\1>/g, "<$1$2/>")
      .replace(/<text /g, '<text font-family="Geist,system-ui,sans-serif" ')
      .replace(
        /^(<svg[^>]*>)([\s\S]*)<\/svg>\s*$/,
        moves
          ? `$1<style>${MOTION}</style><g id="still">$2</g></svg>\n`
          : "$1$2</svg>\n",
      );
    const suffix = theme === "dark" ? "-dark" : "";
    fs.writeFileSync(
      path.join(OUT, file.replace(".svg", `${suffix}.svg`)),
      svg,
    );
  }
}

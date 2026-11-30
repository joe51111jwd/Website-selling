// Build favicon PNGs from public/brand/favicon.svg, and the 1200x630 Open Graph image from the live home page.
// Needs sharp and playwright (not project dependencies): npm i -g sharp playwright, then with the site running
//   NODE_PATH=$(npm root -g) node tools/brand/icons.cjs public/brand http://127.0.0.1:5401
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { chromium } = require("playwright");
const [, , dir, base] = process.argv;
(async () => {
  // the favicon svg carries a dark-mode style; for PNGs use a plain black globe
  const svg = fs.readFileSync(path.join(dir, "favicon.svg"), "utf8").replace(/<style>.*<\/style>/, "");
  const globe = Buffer.from(svg);
  await sharp(globe, { density: 72 * 8 }).resize(32, 32).png({ compressionLevel: 9 }).toFile(path.join(dir, "favicon-32.png"));
  const inner = await sharp(globe, { density: 72 * 16 }).resize(132, 132).png().toBuffer();
  await sharp({ create: { width: 180, height: 180, channels: 4, background: "#ffffff" } })
    .composite([{ input: inner, left: 24, top: 24 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(dir, "apple-touch-icon.png"));
  // Open Graph: the home page itself, rendered at 2x and downsampled
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await p.goto(base + "/?noboot", { waitUntil: "networkidle" });
  await p.waitForTimeout(500);
  const shot = await p.screenshot();
  await b.close();
  await sharp(shot).resize(1200, 630, { kernel: "lanczos3" }).png({ compressionLevel: 9, palette: true, colours: 128, dither: 0 }).toFile(path.join(dir, "og.png"));
  for (const f of ["favicon-32.png", "apple-touch-icon.png", "og.png"]) console.log(f, fs.statSync(path.join(dir, f)).size);
})();

import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const root = process.cwd();
const out = resolve(root, ".specs/features/admin-mobile-first/captures");
const source = pathToFileURL(resolve(out, "wireframes.html")).href;
mkdirSync(out, { recursive: true });

const captures = [
  ["agenda-mobile", "agenda", 390, 844],
  ["occurrence-mobile", "occurrence", 390, 844],
  ["students-mobile", "students", 390, 844],
  ["experimentals-mobile", "experimentals", 390, 844],
  ["more-mobile", "more", 390, 844],
  ["agenda-desktop", "agenda", 1280, 900],
  ["students-desktop", "students", 1280, 900],
  ["credits-desktop", "credits", 1280, 900],
];

const browser = await chromium.launch({ headless: true, channel: "msedge" });
try {
  for (const [name, screen, width, height] of captures) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${source}?screen=${screen}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    if (dimensions.document > dimensions.viewport) {
      throw new Error(`${name}: overflow ${dimensions.document}>${dimensions.viewport}`);
    }
    await page.screenshot({ path: resolve(out, `${name}.png`), fullPage: false });
    console.log(`PASS ${name} ${width}x${height}, sem overflow`);
    await page.close();
  }
} finally {
  await browser.close();
}

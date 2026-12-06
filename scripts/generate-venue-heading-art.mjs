/**
 * Rebuild the exact fixture-rig hero art as standalone SVGs. Run after changing
 * the fixture renderer, a venue name, or the venue heading line-break rule.
 * The image keeps thousands of decorative fixtures out of the page DOM and RSC.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadTypeScript(relativePath) {
  const source = fs.readFileSync(path.join(root, relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: relativePath,
  });
  const compiledModule = { exports: {} };
  const styles = { heading: "heading", rig: "rig", fixtureLine: "fixtureLine", fixture: "fixture", illumination: "illumination", starburst: "starburst", semanticText: "semanticText" };
  const localRequire = (specifier) => specifier.endsWith(".module.css")
    ? { default: styles, ...styles }
    : require(specifier);
  new Function("require", "module", "exports", outputText)(localRequire, compiledModule, compiledModule.exports);
  return compiledModule.exports;
}

const { ACTIVE_VENUE_PAGES } = loadTypeScript("src/config/venue-pages.ts");
const { venueHeadingLines } = loadTypeScript("src/lib/venue-heading-lines.ts");
const { FixtureLensHeading } = loadTypeScript("src/components/fixture-lens-heading.tsx");
const outputDir = path.join(root, "public/images/venue-heading");
const checkOnly = process.argv.includes("--check");
if (!checkOnly) fs.mkdirSync(outputDir, { recursive: true });

function writeOrCheck(filePath, contents) {
  if (checkOnly) {
    if (!fs.existsSync(filePath) || fs.readFileSync(filePath, "utf8") !== contents) {
      throw new Error(`Stale venue heading artwork: ${path.relative(root, filePath)}. Run node scripts/generate-venue-heading-art.mjs.`);
    }
  } else {
    fs.writeFileSync(filePath, contents);
  }
}

function renderHeading(name, lines) {
  const html = renderToStaticMarkup(React.createElement(FixtureLensHeading, {
    text: lines.join(" "), lines,
  }));
  const svg = html.match(/<svg\b[\s\S]*?<\/svg>/)?.[0];
  const viewBox = svg?.match(/viewBox="([^"]+)"/)?.[1];
  if (!svg || !viewBox) throw new Error(`Missing fixture art for ${name}`);
  const [, , rawWidth, rawHeight] = viewBox.split(" ").map(Number);
  const width = Number(rawWidth.toFixed(3));
  const height = Number(rawHeight.toFixed(3));
  if (!(width > 0 && height > 0)) throw new Error(`Invalid fixture dimensions for ${name}`);

  const standalone = svg
    .replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" shape-rendering="geometricPrecision" overflow="visible" `)
    .replace(/ class="(?:rig|fixtureLine|fixture|illumination)"/g, "")
    .replace(/ class="starburst"/g, ' opacity=".92"')
    .replace(/<use /g, '<use overflow="visible" ');
  return { standalone, width, height };
}

const art = {};
for (const venue of ACTIVE_VENUE_PAGES) {
  const { standalone, width, height } = renderHeading(venue.slug, venueHeadingLines(venue.name));
  const filename = `${venue.slug}.svg`;
  writeOrCheck(path.join(outputDir, filename), standalone + "\n");
  art[venue.slug] = { src: "/images/venue-heading/" + filename, width, height };
}

// Only exact line matches use a cached image. New copy falls back to the live renderer.
const titles = {
  "about": ["Meet your","wedding DJ."],
  "contact": ["Have a","wedding date?"],
  "guides": ["Good parties","are made","on purpose."],
  "index": ["Your Wedding","A Mix of","The Very Best"],
  "packages": ["Tell me what","kind of day","you are having."],
  "reviews": ["They booked me.","Here's what they","said."],
  "stories": ["What the","room felt","like."],
  "venues": ["Every room","changes the","music."],
  "weddings": ["You don't need","to build the","whole playlist."],
  "how-to-choose-a-wedding-dj-in-squamish": ["How to choose a","wedding DJ in","Squamish"],
  "how-to-keep-a-wedding-dance-floor-packed": ["How to keep a","wedding dance floor","packed at a","Sea-to-Sky wedding"],
  "sea-to-sky-wedding-dj-cost": ["What does a","wedding DJ cost","in the Sea-to-Sky?"],
  "sea-to-sky-wedding-dance-floor-energy": ["What a Packed","Sea-to-Sky Wedding","Dance Floor Feels Like"],
  "what-a-sea-to-sky-gondola-dance-floor-feels-like": ["What a Sea to Sky","Gondola Dance Floor","Feels Like"],
  "what-a-sunwolf-riverside-wedding-reception-feels-like": ["What a Sunwolf","Riverside Wedding","Reception Feels Like"],
};
const titleDir = path.join(root, "public/images/page-heading");
if (!checkOnly) fs.mkdirSync(titleDir, { recursive: true });
const pageArt = {};
for (const [name, lines] of Object.entries(titles)) {
  const { standalone, width, height } = renderHeading(name, lines);
  const filename = name + ".svg";
  writeOrCheck(path.join(titleDir, filename), standalone + "\n");
  pageArt[lines.join("\n")] = { src: "/images/page-heading/" + filename, width, height };
}
writeOrCheck(path.join(root, "src/config/page-heading-art.ts"),
  "/** Generated by scripts/generate-venue-heading-art.mjs. */\n" +
  "export const PAGE_HEADING_ART: Record<string, { src: string; width: number; height: number }> = {\n" +
  Object.entries(pageArt).map(([key, value]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(value) + ",").join("\n") +
  "\n};\n");

const { standalone: footerStandalone, width: footerWidth, height: footerHeight } =
  renderHeading("footer", ["HOWE SOUND", "WEDDING DJ"]);
const footerArtDir = path.join(root, "public/images/footer");
if (!checkOnly) fs.mkdirSync(footerArtDir, { recursive: true });
writeOrCheck(path.join(footerArtDir, "howe-sound-wedding-dj-fixture.svg"), `${footerStandalone}\n`);
writeOrCheck(path.join(root, "src/config/footer-heading-art.ts"),
  `/** Generated by scripts/generate-venue-heading-art.mjs. */\nexport const FOOTER_HEADING_ART = ${JSON.stringify({ src: "/images/footer/howe-sound-wedding-dj-fixture.svg", width: footerWidth, height: footerHeight })} as const;\n`);

const entries = Object.entries(art).map(([slug, value]) => (
  `  ${JSON.stringify(slug)}: ${JSON.stringify(value)},`
)).join("\n");
writeOrCheck(path.join(root, "src/config/venue-heading-art.ts"),
  `/** Generated by scripts/generate-venue-heading-art.mjs. */\nexport const VENUE_HEADING_ART = {\n${entries}\n} as const;\n`);
console.log(`${checkOnly ? "Verified" : "Generated"} ${Object.keys(art).length} venue headline SVGs plus page headings and the footer wordmark.`);

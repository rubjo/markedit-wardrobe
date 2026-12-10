#!/usr/bin/env node
/**
 * Build markedit-preview-and-export.js from:
 *   - src/theme-pack-themes.css (all theme CSS)
 *   - src/theme-pack-main.js (behavior, menu, persistence)
 *   -> dist/markedit-preview-and-export.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const mainSource = fs.readFileSync(path.join(root, "src/theme-pack-main.js"), "utf8");
const themesCss = fs.readFileSync(path.join(root, "src/theme-pack-themes.css"), "utf8");

if (themesCss.includes("`")) {
  throw new Error("CSS contains a backtick, cannot embed in template literal");
}
if (themesCss.includes("${")) {
  throw new Error("CSS contains ${, cannot embed in template literal");
}

const marker = "const VERSION";
const versionIndex = mainSource.indexOf(marker);
if (versionIndex < 0) {
  throw new Error("main source is missing const VERSION");
}

const header = mainSource.slice(0, versionIndex);
const rest = mainSource.slice(versionIndex);
const output = [
  header.trimEnd(),
  "",
  "const CSS = `",
  themesCss.trimEnd(),
  "`;",
  "",
  rest.trimStart(),
].join("\n");

const target = path.join(root, "dist/markedit-preview-and-export.js");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, output);

// MarkEdit wraps scripts as (MarkEdit, require) => { ... }; compile-check it.
new vm.Script(`(function (MarkEdit, require) {\n${output}\n})`, { filename: target });
console.log(`Built ${target} (${(Buffer.byteLength(output) / 1024).toFixed(1)} KiB)`);

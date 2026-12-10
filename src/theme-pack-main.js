/**
 * MarkEdit Preview and Export
 *
 * One plugin, twenty-one preview themes:
 *   Twenty after the markdown.style collection (Atlas, Meridian, Signal,
 *   Handbook, Mono, Repo, Folio, Journal, Paper, Scholar, Linen, Minimal,
 *   Slate, Editorial, Pop, Swiss, Carbon, Ember, Nocturne, Terminal) and
 *   Markdown CSS, after simonlc/Markdown-CSS.
 *
 * Selection
 *   Extensions > Preview and Export > pick a theme.
 *   The first entry, "Default (no theme)", removes every pack attribute so the
 *   preview is styled only by MarkEdit-preview's GitHub base and by any other
 *   installed theme extension; folding keeps working in that mode.
 *   The choice is remembered in Documents/.markedit-preview-and-export.json.
 *   settings.json can set the initial theme when that state file is absent:
 *
 *     "extension.markeditPreviewAndExport": {
 *       "theme": "slate",
 *       "listFolding": true,
 *       "stickyTableHeader": true,
 *       "loadWebFonts": true,
 *       "debug": false
 *     }
 *
 * Web fonts
 *   Most themes name a Google Fonts family. Only the active theme's fonts are
 *   requested, through one <link> element. Set "loadWebFonts": false to stay
 *   offline; every theme then falls back to a local font stack.
 *
 * Sticky table headers
 *   Long tables keep their header row while the preview scrolls. This is
 *   behavior, not theming: it is keyed on its own attribute
 *   [data-pe-table-sticky] and takes its colors from MarkEdit-preview's
 *   GitHub variables, so it also works in "Default (no theme)" mode and under
 *   other themes. Set "stickyTableHeader": false in settings.json to switch it
 *   off (restart MarkEdit afterwards).
 *
 * Folding Levels
 *   Extensions > Folding Levels: Fold All / Unfold All / Fold to H1..H6.
 *   Works in preview and in Markdown source mode. In source mode it drives
 *   CodeMirror's own fold state, so the gutter triangles and the menu stay in
 *   sync. "Fold All" folds every heading level as nested folds, so unfolding
 *   one level reveals the next level still collapsed. "Fold to Hx" does the
 *   same for Hx and deeper; H1..H(x-1) keep their content expanded, and the
 *   Hx heading row itself stays visible. Level options are disabled when the
 *   document has no headings at that level or deeper.
 *   The plugin also registers this menu and the theme menu as toolbar buttons
 *   (MarkEdit.addToolbarItem: "Folding Levels" and "Preview Theme"); add them
 *   via View > Customize Toolbar.
 *
 * Export
 *   Extensions > Preview and Export > Export Current Theme as HTML… and Export / Print Current Theme as PDF…
 *   Saves a standalone HTML that embeds the active theme CSS, the preview
 *   HTML and (local) images as data URLs, and links the theme's web fonts.
 *   The file includes print CSS, so opening it in a browser and choosing
 *   Print / Save as PDF produces a themed PDF (dark themes print as dark text
 *   on white). MarkEdit's own PDF exports do not read the preview theme.
 *   The export freezes the tone you are looking at, so the file keeps its
 *   colors whatever appearance the reader's system uses.
 *
 * Tone
 *   Each theme declares a tone: "light" or "dark" ("auto", following the
 *   system appearance, is supported for future themes). The resolved value is
 *   written to .markdown-body[data-pe-tone], and the derived palettes —
 *   fenced-code syntax tokens and mermaid diagrams — read CSS custom
 *   properties keyed on it. Adding a theme therefore means adding a tone, not
 *   hand-picking token colors. MarkEdit-preview initializes mermaid from the OS
 *   appearance, so the plugin also sets [data-pe-mermaid-paint]
 *   whenever the theme is dark.
 *
 * Install / rebuild
 *   ./scripts/install-theme-pack.sh   (run from the project root)
 *   The installer builds this file, copies it into MarkEdit's scripts folder
 *   and enables it. Quit and relaunch MarkEdit afterwards.
 *
 * Coexistence
 *   Every DOM attribute, CSS variable, element id, settings key, state file and
 *   menu title is namespaced (data-pe-*, --pe-*, extension.markeditPreviewAndExport,
 *   .markedit-preview-and-export.json, "Preview and Export"), so this plugin can
 *   be installed next to fast01's Preview Theme Pack without clashing settings,
 *   menus or state. Both packs restyle and decorate the same preview pane, though,
 *   so enable only one of them at a time.
 *
 * Theme CSS lives in src/theme-pack-themes.css; build-theme-pack.js inlines it
 * here. Do not hand-edit CSS in this file or in dist/.
 */

const VERSION = "2.3.0";
const SETTINGS_KEY = "extension.markeditPreviewAndExport";
const STYLE_ID = "markedit-preview-and-export-style";
const FONTS_ID = "markedit-preview-and-export-fonts";
const SURFACE_BG_VAR = "--pe-surface-bg";
const MARKER_CLASS = "pe-decorated-marker";
const THEME_ATTR = "data-pe-theme";
const TONE_ATTR = "data-pe-tone";
const MERMAID_PAINT_ATTR = "data-pe-mermaid-paint";
const STICKY_ATTR = "data-pe-table-sticky";
const STICKY_TOP_VAR = "--pe-sticky-top";
const SURFACE_ATTR = "data-pe-surface";
const STATE_FILE = ".markedit-preview-and-export.json";
const FOLD_MENU_TITLE = "Folding Levels";
const FOLD_ICON = "chevron.up.chevron.down";
const TOOLBAR_FOLD_ID = "markedit-preview-and-export.folding-levels";
const THEME_TOOLBAR_TITLE = "Preview Theme";
const THEME_ICON = "paintpalette";
const TOOLBAR_THEME_ID = "markedit-preview-and-export.preview-theme";
const GOOGLE_FONTS_URL = "https://fonts.googleapis.com/css2";

// tone: how bright the theme itself is. The resolved value is written to
// TONE_ATTR and every derived palette (code tokens, mermaid) reads its colors
// from it, so a new theme only needs a tone, not a hand-written token list.
// bg: the theme's page color, used for the overscroll surface and exports.
// fonts: Google Fonts css2 family specs, loaded only while the theme is active.
// group: menu section; a separator is drawn between groups.
// "none" is not a theme: it strips every pack attribute so MarkEdit-preview's
// GitHub base — and any other installed theme extension — styles the preview.
const THEMES = [
  { id: "none", label: "Default (no theme)", tone: "auto" },

  { id: "atlas", label: "Atlas", group: "Reports", tone: "light", bg: "#ffffff",
    fonts: ["Public+Sans:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "meridian", label: "Meridian", group: "Reports", tone: "light", bg: "#fdfcfa",
    fonts: ["Manrope:wght@400;600;700;800"] },
  { id: "signal", label: "Signal", group: "Reports", tone: "light", bg: "#ffffff",
    fonts: ["DM+Sans:ital,wght@0,400;0,500;0,700;1,400"] },

  { id: "handbook", label: "Handbook", group: "Docs and code", tone: "light", bg: "#ffffff",
    fonts: ["IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400", "IBM+Plex+Mono:wght@400;600"] },
  { id: "mono", label: "Mono", group: "Docs and code", tone: "light", bg: "#fcfcfc",
    fonts: ["IBM+Plex+Mono:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "repo", label: "Repo", group: "Docs and code", tone: "light", bg: "#ffffff",
    fonts: ["JetBrains+Mono:wght@400;700"] },

  { id: "folio", label: "Folio", group: "Papers and books", tone: "light", bg: "#f7f3ec",
    fonts: ["Fraunces:wght@400;600;700", "Libre+Baskerville:ital,wght@0,400;0,700;1,400"] },
  { id: "journal", label: "Journal", group: "Papers and books", tone: "light", bg: "#fffdf9",
    fonts: ["Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "paper", label: "Paper", group: "Papers and books", tone: "light", bg: "#fbf8f1",
    fonts: ["Lora:ital,wght@0,400;0,600;0,700;1,400", "Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "scholar", label: "Scholar", group: "Papers and books", tone: "light", bg: "#fffdf8",
    fonts: ["EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400"] },

  { id: "linen", label: "Linen", group: "Quiet", tone: "light", bg: "#faf9f6",
    fonts: ["Karla:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "minimal", label: "Minimal", group: "Quiet", tone: "light", bg: "#ffffff",
    fonts: ["Inter:wght@400;500;600;700"] },
  { id: "slate", label: "Slate", group: "Quiet", tone: "light", bg: "#ffffff",
    fonts: ["Inter:wght@400;500;600;700"] },

  { id: "editorial", label: "Editorial", group: "Bold", tone: "light", bg: "#ffffff",
    fonts: ["Playfair+Display:ital,wght@0,700;0,900;1,400;1,700", "Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "pop", label: "Pop", group: "Bold", tone: "light", bg: "#fffbea",
    fonts: ["Space+Grotesk:wght@500;700", "Work+Sans:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "swiss", label: "Swiss", group: "Bold", tone: "light", bg: "#ffffff",
    fonts: ["Archivo:ital,wght@0,400;0,700;0,800;1,400"] },

  { id: "carbon", label: "Carbon", group: "Dark", tone: "dark", bg: "#161618",
    fonts: ["Inter:wght@400;500;600;700", "JetBrains+Mono:wght@400;700"] },
  { id: "ember", label: "Ember", group: "Dark", tone: "dark", bg: "#1c1917",
    fonts: ["Figtree:ital,wght@0,400;0,600;0,700;1,400"] },
  { id: "nocturne", label: "Nocturne", group: "Dark", tone: "dark", bg: "#0f1a2b",
    fonts: ["Newsreader:ital,wght@0,400;0,500;0,600;1,400"] },
  { id: "terminal", label: "Terminal", group: "Dark", tone: "dark", bg: "#0b0f0c",
    fonts: ["JetBrains+Mono:ital,wght@0,400;0,700;1,400"] },

  { id: "markdown-css", label: "Markdown CSS", group: "Classic", tone: "light", bg: "#fefefe",
    fonts: [] },
];
const NO_THEME = "none";
const THEME_BY_ID = new Map(THEMES.map((theme) => [theme.id, theme]));
const THEME_IDS = new Set(THEME_BY_ID.keys());
const DEFAULT_THEME = "slate";

const DEFAULTS = {
  theme: DEFAULT_THEME,
  listFolding: true,
  stickyTableHeader: true,
  loadWebFonts: true,
  debug: false,
};

const settings = readSettings();
settings.theme = normalizeTheme(settings.theme);
settings.listFolding = settings.listFolding !== false;
settings.stickyTableHeader = settings.stickyTableHeader !== false;
settings.loadWebFonts = settings.loadWebFonts !== false;
settings.debug = settings.debug === true;

let currentTheme = settings.theme;
let statePath = null;
let previewPane = null;
let paneObserver = null;
let bodyObserver = null;
let decorateTimer = null;
let decorating = false;
let decorateSerial = 0;
let persistTimer = null;
let persistChain = Promise.resolve();
let paneVisible = null;
let pendingPreviewLine = null;
let previewScrollTimer = null;
let previewScrollToken = 0;
let editorSnapshotState = null;
let editorSnapshotView = null;
let editorSnapshot = null;

const headingState = new Map();
const listState = new Map();

// MarkEdit exposes its bundled CodeMirror modules through the extension
// wrapper's require(). The browser harness passes a stub, so treat source-mode
// folding as optional rather than failing the whole preview theme pack.
let cmFold = null;
try {
  const language = require("@codemirror/language");
  if (
    language
    && language.foldEffect
    && language.unfoldEffect
    && language.foldedRanges
    && language.foldState
    && language.foldable
    && language.syntaxTree
  ) {
    cmFold = language;
  }
} catch {
  // Preview-only environments do not provide CodeMirror.
}

injectStyle();
syncFonts();
registerMenu();
registerToolbar();
watchSystemTone();
loadPersistedTheme();

if (typeof MarkEdit.onEditorReady === "function") {
  MarkEdit.onEditorReady(() => {
    headingState.clear();
    listState.clear();
    setupPane();
  });
}

// The editor-ready callback can fire before this script is evaluated.
setTimeout(setupPane, 300);

function readSettings() {
  try {
    const value = MarkEdit.userSettings && MarkEdit.userSettings[SETTINGS_KEY];
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function normalizeTheme(value) {
  return THEME_IDS.has(value) ? value : DEFAULT_THEME;
}

function toneOf(theme) {
  const entry = THEME_BY_ID.get(theme);
  return entry ? entry.tone : "light";
}

function systemIsDark() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches === true;
  } catch {
    return false;
  }
}

function resolveTone(theme) {
  const tone = toneOf(theme);
  return tone === "auto" ? (systemIsDark() ? "dark" : "light") : tone;
}

function currentTone() {
  return resolveTone(currentTheme);
}

// MarkEdit-preview initializes mermaid from the OS appearance, so a dark theme
// on a light host gets light-lavender diagrams that read as black-on-black.
// Only dark themes are repainted: mermaid's own default palette (lavender
// actors, yellow notes) is the look people expect from a light theme, so a
// light theme keeps it even when the host is dark and the diagram turns into
// mermaid's dark variant. Repainting light themes flattened classDef fills and
// washed the diagrams into the page background.
function shouldPaintMermaid(tone) {
  return tone === "dark";
}

// Google Fonts css2 URL for a theme, or null when it needs no web fonts.
function fontsUrl(theme) {
  const entry = THEME_BY_ID.get(theme);
  if (!entry || !Array.isArray(entry.fonts) || entry.fonts.length === 0) {
    return null;
  }
  const families = [...new Set(entry.fonts)].map((family) => "family=" + family);
  return GOOGLE_FONTS_URL + "?" + families.join("&") + "&display=swap";
}

// One <link> for the active theme only. Fonts that fail to load (offline)
// simply fall back to the local stack each theme lists after its web font.
function syncFonts() {
  const href = settings.loadWebFonts ? fontsUrl(currentTheme) : null;
  let link = document.getElementById(FONTS_ID);
  if (href === null) {
    if (link !== null) {
      link.remove();
    }
    return;
  }
  if (link === null) {
    link = document.createElement("link");
    link.id = FONTS_ID;
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  if (link.getAttribute("href") !== href) {
    link.setAttribute("href", href);
  }
}

function themeMenuItem(theme) {
  return {
    title: theme.label,
    action: () => selectTheme(theme.id),
    state: () => ({ isSelected: currentTheme === theme.id }),
  };
}

// "Default (no theme)" first, then one block per group with separators.
function themeMenuChildren() {
  const items = [themeMenuItem(THEMES[0])];
  let group = null;
  for (const theme of THEMES.slice(1)) {
    if (theme.group !== group) {
      items.push({ separator: true });
      group = theme.group;
    }
    items.push(themeMenuItem(theme));
  }
  return items;
}

// Theme list plus the two export items; shared by the Extensions menu and the
// theme toolbar button.
function previewMenuChildren() {
  return [
    ...themeMenuChildren(),
    { separator: true },
    {
      title: "Export Current Theme as HTML…",
      action: () => {
        void exportThemedHtml();
      },
    },
    {
      title: "Export / Print Current Theme as PDF…",
      action: () => {
        void exportThemedPdf();
      },
    },
  ];
}

function foldMenuChildren() {
  return [
    {
      title: "Fold All",
      action: () => applyHeadingFold(0),
      state: () => headingFoldState(0),
    },
    {
      title: "Unfold All",
      action: () => applyHeadingFold(-1),
      state: () => headingFoldState(-1),
    },
    { separator: true },
    ...[1, 2, 3, 4, 5, 6].map((level) => ({
      title: "Fold to H" + level,
      action: () => applyHeadingFold(level),
      state: () => headingFoldState(level),
    })),
  ];
}

function registerMenu() {
  if (typeof MarkEdit.addMainMenuItem !== "function") {
    return;
  }

  MarkEdit.addMainMenuItem([
    {
      title: "Preview and Export",
      children: previewMenuChildren(),
    },
    {
      title: FOLD_MENU_TITLE,
      icon: FOLD_ICON,
      children: foldMenuChildren(),
    },
  ]);
}

// Two toolbar buttons: the theme picker (with the export items, so the button
// matches the Extensions > Preview and Export menu) and the Folding Levels
// menu. MarkEdit offers both under Customize Toolbar (initialPlacement
// "customization"), so the toolbar does not change until the user drags them
// in. Older MarkEdit versions without addToolbarItem still have both menus
// under Extensions.
function registerToolbar() {
  if (typeof MarkEdit.addToolbarItem !== "function") {
    return;
  }

  const items = [
    {
      id: TOOLBAR_THEME_ID,
      type: "menu",
      title: THEME_TOOLBAR_TITLE,
      icon: THEME_ICON,
      initialPlacement: "customization",
      children: previewMenuChildren(),
    },
    {
      id: TOOLBAR_FOLD_ID,
      type: "menu",
      title: FOLD_MENU_TITLE,
      icon: FOLD_ICON,
      initialPlacement: "customization",
      children: foldMenuChildren(),
    },
  ];

  // Registered one by one, so a failure on one button does not cost the other.
  for (const item of items) {
    try {
      MarkEdit.addToolbarItem(item);
    } catch (error) {
      console.error("[Preview and Export] toolbar registration failed: " + item.id, error);
    }
  }
}

function selectTheme(theme, options = {}) {
  const next = normalizeTheme(theme);
  const changed = next !== currentTheme;
  currentTheme = next;
  syncFonts();

  const pane = previewPane || findPane();
  if (pane !== null) {
    applyThemeToPane(pane);
    if (changed) {
      resetDecorations(pane);
      scheduleDecorate(0);
    }
  }

  if (options.persist !== false) {
    persistTheme();
  }
}

// Builds the standalone themed document shared by both exports.
// options.autoPrint adds a script that opens the print dialog once fonts and
// mermaid diagrams are ready, for the PDF flow.
async function buildThemedHtml(options = {}) {
  {
    const getHtml = window.MarkEditGetHtml;
    if (typeof getHtml !== "function") {
      throw new Error("MarkEdit-preview's MarkEditGetHtml was not found. Install and enable MarkEdit-preview first.");
    }

    const html = await getHtml(true);
    if (typeof html !== "string" || !html.includes("markdown-body")) {
      throw new Error("MarkEdit-preview did not return usable HTML.");
    }

    const doc = new DOMParser().parseFromString(html, "text/html");
    const wrapper = doc.body.querySelector(".markdown-body");
    if (wrapper === null) {
      throw new Error("The exported HTML has no .markdown-body element.");
    }

    // The exported SVG/CSS palette has to match what the user was looking at, so
    // the attributes are copied exactly as the live pane has them.
    const tone = currentTheme === NO_THEME ? (systemIsDark() ? "dark" : "light") : currentTone();
    if (currentTheme !== NO_THEME) {
      wrapper.setAttribute(THEME_ATTR, currentTheme);
      wrapper.setAttribute(TONE_ATTR, tone);
      if (shouldPaintMermaid(tone)) {
        wrapper.setAttribute(MERMAID_PAINT_ATTR, "true");
      }
    }
    if (settings.stickyTableHeader) {
      wrapper.setAttribute(STICKY_ATTR, "true");
      // The live pane's inline style is copied along by MarkEditGetHtml, and its
      // negative sticky offset only makes sense while the pane itself scrolls.
      // In the exported file the document scrolls, so pin at 0.
      wrapper.style.setProperty(STICKY_TOP_VAR, "0px");
    }

    const info = typeof MarkEdit.getFileInfo === "function"
      ? await MarkEdit.getFileInfo()
      : undefined;
    await inlineExportImages(doc, info?.parentPath);

    const href = fontsUrl(currentTheme);
    if (href !== null) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      doc.head.appendChild(link);
    }

    const pane = previewPane || findPane();
    const background = exportBackground(pane, tone);
    const style = doc.createElement("style");
    style.textContent = CSS + "\n" + exportPageCss(background, tone);
    doc.body.appendChild(style);

    if (options.autoPrint) {
      const script = doc.createElement("script");
      script.textContent = AUTO_PRINT_SCRIPT;
      doc.body.appendChild(script);
    }

    const baseName = exportFileBaseName(info?.filePath)
      + "-" + (currentTheme === NO_THEME ? "default" : currentTheme);
    return { html: "<!doctype html>\n" + doc.documentElement.outerHTML, baseName };
  }
}

// Runs inside the exported page: waits for web fonts and for every mermaid
// block to become an SVG (at most 8 seconds), then opens the print dialog.
const AUTO_PRINT_SCRIPT = `
(function () {
  var started = Date.now();
  function diagramsReady() {
    var blocks = document.querySelectorAll(".mermaid");
    for (var i = 0; i < blocks.length; i++) {
      if (!blocks[i].querySelector("svg")) return false;
    }
    return true;
  }
  function attempt() {
    if (diagramsReady() || Date.now() - started > 8000) {
      setTimeout(function () { window.print(); }, 250);
    } else {
      setTimeout(attempt, 150);
    }
  }
  window.addEventListener("load", function () {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(attempt, attempt);
  });
})();
`;

async function exportThemedHtml() {
  try {
    const { html, baseName } = await buildThemedHtml();
    const fileName = baseName + ".html";

    if (typeof MarkEdit.showSavePanel !== "function") {
      await navigator.clipboard.writeText(html);
      showAlert("HTML copied", "This MarkEdit version has no save panel, so the themed HTML was copied to the clipboard.");
      return;
    }

    MarkEdit.showSavePanel({ fileName, string: html });
  } catch (error) {
    console.error("[Preview and Export] export HTML failed", error);
    showAlert("Export failed", error instanceof Error ? error.message : String(error));
  }
}

// MarkEdit's extension API cannot render HTML to PDF (its print panel only
// accepts finished PDF data), so the PDF export writes the themed page to the
// temporary folder and opens it in the default browser, which shows its print
// dialog with the theme applied. Choose "Save as PDF" there.
async function exportThemedPdf() {
  try {
    if (typeof MarkEdit.createFile !== "function" || typeof MarkEdit.openFile !== "function") {
      throw new Error("This MarkEdit version cannot open files from extensions. Use Export Current Theme as HTML… and print it from a browser instead.");
    }

    const { html, baseName } = await buildThemedHtml({ autoPrint: true });
    const folder = MarkEdit.getDirectoryPath("temporary").replace(/\/+$/, "");
    const path = folder + "/" + baseName + "-print.html";

    const created = await MarkEdit.createFile({ path, string: html, overwrites: true });
    if (!created) {
      throw new Error("Could not write the print page to " + path + ".");
    }

    const opened = await MarkEdit.openFile(path);
    if (!opened) {
      if (typeof MarkEdit.revealFile === "function") {
        await MarkEdit.revealFile(path);
      }
      throw new Error("Could not open the print page automatically. It is shown in Finder: open it in a browser, then choose Print > Save as PDF.");
    }
  } catch (error) {
    console.error("[Preview and Export] export PDF failed", error);
    showAlert("PDF export failed", error instanceof Error ? error.message : String(error));
  }
}

function exportBackground(pane, tone) {
  if (pane !== null) {
    const color = getComputedStyle(pane).backgroundColor;
    if (color && color !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(color)) {
      return color;
    }
  }

  const entry = THEME_BY_ID.get(currentTheme);
  if (entry && entry.bg) {
    return entry.bg;
  }
  // "Default (no theme)" has no page color of its own: fall back to the host canvas.
  return tone === "dark" ? "#0d1117" : "#ffffff";
}

function exportPageCss(background, tone) {
  // Dark themes print as dark text on a white page (see the print block in
  // the theme CSS), so the printed page background is white for them.
  const printBackground = tone === "dark" ? "#ffffff" : background;
  return `
html,
body {
  background: ${background} !important;
  color-scheme: ${tone === "dark" ? "dark" : "light"};
}

body {
  margin: 0;
}

.markdown-body[data-pe-theme] {
  margin: 0;
  min-height: 100vh;
}

@media print {
  @page {
    size: A4;
    margin: 0;
  }

  html,
  body {
    background: ${printBackground} !important;
    color-scheme: light;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .markdown-body[data-pe-theme] {
    min-height: 0;
    padding: 16mm 14mm !important;
  }

  .markdown-body[data-pe-theme] pre,
  .markdown-body[data-pe-theme] pre code {
    overflow: visible !important;
    white-space: pre-wrap !important;
    overflow-wrap: break-word;
  }

  table,
  blockquote,
  img,
  .katex-display {
    break-inside: avoid;
  }

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    break-after: avoid;
  }
}
`;
}

function exportFileBaseName(filePath) {
  if (typeof filePath !== "string" || filePath.length === 0) {
    return "untitled";
  }
  const leaf = filePath.split("/").pop() || "untitled";
  return leaf.replace(/\.(md|markdown|txt|mmd|mermaid|tex)$/i, "") || "untitled";
}

async function inlineExportImages(doc, basePath) {
  if (!basePath || typeof MarkEdit.getFileObject !== "function") {
    return;
  }

  const images = [...doc.querySelectorAll(".markdown-body img[src]")];
  await Promise.all(images.map(async (image) => {
    const src = image.getAttribute("src") || "";
    if (!src || src.startsWith("data:") || /^(?:https?:)?\/\//i.test(src)) {
      return;
    }

    const resolved = resolveExportPath(basePath, src);
    if (resolved === null) {
      return;
    }

    try {
      const file = await MarkEdit.getFileObject(resolved);
      if (!file || typeof file.data !== "string" || file.data.length === 0) {
        return;
      }
      const mime = typeof file.mimeType === "string" && file.mimeType.startsWith("image/")
        ? file.mimeType
        : "image/png";
      image.setAttribute("src", `data:${mime};base64,${file.data}`);
    } catch {
      // Leave the original relative URL if the file cannot be read.
    }
  }));
}

function resolveExportPath(basePath, src) {
  let path = src.split("#")[0].split("?")[0];
  if (!path) {
    return null;
  }
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the original path if it is not valid percent-encoding.
  }
  path = path.replace(/^file:\/\//i, "");

  const combined = path.startsWith("/")
    ? path
    : basePath.replace(/\/+$/, "") + "/" + path;
  const parts = [];
  for (const part of combined.split("/")) {
    if (!part || part === ".") {
      continue;
    }
    if (part === "..") {
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return "/" + parts.join("/");
}

function showAlert(title, message) {
  if (typeof MarkEdit.showAlert === "function") {
    MarkEdit.showAlert({ title, message });
  } else {
    console.error("[Preview and Export] " + title + ": " + message);
  }
}

async function loadPersistedTheme() {
  try {
    const base = getDocumentsPath();
    if (base === undefined) {
      return;
    }

    statePath = base.replace(/\/$/, "") + "/" + STATE_FILE;
    if (typeof MarkEdit.getFileContent !== "function") {
      return;
    }

    const raw = await MarkEdit.getFileContent(statePath);
    if (raw === undefined || raw === null || raw === "") {
      return;
    }

    const data = JSON.parse(raw);
    if (data && THEME_IDS.has(data.theme) && data.theme !== currentTheme) {
      selectTheme(data.theme, { persist: false });
    }
  } catch {
    // Missing state file is the normal first-run case.
  }
}

function persistTheme() {
  // Debounce and serialize writes so rapid menu switches cannot land out of order.
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    const theme = currentTheme;
    persistChain = persistChain
      .catch(() => {})
      .then(() => writePersistedTheme(theme));
  }, 120);
}

async function writePersistedTheme(theme) {
  try {
    const base = getDocumentsPath();
    if (base === undefined || typeof MarkEdit.createFile !== "function") {
      return;
    }

    statePath = base.replace(/\/$/, "") + "/" + STATE_FILE;
    await MarkEdit.createFile({
      path: statePath,
      string: JSON.stringify({ theme }, null, 2) + "\n",
      overwrites: true,
    });
  } catch (error) {
    console.error("[Preview and Export] failed to persist theme", error);
  }
}

function getDocumentsPath() {
  try {
    return typeof MarkEdit.getDirectoryPath === "function"
      ? MarkEdit.getDirectoryPath("documents")
      : undefined;
  } catch {
    return undefined;
  }
}

function injectStyle() {
  let style = document.getElementById(STYLE_ID);
  if (style === null) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = CSS;
}

function findPane() {
  return document.querySelector('body > .markdown-body:not([aria-hidden="true"])');
}

function applyThemeToPane(pane) {
  if (currentTheme === NO_THEME) {
    // Every pack rule is scoped to [data-pe-theme], so dropping the
    // attributes hands the preview back to GitHub base / other theme plugins.
    pane.removeAttribute(THEME_ATTR);
    pane.removeAttribute(TONE_ATTR);
    pane.removeAttribute(MERMAID_PAINT_ATTR);
    pane.style.colorScheme = "";
  } else {
    const tone = currentTone();
    pane.setAttribute(THEME_ATTR, currentTheme);
    pane.setAttribute(TONE_ATTR, tone);
    if (shouldPaintMermaid(tone)) {
      pane.setAttribute(MERMAID_PAINT_ATTR, "true");
    } else {
      pane.removeAttribute(MERMAID_PAINT_ATTR);
    }
    pane.style.colorScheme = tone;
  }

  applyStickyTables(pane);
  syncSurface();
}

// Sticky headers are behavior rather than theming, so the switch has its own
// attribute and its CSS reads MarkEdit-preview's GitHub variables. That keeps it
// working in the "Default (no theme)" mode and under other people's themes,
// while our own themes still win on the header colors through more specific rules.
function applyStickyTables(pane) {
  if (!settings.stickyTableHeader) {
    pane.removeAttribute(STICKY_ATTR);
    pane.style.removeProperty(STICKY_TOP_VAR);
    return;
  }
  pane.setAttribute(STICKY_ATTR, "true");
  syncStickyOffset(pane);
}

// WebKit pins a sticky cell against the scroll container's *content* box, and
// the container's padding-top scrolls away with the content. MarkEdit-preview
// makes the pane itself the scroller (overflow:scroll) and every theme gives it
// a top padding, so a plain top:0 leaves a gap exactly as tall as that padding
// (measured in WKWebView: padding 36 -> stuck 36, 25 -> 25, 0 -> 0). Offsetting
// by the negative padding puts the header flush with the visible top.
function syncStickyOffset(pane) {
  const style = getComputedStyle(pane);
  const paneScrolls = /auto|scroll/.test(style.overflowY);
  const paddingTop = paneScrolls ? Number.parseFloat(style.paddingTop) : 0;
  pane.style.setProperty(STICKY_TOP_VAR, (Number.isFinite(paddingTop) ? -paddingTop : 0) + "px");
}

// The palette keys on the resolved tone and on the host appearance, so flipping
// the system appearance has to re-apply every theme, not only the auto ones.
function watchSystemTone() {
  if (typeof window.matchMedia !== "function") {
    return;
  }

  const query = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    const pane = previewPane || findPane();
    if (pane !== null) {
      applyThemeToPane(pane);
    }
  };

  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", onChange);
  } else if (typeof query.addListener === "function") {
    query.addListener(onChange);
  }
}

function syncSurface() {
  const pane = previewPane || findPane();
  const isOverlay = pane !== null
    && pane.classList.contains("overlay")
    && getComputedStyle(pane).display !== "none";
  const surface = isOverlay && currentTheme !== NO_THEME ? currentTone() : "";
  const entry = THEME_BY_ID.get(currentTheme);
  for (const element of [document.documentElement, document.body]) {
    if (surface === "") {
      element.removeAttribute(SURFACE_ATTR);
    } else {
      element.setAttribute(SURFACE_ATTR, surface);
    }
  }
  if (surface === "" || !entry || !entry.bg) {
    document.documentElement.style.removeProperty(SURFACE_BG_VAR);
  } else {
    document.documentElement.style.setProperty(SURFACE_BG_VAR, entry.bg);
  }

  const visible = pane !== null && isElementVisible(pane);
  if (pane !== null) {
    if (paneVisible === false && visible) {
      queuePreviewScroll(pane);
    }
    if (!visible) {
      pendingPreviewLine = null;
      clearTimeout(previewScrollTimer);
      previewScrollTimer = null;
    }
    paneVisible = visible;
  } else {
    paneVisible = null;
  }
}

function queuePreviewScroll(pane) {
  const line = sourceLineIndex();
  if (line === null) {
    return;
  }

  pendingPreviewLine = line;
  const token = ++previewScrollToken;
  clearTimeout(previewScrollTimer);
  previewScrollTimer = setTimeout(() => {
    if (token !== previewScrollToken) {
      return;
    }
    applyPendingPreviewScroll(pane, 0);
  }, 80);
}

function applyPendingPreviewScroll(pane, attempt) {
  if (pendingPreviewLine === null || !pane.isConnected || !isElementVisible(pane)) {
    return;
  }

  const target = findPreviewLine(pane, pendingPreviewLine);
  if (target === null) {
    if (attempt < 10) {
      previewScrollTimer = setTimeout(() => applyPendingPreviewScroll(pane, attempt + 1), 60);
    }
    return;
  }

  const paneRect = pane.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  if (targetRect.width === 0 && targetRect.height === 0) {
    if (attempt < 10) {
      previewScrollTimer = setTimeout(() => applyPendingPreviewScroll(pane, attempt + 1), 60);
    }
    return;
  }

  const sync = window.__markeditBidirectionalPreviewSync__;
  if (sync && sync.isActive !== false && typeof sync.beginPreviewScroll === "function") {
    sync.beginPreviewScroll({ animated: false });
  }
  pane.scrollTop = Math.max(0, pane.scrollTop + targetRect.top - paneRect.top - 10);
  pendingPreviewLine = null;
}

function findPreviewLine(pane, line) {
  const nodes = [...pane.querySelectorAll("[data-line-from][data-line-to]")];
  let best = null;
  for (const node of nodes) {
    if (node.getClientRects().length === 0) {
      continue;
    }
    const from = Number(node.getAttribute("data-line-from"));
    const to = Number(node.getAttribute("data-line-to"));
    if (!Number.isFinite(from) || !Number.isFinite(to)) {
      continue;
    }
    if (line < from || line > to) {
      continue;
    }
    const span = to - from;
    const bestSpan = best === null
      ? Infinity
      : Number(best.getAttribute("data-line-to")) - Number(best.getAttribute("data-line-from"));
    if (span < bestSpan) {
      best = node;
    }
  }
  if (best !== null) {
    return best;
  }

  let fallback = null;
  for (const node of nodes) {
    if (node.getClientRects().length === 0) {
      continue;
    }
    const from = Number(node.getAttribute("data-line-from"));
    if (Number.isFinite(from) && from <= line) {
      if (fallback === null || from > Number(fallback.getAttribute("data-line-from"))) {
        fallback = node;
      }
    }
  }
  return fallback;
}

function sourceLineIndex() {
  try {
    const view = MarkEdit.editorView;
    if (!view || !view.state || !view.state.doc) {
      return null;
    }

    const selection = view.state.selection.main;
    const lineNumber = view.state.doc.lineAt(selection.head).number - 1;
    const scrollDOM = view.scrollDOM;
    if (!scrollDOM) {
      return lineNumber;
    }

    const viewport = scrollDOM.getBoundingClientRect();
    if (viewport.width === 0 || viewport.height === 0) {
      return lineNumber;
    }

    if (typeof view.coordsAtPos === "function") {
      const coords = view.coordsAtPos(selection.head);
      if (coords && coords.top >= viewport.top && coords.bottom <= viewport.bottom) {
        return lineNumber;
      }
    }

    if (typeof view.posAtCoords === "function") {
      const topPos = view.posAtCoords({ x: viewport.left + 40, y: viewport.top + 8 });
      if (topPos !== null && topPos !== undefined) {
        return view.state.doc.lineAt(topPos).number - 1;
      }
    }

    return lineNumber;
  } catch {
    return null;
  }
}

function setupPane() {
  const pane = findPane();
  if (pane === null) {
    observeBody();
    return;
  }

  previewPane = pane;
  applyThemeToPane(pane);
  syncSurface();

  if (pane.dataset.peBound !== "true") {
    pane.dataset.peBound = "true";
    pane.addEventListener("click", handleClick);
    new MutationObserver(syncSurface).observe(pane, {
      attributes: true,
      attributeFilter: ["class", "style", "aria-hidden"],
    });
  }

  observePane(pane);
  scheduleDecorate(0);
}

function observeBody() {
  if (bodyObserver !== null) {
    return;
  }

  bodyObserver = new MutationObserver(() => {
    if (findPane() !== null) {
      bodyObserver.disconnect();
      bodyObserver = null;
      setupPane();
    }
  });

  bodyObserver.observe(document.body, { childList: true, subtree: true });
}

function observePane(pane) {
  if (paneObserver !== null) {
    paneObserver.disconnect();
  }

  paneObserver = new MutationObserver(() => {
    if (pane.querySelector("." + MARKER_CLASS) !== null) {
      return;
    }
    scheduleDecorate(30);
  });

  paneObserver.observe(pane, { childList: true, subtree: true });
}

function scheduleDecorate(delay) {
  clearTimeout(decorateTimer);
  decorateTimer = setTimeout(() => {
    decorate().catch((error) => {
      console.error("[Preview and Export]", error);
    });
  }, delay);
}

async function decorate() {
  if (decorating) {
    return;
  }

  const pane = previewPane || findPane();
  if (pane === null || pane.querySelector("." + MARKER_CLASS) !== null) {
    return;
  }

  decorating = true;
  try {
    applyThemeToPane(pane);
    decorateHeadings(pane);
    if (settings.listFolding !== false) {
      decorateLists(pane);
    }

    const marker = document.createElement("span");
    marker.className = MARKER_CLASS;
    marker.hidden = true;
    pane.appendChild(marker);

    syncSurface();

    if (pendingPreviewLine !== null) {
      clearTimeout(previewScrollTimer);
      previewScrollTimer = null;
      applyPendingPreviewScroll(pane, 0);
    }

    if (settings.debug === true) {
      writeDebug(pane);
    }
  } finally {
    decorating = false;
  }
}

function decorateHeadings(pane) {
  const headings = getTopLevelHeadings(pane);
  const headingKeys = createHeadingKeys(headings);
  const serial = ++decorateSerial;
  const records = headings.map((heading, index) => ({
    heading,
    index,
    level: headingLevel(heading),
    key: headingKeys[index],
  }));

  // Walk backwards so wrapping a deeper section never invalidates earlier siblings.
  for (let i = records.length - 1; i >= 0; i -= 1) {
    const { heading, index, level, key } = records[i];
    const content = [];
    let node = heading.nextElementSibling;

    while (node !== null) {
      if (isHeading(node) && headingLevel(node) <= level) {
        break;
      }
      content.push(node);
      node = node.nextElementSibling;
    }

    const button = createFoldButton("heading");
    button.dataset.foldKey = key;
    heading.prepend(button);

    if (content.length === 0) {
      button.disabled = true;
      button.setAttribute("aria-label", "No content to fold");
      continue;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "pe-section-content";
    wrapper.id = "pe-section-" + serial + "-" + index;
    heading.after(wrapper);
    content.forEach((element) => wrapper.appendChild(element));

    button.dataset.foldSection = wrapper.id;
    button.setAttribute("aria-controls", wrapper.id);

    if (!headingState.has(key)) {
      headingState.set(key, false);
    }
    applyHeadingState(button, wrapper, headingState.get(key));
  }
}

function getTopLevelHeadings(pane) {
  return [...pane.querySelectorAll(":scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6")];
}

function createHeadingKeys(headings) {
  const seen = new Map();
  return headings.map((heading) => {
    if (heading.id) {
      return "h:" + heading.id;
    }

    const label = headingLabel(heading);
    const base = "h:" + headingLevel(heading) + ":" + label;
    const count = (seen.get(base) || 0) + 1;
    seen.set(base, count);
    return base + "#" + count;
  });
}

function getHeadingFoldEntries(pane) {
  const entries = [];
  for (const heading of pane.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const button = heading.querySelector(":scope > .pe-heading-fold");
    if (button === null || !button.dataset.foldSection) {
      continue;
    }
    const wrapper = document.getElementById(button.dataset.foldSection);
    if (wrapper === null) {
      continue;
    }
    entries.push({
      level: headingLevel(heading),
      button,
      wrapper,
      key: button.dataset.foldKey,
    });
  }
  return entries;
}

function isElementVisible(element) {
  if (element === null || !element.isConnected) {
    return false;
  }
  const style = getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") {
    return false;
  }
  return element.getClientRects().length > 0;
}

function visiblePreviewPane() {
  const pane = previewPane && previewPane.isConnected ? previewPane : findPane();
  return pane !== null && isElementVisible(pane) ? pane : null;
}

function visibleEditorView() {
  if (cmFold === null) {
    return null;
  }
  try {
    const view = MarkEdit.editorView;
    if (view && view.state && view.dispatch && isElementVisible(view.dom)) {
      return view;
    }
  } catch {
    // No editor in this host.
  }
  return null;
}

function activeFoldTarget() {
  const pane = visiblePreviewPane();
  if (pane !== null) {
    return { kind: "preview", pane };
  }
  const view = visibleEditorView();
  if (view !== null) {
    return { kind: "editor", view };
  }
  return null;
}

function headingFoldState(mode) {
  const target = activeFoldTarget();
  if (target === null) {
    return { isEnabled: false };
  }
  if (target.kind === "preview") {
    return previewHeadingFoldState(target.pane, mode);
  }
  return editorHeadingFoldState(target.view, mode);
}

function applyHeadingFold(mode) {
  const target = activeFoldTarget();
  if (target === null) {
    return;
  }
  if (target.kind === "preview") {
    applyPreviewHeadingFold(target.pane, mode);
  } else {
    applyEditorHeadingFold(target.view, mode);
  }
}

function sectionEffectivelyHidden(wrapper) {
  return wrapper.closest(".pe-section-content[hidden]") !== null;
}

function previewHeadingFoldState(pane, mode) {
  const entries = getHeadingFoldEntries(pane);
  if (entries.length === 0) {
    return { isEnabled: false };
  }

  let isSelected = false;
  if (mode === 0) {
    isSelected = entries.every((entry) => sectionEffectivelyHidden(entry.wrapper));
  } else if (mode === -1) {
    isSelected = entries.every((entry) => !sectionEffectivelyHidden(entry.wrapper));
  } else {
    const target = entries.filter((entry) => entry.level >= mode);
    if (target.length === 0) {
      return { isEnabled: false };
    }
    isSelected = target.every((entry) => sectionEffectivelyHidden(entry.wrapper))
      && entries.filter((entry) => entry.level < mode)
        .every((entry) => !sectionEffectivelyHidden(entry.wrapper));
  }

  return { isEnabled: true, isSelected };
}

function applyPreviewHeadingFold(pane, mode) {
  const entries = getHeadingFoldEntries(pane);
  entries.forEach(({ level, button, wrapper, key }) => {
    const collapsed = mode === 0 ? true : mode === -1 ? false : level >= mode;
    applyHeadingState(button, wrapper, collapsed);
    if (key) {
      headingState.set(key, collapsed);
    }
  });
}

function editorHeadingLevel(name) {
  const match = /^(?:ATX|Setext)Heading([1-6])$/.exec(name);
  return match === null ? null : Number(match[1]);
}

function getEditorFoldSnapshot(view) {
  if (cmFold === null) {
    return null;
  }
  if (editorSnapshot !== null
    && editorSnapshotState === view.state
    && editorSnapshotView === view) {
    return editorSnapshot;
  }

  let entries = [];
  const folded = new Map();
  try {
    const state = view.state;
    if (!state.field(cmFold.foldState, false)) {
      return null;
    }

    const tree = cmFold.ensureSyntaxTree
      ? cmFold.ensureSyntaxTree(state, state.doc.length, 250) || cmFold.syntaxTree(state)
      : cmFold.syntaxTree(state);
    const seen = new Set();
    tree.iterate({
      enter(node) {
        const level = editorHeadingLevel(node.name);
        if (level === null) {
          return;
        }
        const line = state.doc.lineAt(node.from);
        const fold = cmFold.foldable(state, line.from, line.to);
        if (fold === null || fold.to <= fold.from || seen.has(fold.from)) {
          return;
        }
        seen.add(fold.from);
        entries.push({ level, lineFrom: line.from, lineTo: line.to, fold });
      },
    });
    entries.sort((a, b) => a.fold.from - b.fold.from);

    const foldedSet = cmFold.foldedRanges(state);
    if (foldedSet) {
      foldedSet.between(0, state.doc.length, (from, to) => {
        folded.set(from, to);
      });
    }
  } catch (error) {
    console.debug("[Preview and Export] source fold scan failed", error);
    entries = [];
  }

  editorSnapshotState = view.state;
  editorSnapshotView = view;
  editorSnapshot = { entries, folded };
  return editorSnapshot;
}

function desiredEditorFolds(entries, mode) {
  if (mode === -1) {
    return [];
  }
  // "Fold All" folds every heading level (nested folds), so unfolding one level
  // reveals the next level still collapsed. Hx does the same for Hx and deeper.
  if (mode === 0) {
    return entries;
  }
  return entries.filter((entry) => entry.level >= mode);
}

function editorHeadingFoldState(view, mode) {
  const snapshot = getEditorFoldSnapshot(view);
  if (snapshot === null || snapshot.entries.length === 0) {
    return { isEnabled: false };
  }
  if (mode > 0 && !snapshot.entries.some((entry) => entry.level >= mode)) {
    return { isEnabled: false };
  }

  const headingStarts = new Set(snapshot.entries.map((entry) => entry.fold.from));
  const current = new Set(
    [...snapshot.folded.keys()].filter((from) => headingStarts.has(from))
  );
  const desired = new Set(
    desiredEditorFolds(snapshot.entries, mode).map((entry) => entry.fold.from)
  );
  const isSelected = current.size === desired.size
    && [...current].every((from) => desired.has(from));
  return { isEnabled: true, isSelected };
}

function applyEditorHeadingFold(view, mode) {
  const snapshot = getEditorFoldSnapshot(view);
  if (snapshot === null || snapshot.entries.length === 0) {
    return;
  }

  const desired = new Map(
    desiredEditorFolds(snapshot.entries, mode).map((entry) => [entry.fold.from, entry.fold])
  );
  const headingStarts = new Set(snapshot.entries.map((entry) => entry.fold.from));
  const effects = [];

  for (const [from, to] of snapshot.folded) {
    if (!headingStarts.has(from)) {
      continue;
    }
    const wanted = desired.get(from);
    if (wanted === undefined || wanted.to !== to) {
      effects.push(cmFold.unfoldEffect.of({ from, to }));
    }
  }

  for (const [from, fold] of desired) {
    if (snapshot.folded.get(from) !== fold.to) {
      effects.push(cmFold.foldEffect.of(fold));
    }
  }

  if (effects.length > 0) {
    view.dispatch({ effects });
  }
}

function headingLabel(heading) {
  const clone = heading.cloneNode(true);
  clone.querySelectorAll(".anchor, .header-anchor, .pe-heading-fold").forEach((node) => node.remove());
  return clone.textContent.trim().replace(/\s+/g, " ");
}

function decorateLists(pane) {
  const items = [...pane.querySelectorAll("li")];
  const seen = new Map();

  items.forEach((item) => {
    const nested = item.querySelector(":scope > ul");
    if (nested === null) {
      return;
    }

    nested.classList.add("pe-nested-list");
    const key = createListKey(item, seen);
    const button = createFoldButton("list");
    button.dataset.foldKey = key;
    item.prepend(button);

    if (!listState.has(key)) {
      listState.set(key, false);
    }
    applyListState(item, button, listState.get(key));
  });
}

function createListKey(item, seen) {
  const clone = item.cloneNode(true);
  clone.querySelectorAll(":scope > ul, .pe-list-fold").forEach((node) => node.remove());
  const label = clone.textContent.trim().replace(/\s+/g, " ").slice(0, 80);
  const count = (seen.get(label) || 0) + 1;
  seen.set(label, count);
  return "l:" + label + "#" + count;
}

function createFoldButton(kind) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pe-fold pe-" + kind + "-fold";
  button.setAttribute("aria-expanded", "true");
  button.setAttribute("aria-label", kind === "heading" ? "Collapse section" : "Collapse list");
  return button;
}

function applyHeadingState(button, wrapper, collapsed) {
  wrapper.hidden = collapsed;
  button.setAttribute("aria-expanded", String(!collapsed));
  button.setAttribute("aria-label", collapsed ? "Expand section" : "Collapse section");
}

function applyListState(item, button, collapsed) {
  item.classList.toggle("is-collapsed", collapsed);
  button.setAttribute("aria-expanded", String(!collapsed));
  button.setAttribute("aria-label", collapsed ? "Expand list" : "Collapse list");
}

function resetDecorations(pane) {
  pane.querySelectorAll("." + MARKER_CLASS).forEach((node) => node.remove());
  pane.querySelectorAll(".pe-fold").forEach((node) => node.remove());

  pane.querySelectorAll(".pe-section-content").forEach((wrapper) => {
    const parent = wrapper.parentNode;
    if (parent === null) {
      return;
    }
    while (wrapper.firstChild !== null) {
      parent.insertBefore(wrapper.firstChild, wrapper);
    }
    wrapper.remove();
  });

  pane.querySelectorAll("ul.pe-nested-list").forEach((node) => {
    node.classList.remove("pe-nested-list");
  });
  pane.querySelectorAll("li.is-collapsed").forEach((node) => {
    node.classList.remove("is-collapsed");
  });
}

function handleClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }

  const button = event.target.closest(".pe-fold");
  if (button === null || button.disabled) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  if (button.classList.contains("pe-heading-fold")) {
    const heading = button.closest("h1, h2, h3, h4, h5, h6");
    const section = button.dataset.foldSection
      ? document.getElementById(button.dataset.foldSection)
      : null;

    if (heading === null || section === null) {
      return;
    }

    const collapsed = !section.hidden;
    section.hidden = collapsed;
    button.setAttribute("aria-expanded", String(!collapsed));
    button.setAttribute("aria-label", collapsed ? "Expand section" : "Collapse section");
    headingState.set(button.dataset.foldKey, collapsed);
  } else {
    const item = button.closest("li");
    if (item === null) {
      return;
    }

    const collapsed = !item.classList.contains("is-collapsed");
    item.classList.toggle("is-collapsed", collapsed);
    button.setAttribute("aria-expanded", String(!collapsed));
    button.setAttribute("aria-label", collapsed ? "Expand list" : "Collapse list");
    listState.set(button.dataset.foldKey, collapsed);
  }
}

function isHeading(node) {
  return node instanceof Element && /^H[1-6]$/.test(node.tagName);
}

function headingLevel(heading) {
  return Number(heading.tagName.slice(1));
}

async function writeDebug(pane) {
  try {
    const base = getDocumentsPath();
    if (base === undefined || typeof MarkEdit.createFile !== "function") {
      return;
    }

    const h1 = pane.querySelector("h1");
    const h1Style = h1 ? getComputedStyle(h1) : null;
    const paneStyle = getComputedStyle(pane);
    const fonts = document.getElementById(FONTS_ID);

    const data = {
      plugin: "markedit-preview-and-export",
      version: VERSION,
      theme: currentTheme,
      tone: currentTheme === NO_THEME ? null : currentTone(),
      themes: THEMES.map((theme) => theme.id),
      fontsHref: fonts ? fonts.getAttribute("href") : null,
      previewMode: pane.classList.contains("overlay") ? "preview" : "other",
      surface: document.body.getAttribute(SURFACE_ATTR),
      pane: {
        position: paneStyle.position,
        display: paneStyle.display,
        inset: paneStyle.inset,
        background: paneStyle.backgroundColor,
        color: paneStyle.color,
        fontFamily: paneStyle.fontFamily,
        fontSize: paneStyle.fontSize,
        lineHeight: paneStyle.lineHeight,
        padding: paneStyle.padding,
        dataTheme: pane.getAttribute(THEME_ATTR),
      },
      headingCount: pane.querySelectorAll("h1, h2, h3, h4, h5, h6").length,
      sectionCount: pane.querySelectorAll(".pe-section-content").length,
      listFoldCount: pane.querySelectorAll("li > .pe-list-fold").length,
      headingFoldCount: pane.querySelectorAll(":is(h1, h2, h3, h4, h5, h6) > .pe-heading-fold").length,
      collapsedLists: pane.querySelectorAll("li.is-collapsed").length,
      h1: h1Style ? {
        fontFamily: h1Style.fontFamily,
        fontSize: h1Style.fontSize,
        color: h1Style.color,
        borderBottom: h1Style.borderBottomWidth,
      } : null,
      headingState: [...headingState.entries()],
      listState: [...listState.entries()],
    };

    const path = base.replace(/\/$/, "") + "/debug/preview-and-export-debug.json";
    await MarkEdit.createFile({
      path,
      string: JSON.stringify(data, null, 2),
      overwrites: true,
    });
  } catch (error) {
    console.error("[Preview and Export] debug write failed", error);
  }
}

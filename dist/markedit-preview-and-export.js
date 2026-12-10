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

const CSS = `
/* ==========================================================================
   MarkEdit Preview and Export — theme CSS
   All rules are scoped to .markdown-body[data-pe-theme="..."], so the
   "Default (no theme)" option, which removes that attribute, hands the preview
   back to MarkEdit-preview's GitHub base untouched.

   Structure
     1. Behavior shared by every theme (sticky headers, folding, surface)
     2. Tone-driven palettes (code tokens, mermaid, dark-theme printing)
     3. The theme engine: one set of element rules driven by --t-* variables
     4. Themes: each sets variables, then adds its few distinctive rules
     5. Fenced-code tokens and mermaid repainting (read the tone palettes)

   Theme sources
     - Atlas … Terminal: recreated from the published specifications of the
       twenty markdown.style themes (https://markdown.style/themes,
       Apache-2.0): fonts, colours, base size, line height, measure and the
       distinctive details each theme page describes.
     - Markdown CSS: after simonlc/Markdown-CSS
       (https://github.com/simonlc/Markdown-CSS, Unlicense).
   ========================================================================== */

/* ---------- 1. shared behavior ---------- */
/* Important: never set position/display/min-height on .markdown-body itself.
   MarkEdit-preview implements overlay mode with
   .markdown-body.overlay { position: absolute; inset: 0; display: block; z-index: 10000; }
   Overriding position there breaks preview switching and leaves the editor visible. */
.markdown-body[data-pe-theme] {
  box-sizing: border-box;
}

.markdown-body[data-pe-theme] li.is-collapsed > :is(ul, ol) {
  display: none;
}

/* Sticky table headers (behavior, not theming). Keyed on its own attribute so
   long tables keep their header row even in the "Default (no theme)" mode and
   under someone else's theme. :where() keeps the specificity down to the
   attribute alone, so every theme's own header rule still wins on colors. */
.markdown-body[data-pe-table-sticky] :where(thead th) {
  position: sticky;
  /* Negative of the scrolling pane's padding-top, written by the plugin; 0 in
     exported files, where the document scrolls instead of the pane. */
  top: var(--pe-sticky-top, 0px);
  z-index: 3;
  /* Same fallback chain GitHub's own stylesheet uses: canvas follows the
     current color-scheme, so a stuck header stays opaque in either appearance. */
  background-color: var(--bgColor-muted, var(--color-bg-subtle, canvas));
  box-shadow: inset 0 -1px 0 var(--borderColor-default, var(--color-border-default, ButtonBorder));
}

/* GitHub base turns every table into its own scroll container
   (display:block + width:fit-content + overflow:auto). A sticky cell then
   sticks to that container, so the normal table box has to come back first.
   Trade-off: a very wide table widens the page instead of getting its own
   horizontal scrollbar; "stickyTableHeader": false restores GitHub's behavior. */
.markdown-body[data-pe-table-sticky] :where(table) {
  display: table;
  width: auto;
  max-width: 100%;
  overflow: visible;
}

/* The stuck header draws its divider with the inset shadow above, so the real
   border between header and first row has to go, or the two read as a double
   line. !important because themes restate the full "border" shorthand. */
.markdown-body[data-pe-table-sticky] :where(thead th) {
  border-bottom: 0 !important;
}

.markdown-body[data-pe-table-sticky] :where(tbody tr:first-child > td) {
  border-top: 0 !important;
}

/* Heading sections are foldable in every theme. The section wrapper is
   layout-neutral while expanded. */
.markdown-body[data-pe-theme] .pe-section-content {
  display: contents;
}

.markdown-body[data-pe-theme] .pe-section-content[hidden] {
  display: none;
}

/* Fold triangles (headings and lists): hidden until the row is hovered or
   focused. The button's ::after halo reaches back to the text, so the row
   stays hovered while the pointer travels to the triangle. */
.markdown-body[data-pe-theme] .pe-fold {
  position: absolute;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--t-muted);
  font-size: inherit;
  line-height: 1;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: color 0.15s ease, opacity 0.15s ease;
}

.markdown-body[data-pe-theme] .pe-fold::before {
  content: "";
  width: 0;
  height: 0;
  border-top: 4.5px solid transparent;
  border-bottom: 4.5px solid transparent;
  border-left: 6px solid currentColor;
  transform-origin: 35% 50%;
}

.markdown-body[data-pe-theme] .pe-fold::after {
  content: "";
  position: absolute;
  inset: -8px -16px -8px -8px;
}

.markdown-body[data-pe-theme] .pe-fold[aria-expanded="true"]::before {
  transform: rotate(90deg);
}

.markdown-body[data-pe-theme] .pe-fold:hover {
  color: var(--t-accent);
}

.markdown-body[data-pe-theme] :is(h1, h2, h3, h4, h5, h6) > .pe-heading-fold {
  top: calc(var(--t-heading-lh) * 0.5em - 7px);
  left: -22px;
}

.markdown-body[data-pe-theme] li > .pe-list-fold {
  top: calc(var(--t-lh) * 0.5em - 7px);
  left: -2.3em;
}

.markdown-body[data-pe-theme] ol > li > .pe-list-fold {
  left: -2.9em;
}

.markdown-body[data-pe-theme] :is(h1, h2, h3, h4, h5, h6):hover > .pe-heading-fold:not(:disabled),
.markdown-body[data-pe-theme] :is(h1, h2, h3, h4, h5, h6):focus-within > .pe-heading-fold:not(:disabled),
.markdown-body[data-pe-theme] li:hover:not(:has(li:hover)) > .pe-list-fold,
.markdown-body[data-pe-theme] li:focus-within > .pe-list-fold,
.markdown-body[data-pe-theme] .pe-fold:focus-visible {
  opacity: 1;
  pointer-events: auto;
}

.markdown-body[data-pe-theme] .pe-fold:disabled {
  opacity: 0;
  pointer-events: none;
}

@media (hover: none) {
  .markdown-body[data-pe-theme] .pe-fold:not(:disabled) {
    opacity: 1;
    pointer-events: auto;
  }
}

/* Page / overscroll surface, only while the overlay preview is active. The
   plugin writes the tone as the attribute value and the theme background as
   --pe-surface-bg on <html>. */
html[data-pe-surface],
body[data-pe-surface] {
  background: var(--pe-surface-bg, canvas) !important;
}

html[data-pe-surface="dark"],
body[data-pe-surface="dark"] {
  color-scheme: dark;
}

/* ---------- 2. tone-driven palettes ---------- */
/* The resolved tone is written to .markdown-body[data-pe-tone]. Light
   is the fallback; dark overrides it; a theme can override either afterwards. */
.markdown-body[data-pe-theme] {
  --code-fg: #24292e;
  --code-keyword: #d73a49;
  --code-entity: #6f42c1;
  --code-constant: #005cc5;
  --code-string: #032f62;
  --code-symbol: #e36209;
  --code-comment: #6a737d;
  --code-tag: #22863a;
  --code-section: #005cc5;
  --code-bullet: #735c0f;
  --code-addition: #22863a;
  --code-addition-bg: #f0fff4;
  --code-deletion: #b31d28;
  --code-deletion-bg: #ffeef2;
  --mermaid-text: #24292e;
  --mermaid-panel: #ffffff;
  --mermaid-panel-strong: #f6f8fa;
  --mermaid-border: #d0d7de;
  --mermaid-line: #57606a;
  --mermaid-accent: #0969da;
  --mermaid-cluster: rgba(9, 105, 218, 0.05);
  --mermaid-note-bg: #fff5ad;
  --mermaid-note-border: #f0d85a;
  --mermaid-note-text: #333333;
}

.markdown-body[data-pe-tone="dark"] {
  --code-fg: #c9d1d9;
  --code-keyword: #ff7b72;
  --code-entity: #d2a8ff;
  --code-constant: #79c0ff;
  --code-string: #a5d6ff;
  --code-symbol: #ffa657;
  --code-comment: #8b949e;
  --code-tag: #7ee787;
  --code-section: #79c0ff;
  --code-bullet: #ffa657;
  --code-addition: #aff5b4;
  --code-addition-bg: rgba(63, 185, 80, 0.15);
  --code-deletion: #ffd8d3;
  --code-deletion-bg: rgba(248, 81, 73, 0.15);
  /* Dark diagrams are painted from the theme's own colors. */
  --mermaid-text: var(--t-text);
  --mermaid-panel: var(--t-bg);
  --mermaid-panel-strong: var(--t-code-bg);
  --mermaid-border: var(--t-border-strong);
  --mermaid-line: var(--t-muted);
  --mermaid-accent: var(--t-accent);
  --mermaid-cluster: color-mix(in srgb, var(--t-accent) 8%, transparent);
  --mermaid-note-bg: color-mix(in srgb, var(--t-accent) 14%, transparent);
  --mermaid-note-border: color-mix(in srgb, var(--t-accent) 40%, transparent);
  --mermaid-note-text: var(--t-accent);
}

/* ---------- 3. theme engine ---------- */
.markdown-body[data-pe-theme] {
  /* Defaults; every theme overrides most of these. */
  --t-bg: #ffffff;
  --t-text: #1f2328;
  --t-heading: var(--t-text);
  --t-accent: #0969da;
  --t-link: var(--t-accent);
  --t-code-bg: #f6f8fa;
  --t-code-fg: var(--t-text);
  --t-muted: color-mix(in srgb, var(--t-text) 62%, var(--t-bg));
  --t-border: color-mix(in srgb, var(--t-text) 16%, var(--t-bg));
  --t-border-strong: color-mix(in srgb, var(--t-text) 34%, var(--t-bg));
  --t-font-body: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
  --t-font-heading: var(--t-font-body);
  --t-font-code: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  --t-size: 16px;
  --t-lh: 1.6;
  --t-measure: 42em;
  --t-radius: 4px;
  --t-heading-weight: 700;
  --t-heading-lh: 1.25;
  --t-table-head-bg: var(--t-code-bg);
  --t-table-head-fg: var(--t-heading);
  --t-zebra: transparent;
  --t-quote-border: var(--t-border-strong);
  --t-quote-fg: var(--t-muted);
  --t-quote-bg: transparent;

  /* Point GitHub's own variables at the theme, so anything the engine does not
     restyle (footnotes, alerts, kbd, details) still follows the theme. */
  --fgColor-default: var(--t-text);
  --fgColor-muted: var(--t-muted);
  --fgColor-accent: var(--t-link);
  --bgColor-default: var(--t-bg);
  --bgColor-muted: var(--t-code-bg);
  --bgColor-neutral-muted: var(--t-code-bg);
  --borderColor-default: var(--t-border);
  --borderColor-muted: var(--t-border);
  --color-fg-default: var(--t-text);
  --color-fg-muted: var(--t-muted);
  --color-accent-fg: var(--t-link);
  --color-canvas-default: var(--t-bg);
  --color-canvas-subtle: var(--t-code-bg);
  --color-border-default: var(--t-border);
  --color-border-muted: var(--t-border);

  padding: 40px 40px 72px !important;
  background: var(--t-bg);
  color: var(--t-text);
  font-family: var(--t-font-body);
  font-size: var(--t-size);
  line-height: var(--t-lh);
  -webkit-font-smoothing: antialiased;
}

/* The measure: top-level blocks are capped and centred. This works in both
   overlay and side-by-side preview, unlike percentage padding on the pane.
   Folded-section wrappers are display:contents, so their children count as
   top-level too. */
.markdown-body[data-pe-theme] > *,
.markdown-body[data-pe-theme] .pe-section-content > * {
  max-width: var(--t-measure);
  margin-inline: auto;
}

.markdown-body[data-pe-theme] ::selection {
  background: color-mix(in srgb, var(--t-accent) 28%, transparent);
}

.markdown-body[data-pe-theme] p {
  margin-block: 0 1em;
}

.markdown-body[data-pe-theme] :is(h1, h2, h3, h4, h5, h6) {
  position: relative;
  margin-block: 1.6em 0.6em;
  padding-bottom: 0;
  border-bottom: 0;
  color: var(--t-heading);
  font-family: var(--t-font-heading);
  font-weight: var(--t-heading-weight);
  line-height: var(--t-heading-lh);
}

.markdown-body[data-pe-theme] h1 { font-size: 2.1em; margin-top: 0; }
.markdown-body[data-pe-theme] h2 { font-size: 1.5em; }
.markdown-body[data-pe-theme] h3 { font-size: 1.25em; }
.markdown-body[data-pe-theme] h4 { font-size: 1.08em; }
.markdown-body[data-pe-theme] h5 { font-size: 1em; }
.markdown-body[data-pe-theme] h6 { font-size: 0.9em; color: var(--t-muted); }

.markdown-body[data-pe-theme] a {
  color: var(--t-link);
  text-decoration: none;
  text-underline-offset: 0.15em;
}

.markdown-body[data-pe-theme] a:hover {
  text-decoration: underline;
}

.markdown-body[data-pe-theme] :is(strong, b) {
  font-weight: 700;
}

.markdown-body[data-pe-theme] del {
  color: var(--t-muted);
}

.markdown-body[data-pe-theme] mark {
  padding: 0 0.15em;
  background: color-mix(in srgb, var(--t-accent) 26%, transparent);
  color: inherit;
}

.markdown-body[data-pe-theme] code {
  padding: 0.15em 0.35em;
  border-radius: var(--t-radius);
  background: var(--t-code-bg);
  color: var(--t-code-fg);
  font-family: var(--t-font-code);
  font-size: 0.86em;
}

.markdown-body[data-pe-theme] kbd {
  padding: 0.1em 0.4em;
  border: 1px solid var(--t-border-strong);
  border-radius: var(--t-radius);
  background: var(--t-code-bg);
  box-shadow: inset 0 -1px 0 var(--t-border-strong);
  color: var(--t-text);
  font-family: var(--t-font-code);
  font-size: 0.8em;
}

.markdown-body[data-pe-theme] pre {
  margin-block: 0 1.2em;
  padding: 14px 16px;
  overflow: auto;
  border: 0;
  border-radius: var(--t-radius);
  background: var(--t-code-bg);
  font-size: 0.86em;
  line-height: 1.55;
}

.markdown-body[data-pe-theme] pre code {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  font-size: inherit;
}

.markdown-body[data-pe-theme] blockquote {
  margin-block: 0 1.2em;
  padding: 0.1em 0 0.1em 1em;
  border-left: 3px solid var(--t-quote-border);
  background: var(--t-quote-bg);
  color: var(--t-quote-fg);
}

.markdown-body[data-pe-theme] blockquote > :last-child {
  margin-bottom: 0;
}

.markdown-body[data-pe-theme] :is(ul, ol) {
  margin-block: 0 1em;
  padding-left: 1.6em;
}

.markdown-body[data-pe-theme] :is(ul, ol) :is(ul, ol) {
  margin-block: 0.25em 0;
}

.markdown-body[data-pe-theme] li {
  position: relative;
}

.markdown-body[data-pe-theme] li + li {
  margin-top: 0.25em;
}

.markdown-body[data-pe-theme] li::marker {
  color: var(--t-muted);
}

.markdown-body[data-pe-theme] .task-list-item-checkbox {
  accent-color: var(--t-accent);
}

.markdown-body[data-pe-theme] hr {
  height: 0;
  margin-block: 2em;
  overflow: visible;
  border: 0;
  border-top: 1px solid var(--t-border);
  background: none;
}

.markdown-body[data-pe-theme] img {
  background: transparent;
}

.markdown-body[data-pe-theme] table {
  display: table;
  width: 100%;
  margin-block: 0 1.4em;
  border-collapse: collapse;
  border-spacing: 0;
  font-size: 0.94em;
  line-height: 1.5;
}

.markdown-body[data-pe-theme] table tr:nth-child(n) {
  border-top: 0;
  background-color: transparent;
}

.markdown-body[data-pe-theme] :is(th, td) {
  padding: 0.5em 0.75em;
  border: 1px solid var(--t-border);
  vertical-align: top;
}

.markdown-body[data-pe-theme] th {
  background-color: var(--t-table-head-bg);
  color: var(--t-table-head-fg);
  font-weight: 600;
}

.markdown-body[data-pe-theme] th:not([align]):not([style*="text-align"]) {
  text-align: left;
}

.markdown-body[data-pe-theme] tbody tr:nth-child(even) > td {
  background-color: var(--t-zebra);
}

.markdown-body[data-pe-theme] details summary {
  cursor: pointer;
}

.markdown-body[data-pe-theme] :is(.footnotes, section.footnotes) {
  border-top: 1px solid var(--t-border);
  color: var(--t-muted);
  font-size: 0.86em;
}

/* ---------- 4. themes ---------- */

/* Atlas — navy headings, teal links, ruled report tables */
.markdown-body[data-pe-theme="atlas"] {
  --t-bg: #ffffff;
  --t-text: #1f2933;
  --t-heading: #102a43;
  --t-accent: #0b6e99;
  --t-link: #0b6e99;
  --t-code-bg: #f0f4f8;
  --t-border: #d9e2ec;
  --t-font-body: "Public Sans", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-measure: 44em;
  --t-table-head-bg: #102a43;
  --t-table-head-fg: #ffffff;
}
.markdown-body[data-pe-theme="atlas"] h1 { padding-bottom: 0.3em; border-bottom: 3px solid #102a43; }
.markdown-body[data-pe-theme="atlas"] h2 { padding-top: 0.9em; border-top: 1px solid #bcccdc; }
.markdown-body[data-pe-theme="atlas"] :is(th, td) { border-width: 0 0 1px; }

/* Meridian — Manrope with deep green headings on warm white */
.markdown-body[data-pe-theme="meridian"] {
  --t-bg: #fdfcfa;
  --t-text: #2a2a2a;
  --t-heading: #163a2f;
  --t-accent: #1d6b4f;
  --t-link: #1d6b4f;
  --t-code-bg: #f2f0ea;
  --t-font-body: "Manrope", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-lh: 1.65;
}
.markdown-body[data-pe-theme="meridian"] h1 { font-weight: 800; letter-spacing: -0.025em; line-height: 1.12; }
.markdown-body[data-pe-theme="meridian"] h2 { color: #1d6b4f; }

/* Signal — black text, one orange accent, bar beside the title */
.markdown-body[data-pe-theme="signal"] {
  --t-bg: #ffffff;
  --t-text: #141414;
  --t-heading: #141414;
  --t-accent: #e8590c;
  --t-link: #b34700;
  --t-code-bg: #f5f5f5;
  --t-font-body: "DM Sans", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-table-head-bg: #fdecdf;
  --t-quote-border: #e8590c;
}
.markdown-body[data-pe-theme="signal"] h1 { padding-left: 0.45em; border-left: 6px solid #e8590c; }
.markdown-body[data-pe-theme="signal"] h2::after {
  content: "";
  display: block;
  width: 2.2em;
  height: 3px;
  margin-top: 0.3em;
  background: #e8590c;
}

/* Handbook — documentation site look with violet links */
.markdown-body[data-pe-theme="handbook"] {
  --t-bg: #ffffff;
  --t-text: #24292f;
  --t-heading: #1b1f24;
  --t-accent: #5b3fd1;
  --t-link: #5b3fd1;
  --t-code-bg: #f6f7f9;
  --t-border: #e1e4e8;
  --t-font-body: "IBM Plex Sans", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-font-code: "IBM Plex Mono", ui-monospace, Menlo, monospace;
  --t-lh: 1.65;
  --t-measure: 46em;
  --t-radius: 4px;
}
.markdown-body[data-pe-theme="handbook"] h2 { padding-bottom: 0.3em; border-bottom: 1px solid #e1e4e8; }
.markdown-body[data-pe-theme="handbook"] pre { border-left: 3px solid #5b3fd1; border-radius: 0 4px 4px 0; }
.markdown-body[data-pe-theme="handbook"] :not(pre) > code { border: 1px solid #e1e4e8; }

/* Mono — everything monospace, plain and precise */
.markdown-body[data-pe-theme="mono"] {
  --t-bg: #fcfcfc;
  --t-text: #222222;
  --t-heading: #111111;
  --t-accent: #0b6e4f;
  --t-link: #0b6e4f;
  --t-code-bg: #f0f0f0;
  --t-font-body: "IBM Plex Mono", ui-monospace, Menlo, monospace;
  --t-font-code: "IBM Plex Mono", ui-monospace, Menlo, monospace;
  --t-size: 15px;
  --t-lh: 1.7;
  --t-measure: 48em;
  --t-radius: 0;
  --t-heading-weight: 600;
}
.markdown-body[data-pe-theme="mono"] :is(h1, h2, h3, h4, h5, h6) { letter-spacing: 0.04em; text-transform: uppercase; }
.markdown-body[data-pe-theme="mono"] h1 { font-size: 1.6em; }
.markdown-body[data-pe-theme="mono"] h2 { font-size: 1.25em; }
.markdown-body[data-pe-theme="mono"] h3 { font-size: 1.05em; }
.markdown-body[data-pe-theme="mono"] code { font-size: 0.95em; }

/* Repo — the look of a README on a code host */
.markdown-body[data-pe-theme="repo"] {
  --t-bg: #ffffff;
  --t-text: #1f2328;
  --t-heading: #1f2328;
  --t-accent: #d1d9e0;
  --t-link: #0969da;
  --t-code-bg: #f6f8fa;
  --t-muted: #59636e;
  --t-border: #d1d9e0;
  --t-font-code: "JetBrains Mono", ui-monospace, Menlo, monospace;
  --t-lh: 1.5;
  --t-measure: 46em;
  --t-radius: 6px;
  --t-heading-weight: 600;
  --t-zebra: #f6f8fa;
  --t-table-head-bg: #ffffff;
  --t-quote-border: #d1d9e0;
}
.markdown-body[data-pe-theme="repo"] :is(h1, h2) { padding-bottom: 0.3em; border-bottom: 1px solid #d1d9e0; }
.markdown-body[data-pe-theme="repo"] h1 { font-size: 2em; }
.markdown-body[data-pe-theme="repo"] blockquote { border-left-width: 0.25em; }
.markdown-body[data-pe-theme="repo"] .pe-fold:hover { color: #0969da; }

/* Folio — book chapter: Fraunces titles over Libre Baskerville */
.markdown-body[data-pe-theme="folio"] {
  --t-bg: #f7f3ec;
  --t-text: #2c2825;
  --t-heading: #2c2825;
  --t-accent: #8c6a3f;
  --t-link: #6b4e2e;
  --t-code-bg: #efe9df;
  --t-font-body: "Libre Baskerville", Baskerville, Georgia, serif;
  --t-font-heading: "Fraunces", Georgia, serif;
  --t-lh: 1.75;
  --t-measure: 38em;
  --t-heading-weight: 600;
  --t-quote-border: #8c6a3f;
}
.markdown-body[data-pe-theme="folio"] h1 { text-align: center; }
.markdown-body[data-pe-theme="folio"] > hr,
.markdown-body[data-pe-theme="folio"] .pe-section-content > hr {
  max-width: 6em;
  margin-block: 2.6em;
  border-top-color: #8c6a3f;
}

/* Journal — Crimson Pro, centred title, small-cap headings */
.markdown-body[data-pe-theme="journal"] {
  --t-bg: #fffdf9;
  --t-text: #1e1e1e;
  --t-heading: #1e1e1e;
  --t-accent: #7a1f1f;
  --t-link: #7a1f1f;
  --t-code-bg: #f4f0e8;
  --t-font-body: "Crimson Pro", "Iowan Old Style", Georgia, serif;
  --t-size: 18px;
  --t-measure: 40em;
  --t-heading-weight: 600;
  --t-table-head-bg: #fffdf9;
}
.markdown-body[data-pe-theme="journal"] h1 { text-align: center; }
.markdown-body[data-pe-theme="journal"] h2 { font-variant: small-caps; letter-spacing: 0.05em; }
.markdown-body[data-pe-theme="journal"] table { font-size: 0.88em; }
.markdown-body[data-pe-theme="journal"] :is(th, td) { border-width: 0; }
.markdown-body[data-pe-theme="journal"] thead th { border-top: 1.5px solid #1e1e1e; border-bottom: 1px solid #1e1e1e; }
.markdown-body[data-pe-theme="journal"] tbody tr:last-child > td { border-bottom: 1.5px solid #1e1e1e; }

/* Paper — warm serif, the feel of a printed page */
.markdown-body[data-pe-theme="paper"] {
  --t-bg: #fbf8f1;
  --t-text: #2b2622;
  --t-heading: #1f1a17;
  --t-accent: #c58b5a;
  --t-link: #8a4b2a;
  --t-code-bg: #f1ebe0;
  --t-font-body: "Source Serif 4", "Iowan Old Style", Georgia, serif;
  --t-font-heading: "Lora", Georgia, serif;
  --t-size: 18px;
  --t-lh: 1.7;
  --t-heading-weight: 600;
  --t-quote-border: #c58b5a;
}
.markdown-body[data-pe-theme="paper"] h1 { padding-bottom: 0.3em; border-bottom: 1px solid #c58b5a; }

/* Scholar — Garamond, justified text, academic tone */
.markdown-body[data-pe-theme="scholar"] {
  --t-bg: #fffdf8;
  --t-text: #1a1a1a;
  --t-heading: #1a1a1a;
  --t-accent: #7a1f1f;
  --t-link: #7a1f1f;
  --t-code-bg: #f5f0e6;
  --t-border: #d8cfc1;
  --t-border-strong: #b9ad9b;
  --t-font-body: "EB Garamond", Garamond, "Times New Roman", serif;
  --t-size: 19px;
  --t-lh: 1.55;
  --t-measure: 38em;
  --t-heading-weight: 600;
  --t-table-head-bg: #f5f0e6;
}
.markdown-body[data-pe-theme="scholar"] p { text-align: justify; hyphens: auto; -webkit-hyphens: auto; }
.markdown-body[data-pe-theme="scholar"] h1 { text-align: center; font-weight: 500; }

/* Linen — soft neutrals, Karla, rounded quotes and code */
.markdown-body[data-pe-theme="linen"] {
  --t-bg: #faf9f6;
  --t-text: #3a3733;
  --t-heading: #2b2926;
  --t-accent: #8a9a86;
  --t-link: #5d6b5a;
  --t-code-bg: #f1eee8;
  --t-font-body: "Karla", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-size: 17px;
  --t-lh: 1.7;
  --t-radius: 8px;
  --t-heading-weight: 600;
  --t-quote-bg: #f1eee8;
  --t-quote-fg: #3a3733;
}
.markdown-body[data-pe-theme="linen"] h1 { font-size: 1.6em; }
.markdown-body[data-pe-theme="linen"] h2 { font-size: 1.3em; }
.markdown-body[data-pe-theme="linen"] h3 { font-size: 1.1em; }
.markdown-body[data-pe-theme="linen"] blockquote { padding: 0.8em 1.1em; border-left: 0; border-radius: 8px; }

/* Minimal — quiet type and generous space */
.markdown-body[data-pe-theme="minimal"] {
  --t-bg: #ffffff;
  --t-text: #262626;
  --t-heading: #111111;
  --t-accent: #d4d4d4;
  --t-link: #111111;
  --t-code-bg: #f7f7f7;
  --t-muted: #737373;
  --t-border: #e5e5e5;
  --t-font-body: "Inter", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-lh: 1.75;
  --t-measure: 36em;
  --t-heading-weight: 500;
  --t-table-head-bg: #ffffff;
  --t-quote-border: #d4d4d4;
}
.markdown-body[data-pe-theme="minimal"] :is(p, ul, ol, pre, blockquote, table) { margin-bottom: 1.5em; }
.markdown-body[data-pe-theme="minimal"] :is(h1, h2, h3, h4, h5, h6) { margin-top: 2.2em; }
.markdown-body[data-pe-theme="minimal"] h1 { margin-top: 0; font-size: 1.9em; }
.markdown-body[data-pe-theme="minimal"] a { text-decoration: underline; text-decoration-color: #a3a3a3; }
.markdown-body[data-pe-theme="minimal"] a:hover { text-decoration-color: currentColor; }
.markdown-body[data-pe-theme="minimal"] :is(th, td) { border-width: 0 0 1px; }
.markdown-body[data-pe-theme="minimal"] .pe-fold:hover { color: #111111; }

/* Slate — clean sans, cool greys, no fuss */
.markdown-body[data-pe-theme="slate"] {
  --t-bg: #ffffff;
  --t-text: #1f2937;
  --t-heading: #111827;
  --t-accent: #2563eb;
  --t-link: #2563eb;
  --t-code-bg: #f3f4f6;
  --t-muted: #6b7280;
  --t-border: #e5e7eb;
  --t-border-strong: #d1d5db;
  --t-font-body: "Inter", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-radius: 6px;
  --t-heading-weight: 650;
}

/* Editorial — magazine headlines with a red accent */
.markdown-body[data-pe-theme="editorial"] {
  --t-bg: #ffffff;
  --t-text: #222222;
  --t-heading: #000000;
  --t-accent: #b00020;
  --t-link: #b00020;
  --t-code-bg: #f5f5f5;
  --t-font-body: "Source Sans 3", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-font-heading: "Playfair Display", Didot, Georgia, serif;
  --t-size: 17px;
  --t-heading-weight: 900;
  --t-heading-lh: 1.15;
  --t-quote-border: #b00020;
  --t-quote-fg: #222222;
}
.markdown-body[data-pe-theme="editorial"] h1 { font-size: 3em; line-height: 1.05; }
.markdown-body[data-pe-theme="editorial"] h2 { font-size: 1.7em; }
.markdown-body[data-pe-theme="editorial"] blockquote { font-family: var(--t-font-heading); font-size: 1.25em; font-style: italic; line-height: 1.45; }

/* Pop — bright accent, warm ground, big headings */
.markdown-body[data-pe-theme="pop"] {
  --t-bg: #fffbea;
  --t-text: #1b1b1f;
  --t-heading: #1b1b1f;
  --t-accent: #ff5470;
  --t-link: #0f62fe;
  --t-code-bg: #fff1c9;
  --t-font-body: "Work Sans", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-font-heading: "Space Grotesk", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-size: 17px;
  --t-radius: 10px;
  --t-heading-lh: 1.15;
  --t-table-head-bg: #fff1c9;
  --t-quote-bg: color-mix(in srgb, #ff5470 10%, #fffbea);
  --t-quote-fg: #1b1b1f;
}
.markdown-body[data-pe-theme="pop"] h1 { font-size: 2.6em; letter-spacing: -0.02em; }
.markdown-body[data-pe-theme="pop"] h1::after {
  content: "";
  display: block;
  width: 3em;
  height: 6px;
  margin-top: 0.25em;
  border-radius: 3px;
  background: #ff5470;
}
.markdown-body[data-pe-theme="pop"] h2 { font-size: 1.7em; }
.markdown-body[data-pe-theme="pop"] blockquote { padding: 0.8em 1.1em; border-left: 0; border-radius: 10px; }

/* Swiss — grotesk type, uppercase headings, hard rules */
.markdown-body[data-pe-theme="swiss"] {
  --t-bg: #ffffff;
  --t-text: #111111;
  --t-heading: #111111;
  --t-accent: #e10600;
  --t-link: #e10600;
  --t-code-bg: #f2f2f2;
  --t-border: #111111;
  --t-font-body: "Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --t-lh: 1.5;
  --t-radius: 0;
  --t-heading-weight: 800;
  --t-heading-lh: 1.1;
  --t-table-head-bg: #111111;
  --t-table-head-fg: #ffffff;
  --t-quote-border: #111111;
  --t-quote-fg: #111111;
}
.markdown-body[data-pe-theme="swiss"] :is(h1, h2, h3, h4, h5, h6) { letter-spacing: 0.04em; text-transform: uppercase; }
.markdown-body[data-pe-theme="swiss"] h1 { padding-bottom: 0.25em; border-bottom: 4px solid #111111; }
.markdown-body[data-pe-theme="swiss"] h2 { padding-top: 0.4em; border-top: 2px solid #111111; font-size: 1.35em; }
.markdown-body[data-pe-theme="swiss"] hr { border-top: 2px solid #111111; }
.markdown-body[data-pe-theme="swiss"] blockquote { border-left-width: 4px; }

/* Carbon — dark neutral with soft blue links */
.markdown-body[data-pe-theme="carbon"] {
  --t-bg: #161618;
  --t-text: #e6e6e6;
  --t-heading: #ffffff;
  --t-accent: #7cc4ff;
  --t-link: #7cc4ff;
  --t-code-bg: #1f1f23;
  --t-border: #2e2e34;
  --t-border-strong: #45454d;
  --t-font-body: "Inter", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-font-code: "JetBrains Mono", ui-monospace, Menlo, monospace;
  --t-lh: 1.65;
  --t-radius: 6px;
  color-scheme: dark;
}

/* Ember — warm dark ground with an amber accent */
.markdown-body[data-pe-theme="ember"] {
  --t-bg: #1c1917;
  --t-text: #e7e0d8;
  --t-heading: #fff4ea;
  --t-accent: #f59e4b;
  --t-link: #f5a55a;
  --t-code-bg: #272220;
  --t-border: #36302c;
  --t-border-strong: #4e4640;
  --t-font-body: "Figtree", -apple-system, "Helvetica Neue", Arial, sans-serif;
  --t-size: 17px;
  --t-lh: 1.65;
  --t-radius: 6px;
  --code-keyword: #f59e4b;
  --code-string: #a8d68a;
  --code-entity: #f7c58f;
  --code-constant: #e9b97a;
  --code-tag: #f59e4b;
  --code-comment: #8f857c;
  color-scheme: dark;
}
.markdown-body[data-pe-theme="ember"] h1 { padding-bottom: 0.3em; border-bottom: 2px solid #f59e4b; }

/* Nocturne — navy night mode with a gold accent */
.markdown-body[data-pe-theme="nocturne"] {
  --t-bg: #0f1a2b;
  --t-text: #e8e6df;
  --t-heading: #ffffff;
  --t-accent: #f4c95d;
  --t-link: #f4c95d;
  --t-code-bg: #182640;
  --t-border: #243552;
  --t-border-strong: #34496e;
  --t-font-body: "Newsreader", "Iowan Old Style", Georgia, serif;
  --t-size: 18px;
  --t-lh: 1.7;
  --t-heading-weight: 500;
  --t-quote-border: #f4c95d;
  color-scheme: dark;
}

/* Terminal — green on black, prompt-style headings */
.markdown-body[data-pe-theme="terminal"] {
  --t-bg: #0b0f0c;
  --t-text: #b7f5c2;
  --t-heading: #dfffe6;
  --t-accent: #33d17a;
  --t-link: #7ee787;
  --t-code-bg: #101a13;
  --t-border: #1d3324;
  --t-border-strong: #2c5238;
  --t-font-body: "JetBrains Mono", ui-monospace, Menlo, monospace;
  --t-font-code: "JetBrains Mono", ui-monospace, Menlo, monospace;
  --t-size: 15px;
  --t-measure: 48em;
  --t-radius: 0;
  --t-heading-weight: 700;
  --t-quote-border: #33d17a;
  --code-fg: #b7f5c2;
  --code-keyword: #33d17a;
  --code-entity: #dfffe6;
  --code-constant: #9be9a8;
  --code-string: #e5d07b;
  --code-comment: #5f8a69;
  color-scheme: dark;
}
.markdown-body[data-pe-theme="terminal"] :is(h1, h2, h3, h4, h5, h6) { letter-spacing: 0.03em; text-transform: uppercase; }
.markdown-body[data-pe-theme="terminal"] h1 { font-size: 1.6em; }
.markdown-body[data-pe-theme="terminal"] h2 { font-size: 1.25em; }
.markdown-body[data-pe-theme="terminal"] h3 { font-size: 1.05em; }
.markdown-body[data-pe-theme="terminal"] h1::before { content: "$ "; color: #33d17a; }
.markdown-body[data-pe-theme="terminal"] h2::before { content: "> "; color: #33d17a; }
.markdown-body[data-pe-theme="terminal"] code { font-size: 0.95em; }

/* Markdown CSS — after simonlc/Markdown-CSS: Georgia, quiet blue links */
.markdown-body[data-pe-theme="markdown-css"] {
  --t-bg: #fefefe;
  --t-text: #444444;
  --t-heading: #111111;
  --t-accent: #0645ad;
  --t-link: #0645ad;
  --t-code-bg: transparent;
  --t-code-fg: #000000;
  --t-muted: #666666;
  --t-border: #dddddd;
  --t-font-body: Georgia, Palatino, "Palatino Linotype", Times, "Times New Roman", serif;
  --t-font-code: monospace, monospace;
  --t-lh: 1.5;
  --t-radius: 0;
  --t-heading-weight: 400;
  --t-heading-lh: 1;
  --t-table-head-bg: #fefefe;
  --t-quote-border: #eeeeee;
  --t-quote-fg: #666666;
}
.markdown-body[data-pe-theme="markdown-css"] ::selection { background: rgba(255, 255, 0, 0.3); color: #000000; }
.markdown-body[data-pe-theme="markdown-css"] a::selection { color: #0645ad; }
.markdown-body[data-pe-theme="markdown-css"] p { margin-block: 1em; }
.markdown-body[data-pe-theme="markdown-css"] :is(h1, h2, h3, h4, h5, h6) { margin-block: 0.83em 0.6em; }
.markdown-body[data-pe-theme="markdown-css"] :is(h4, h5, h6) { font-weight: 700; }
.markdown-body[data-pe-theme="markdown-css"] h1 { font-size: 2.5em; }
.markdown-body[data-pe-theme="markdown-css"] h2 { font-size: 2em; }
.markdown-body[data-pe-theme="markdown-css"] h3 { font-size: 1.5em; }
.markdown-body[data-pe-theme="markdown-css"] h4 { font-size: 1.2em; }
.markdown-body[data-pe-theme="markdown-css"] h5 { font-size: 1em; }
.markdown-body[data-pe-theme="markdown-css"] h6 { font-size: 0.9em; color: #111111; }
.markdown-body[data-pe-theme="markdown-css"] a:visited { color: #0b0080; }
.markdown-body[data-pe-theme="markdown-css"] a:hover { color: #0066ee; text-decoration: none; }
.markdown-body[data-pe-theme="markdown-css"] a:active { color: #faa700; }
.markdown-body[data-pe-theme="markdown-css"] blockquote { padding-left: 3em; border-left: 0.5em solid #eeeeee; }
.markdown-body[data-pe-theme="markdown-css"] hr { margin-block: 1em; border-top: 1px solid #aaaaaa; border-bottom: 1px solid #eeeeee; }
.markdown-body[data-pe-theme="markdown-css"] code { padding: 0; font-size: 0.98em; }
.markdown-body[data-pe-theme="markdown-css"] pre { padding: 0; white-space: pre-wrap; overflow-wrap: break-word; font-size: 0.98em; }
.markdown-body[data-pe-theme="markdown-css"] :is(ul, ol) { margin-block: 1em; padding-left: 2em; }
.markdown-body[data-pe-theme="markdown-css"] mark { background: #ffff00; color: #000000; font-style: italic; font-weight: 700; }
.markdown-body[data-pe-theme="markdown-css"] ins { background: #ffff99; color: #000000; text-decoration: none; }
.markdown-body[data-pe-theme="markdown-css"] th { font-weight: 700; }

@media print {
  .markdown-body[data-pe-theme="markdown-css"] a[href^="http"]::after {
    content: " (" attr(href) ")";
  }
}

/* ---------- dark themes print as dark text on a white page ---------- */
@media print {
  .markdown-body[data-pe-theme][data-pe-tone="dark"] {
    --t-bg: #ffffff;
    --t-text: #1a1a1a;
    --t-heading: #000000;
    --t-accent: #444444;
    --t-link: #0b4f8a;
    --t-code-bg: #f3f3f3;
    --t-muted: #555555;
    --t-border: #cccccc;
    --t-border-strong: #999999;
    --code-fg: #24292e;
    --code-keyword: #d73a49;
    --code-entity: #6f42c1;
    --code-constant: #005cc5;
    --code-string: #032f62;
    --code-symbol: #e36209;
    --code-comment: #6a737d;
    --code-tag: #22863a;
    --code-section: #005cc5;
    --code-bullet: #735c0f;
    --code-addition: #22863a;
    --code-addition-bg: #f0fff4;
    --code-deletion: #b31d28;
    --code-deletion-bg: #ffeef2;
    color-scheme: light;
  }
}

/* ==========================================================================
   5a. Tone-driven fenced-code tokens
   MarkEdit-preview applies GitHub's light highlight.js palette when the host
   appearance is light, which leaves strings/comments nearly invisible on a dark
   preview theme. Every token color comes from the --code-* variables, so the
   palette follows .markdown-body[data-pe-tone] instead of the host.
   ========================================================================== */
.markdown-body[data-pe-theme] pre code.hljs {
  color: var(--code-fg);
  background: transparent;
}

.markdown-body[data-pe-theme] :is(.hljs-doctag, .hljs-keyword, .hljs-template-tag, .hljs-template-variable, .hljs-type, .hljs-variable.language_) {
  color: var(--code-keyword);
}

.markdown-body[data-pe-theme] :is(.hljs-title, .hljs-title.class_, .hljs-title.class_.inherited__, .hljs-title.function_) {
  color: var(--code-entity);
}

.markdown-body[data-pe-theme] :is(.hljs-attr, .hljs-attribute, .hljs-literal, .hljs-meta, .hljs-number, .hljs-operator, .hljs-variable, .hljs-selector-attr, .hljs-selector-class, .hljs-selector-id) {
  color: var(--code-constant);
}

.markdown-body[data-pe-theme] :is(.hljs-regexp, .hljs-string) {
  color: var(--code-string);
}

.markdown-body[data-pe-theme] :is(.hljs-built_in, .hljs-symbol) {
  color: var(--code-symbol);
}

.markdown-body[data-pe-theme] :is(.hljs-comment, .hljs-code, .hljs-formula) {
  color: var(--code-comment);
}

.markdown-body[data-pe-theme] :is(.hljs-name, .hljs-quote, .hljs-selector-tag, .hljs-selector-pseudo) {
  color: var(--code-tag);
}

.markdown-body[data-pe-theme] .hljs-subst {
  color: var(--code-fg);
}

.markdown-body[data-pe-theme] .hljs-section {
  color: var(--code-section);
  font-weight: bold;
}

.markdown-body[data-pe-theme] .hljs-bullet {
  color: var(--code-bullet);
}

.markdown-body[data-pe-theme] .hljs-emphasis {
  color: var(--code-fg);
  font-style: italic;
}

.markdown-body[data-pe-theme] .hljs-strong {
  color: var(--code-fg);
  font-weight: bold;
}

.markdown-body[data-pe-theme] .hljs-addition {
  color: var(--code-addition);
  background-color: var(--code-addition-bg);
}

.markdown-body[data-pe-theme] .hljs-deletion {
  color: var(--code-deletion);
  background-color: var(--code-deletion-bg);
}

/* ==========================================================================
   5b. Mermaid diagrams on dark themes
   MarkEdit-preview initializes mermaid from the OS appearance, so the diagram
   palette follows the host, never the preview theme. The plugin sets
   [data-pe-mermaid-paint] whenever the theme is dark so the diagrams
   use the theme's own colors. Light themes keep mermaid's native palette,
   which keeps classDef fills intact.
   ========================================================================== */
.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg {
  color: var(--mermaid-text) !important;
  background: transparent;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg * {
  filter: none !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(text, tspan, .messageText, .labelText, .labelText > tspan, .loopText, .loopText > tspan, .sectionTitle, .sectionTitle > tspan, .nodeLabel, .clusterLabel, .title) {
  fill: var(--mermaid-text) !important;
  stroke: none !important;
  color: var(--mermaid-text) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.noteText, .noteText > tspan) {
  fill: var(--mermaid-note-text) !important;
  color: var(--mermaid-note-text) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.actor, .actor-box rect, .actor-bottom, .actor-top, .labelBox, .activation0, .activation1, .activation2, .node rect, .node polygon, .node circle, g rect.rect) {
  fill: var(--mermaid-panel-strong) !important;
  stroke: var(--mermaid-border) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg circle {
  fill: var(--mermaid-panel-strong) !important;
  stroke: var(--mermaid-border) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.edgeLabel rect, .labelBkg, .edgeLabelBackground) {
  fill: var(--mermaid-panel) !important;
  stroke: var(--mermaid-border) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg .note {
  fill: var(--mermaid-note-bg) !important;
  stroke: var(--mermaid-note-border) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg .cluster rect {
  fill: var(--mermaid-cluster) !important;
  stroke: var(--mermaid-border) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.actor-line, .messageLine0, .messageLine1, .flowchart-link, .edgePaths path, .edgePath path) {
  stroke: var(--mermaid-line) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg line {
  fill: transparent !important;
  stroke: var(--mermaid-line) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg .loopLine {
  stroke: var(--mermaid-line) !important;
  fill: var(--mermaid-line) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.marker, .error-icon, [id$="-arrowhead"] path, [id$="-crosshead"] path) {
  fill: var(--mermaid-line) !important;
  stroke: var(--mermaid-line) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg :is(.edgeLabel, .edgeLabel p, .edgeLabel span, .edgeLabel div, .node foreignObject div) {
  background: var(--mermaid-panel) !important;
  color: var(--mermaid-text) !important;
}

.markdown-body[data-pe-theme][data-pe-mermaid-paint] .mermaid svg [id$="-sequencenumber"] {
  fill: var(--mermaid-text) !important;
}
`;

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

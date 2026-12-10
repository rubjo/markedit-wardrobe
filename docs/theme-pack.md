# MarkEdit Preview and Export

A MarkEdit plugin with 21 built-in **preview themes**. It extends heading fold-level control to **Markdown source mode** and can export the current theme as standalone HTML (print it to PDF from a browser).

## Why one plugin

Every theme restyles the same `.markdown-body`. Split into separate plugins, they would all inject CSS into the preview at once, the result would depend on load order, and switching would mean enabling and disabling extensions and restarting. As one plugin:

- only one theme's CSS scope is active at a time;
- switching themes needs no restart;
- folding, sticky headers and export are maintained once.

## Installation

```bash
cd markedit-preview-themes   # or your local directory name
./scripts/install-theme-pack.sh
```

The install script:

1. runs `scripts/build-theme-pack.js` to produce `dist/markedit-preview-and-export.js`;
2. copies it into MarkEdit's `scripts/`;
3. enables `markedit-preview-and-export` in `extensions.json`;
4. makes sure `settings.json` has an `extension.markeditPreviewAndExport` block;
5. if an earlier build of this project (2.0 / 2.1) is installed as `scripts/markedit-theme-pack.js` — recognised because it mentions markdown.style — removes it and its `extensions.json` entry, copies its settings from the old `extension.markeditThemePack` key, moves `.markedit-theme-pack.json` to `.markedit-preview-and-export.json`, and removes the settings-based **Folding Levels** toolbar item those builds added. fast01's own build is never touched;
6. backs up `extensions.json`, `settings.json` and anything it removes to `/tmp/markedit-preview-and-export-backup-*`.

Quit and reopen MarkEdit afterwards. Installing from the MarkEdit extension registry needs none of this: the plugin works with its defaults and registers its own toolbar button.

### Coexistence with fast01's Preview Theme Pack

This project started as a fork of [fast01/markedit-preview-theme-pack](https://github.com/fast01/markedit-preview-theme-pack), which is still published under its own ID. Everything this plugin writes is namespaced so the two never share configuration:

| | This plugin | fast01's Preview Theme Pack |
| --- | --- | --- |
| Script / registry ID | `markedit-preview-and-export` | `markedit-theme-pack` / `markedit-preview-theme-pack` |
| Settings key | `extension.markeditPreviewAndExport` | `extension.markeditThemePack` |
| State file | `.markedit-preview-and-export.json` | `.markedit-theme-pack.json` |
| Menus | Preview and Export, Folding Levels | Preview Theme, and its own folding menu |
| Preview attributes / CSS variables | `data-pe-*`, `--pe-*` | `data-preview-theme`, `data-theme-pack-*`, `--theme-pack-*` |
| Fold button classes | `pe-*` | `its-*` |
| Toolbar | `markedit-preview-and-export.preview-theme`, `markedit-preview-and-export.folding-levels` | settings-based item |

Both still restyle and decorate the same `.markdown-body` pane, so run only one at a time.

## Switching themes

Menu path:

**Extensions > Preview and Export > Default (no theme) / Atlas / Meridian / … / Markdown CSS**

The menu is grouped like markdown.style: Reports, Docs and code, Papers and books, Quiet, Bold, Dark, plus Classic for Markdown CSS. The current theme is checkmarked and applies immediately, with no restart. "Default (no theme)" means the pack does not style anything; see the next section.

The choice is written to:

```
~/Library/Containers/app.cyan.markedit/Data/Documents/.markedit-preview-and-export.json
```

The next launch restores the theme from this file first. Delete it to fall back to `theme` in `settings.json`.

## Default (no theme)

The first menu item, **Extensions > Preview and Export > Default (no theme)**, is not a theme. When selected, the plugin removes `data-pe-theme`, `data-pe-tone`, `data-pe-mermaid-paint` from `.markdown-body`, removes the page `data-pe-surface`, unloads web fonts and clears `color-scheme`. Every pack rule is scoped to `[data-pe-theme]`, so removing the attributes means the pack stops styling entirely — the preview goes back to MarkEdit-preview's GitHub base and any other theme extension you installed.

- Folding levels, list folding, source-mode folding and sticky table headers keep working in this mode.
- The heading fold triangles have no theme styling in this mode (they use the browser's default button style); they still work.
- Export in this mode saves the unthemed preview as-is, with a `-default.html` suffix.

## The theme engine

`src/theme-pack-themes.css` follows the same idea markdown.style describes for its own themes: a theme is a set of custom properties, and one shared set of element rules styles every heading, list, table and code block from them.

| Variable | Meaning |
| --- | --- |
| `--t-bg`, `--t-text`, `--t-heading` | page, body text and heading colors |
| `--t-accent`, `--t-link` | accent (rules, bars, fold-triangle hover, selection) and link color |
| `--t-code-bg`, `--t-code-fg` | inline code and code-block panel |
| `--t-muted`, `--t-border`, `--t-border-strong` | derived with `color-mix()` from text and background unless a theme sets them |
| `--t-font-body`, `--t-font-heading`, `--t-font-code` | font stacks; web font first, local fallbacks after |
| `--t-size`, `--t-lh`, `--t-measure` | base size, line height, text column width |
| `--t-radius`, `--t-heading-weight`, `--t-heading-lh` | corner radius and heading shape |
| `--t-table-head-bg`, `--t-table-head-fg`, `--t-zebra` | table header and striping |
| `--t-quote-border`, `--t-quote-fg`, `--t-quote-bg` | blockquote |

The engine also points GitHub's own variables (`--fgColor-default`, `--bgColor-muted`, `--borderColor-default`, …) at the theme, so anything it does not restyle explicitly (alerts, footnotes, `details`) still follows the theme.

After its variables, each theme adds only its distinctive rules: Atlas's hairline above H2s, Signal's title bar, Journal's small caps, Terminal's prompts, and so on.

**The measure.** The text column (`--t-measure`, 36–48em) is applied by capping and centring every top-level block, not by padding the pane. That works in both overlay and side-by-side preview. Folded-section wrappers are `display: contents`, so their children count as top-level too.

**Adding a theme:** add an entry to `THEMES` in `src/theme-pack-main.js` (`id`, `label`, `group`, `tone`, `bg`, `fonts`), then a `.markdown-body[data-pe-theme="<id>"]` block in the CSS that sets the `--t-*` variables. Code tokens and mermaid follow from the tone.

### Fidelity to markdown.style

markdown.style's source repository was not reachable when these themes were written, so they are written from each theme's published page: fonts, the six listed colors, base size, line height, measure, mode, and the details described in the text. Spacing and secondary colors (borders, muted text) are this pack's own choices. MarkEdit-preview's DOM (GitHub markup, highlight.js, mermaid, fold buttons) also differs from markdown.style's renderer, so expect each theme to match closely, not pixel for pixel.

## Web fonts

Each theme lists Google Fonts css2 family specs in `THEMES[].fonts`. The plugin keeps a single `<link id="markedit-preview-and-export-fonts">` in the page and points it at the active theme's fonts, so only one theme's fonts are requested at a time. Exported HTML links the same URL.

Set `"loadWebFonts": false` to make no font requests at all. Every `--t-font-*` stack lists local fallbacks (Georgia, Helvetica Neue, Menlo and so on), so themes stay readable offline; they just look less like the original.

## Sticky table headers

While scrolling a long table, its header row stays at the top of the preview. The switch is in `settings.json`:

```json
"extension.markeditPreviewAndExport": {
  "stickyTableHeader": true
}
```

Change it to `false` and restart MarkEdit.

How it works:

- Sticky headers are **behavior**, not colors, so they hang off their own attribute `[data-pe-table-sticky]`. The rules use `:where(thead th)` to keep specificity down to that attribute, so each theme's own header colors still win. The header background falls back through `--bgColor-muted → --color-bg-subtle → canvas` (GitHub's own chain; `canvas` follows light/dark), and the text color is not overridden. That is why it **also works in "Default (no theme)" and under other people's themes**.
- GitHub base gives every `<table>` `display: block; width: fit-content; overflow: auto` (wide tables scroll sideways). That makes the table its own scroll container and breaks sticky, so with sticky on, tables go back to `display: table; width: auto; max-width: 100%; overflow: visible`.
- **Trade-off**: very wide tables no longer have their own horizontal scrollbar; they widen the page and the preview scrolls sideways. CSS cannot have both "scroll horizontally inside the table" and "header sticks to the page" (`overflow-x: auto` forces `overflow-y` to `auto` too). Set `stickyTableHeader` to `false` for GitHub's original behavior.
- **The stuck position subtracts the pane's padding-top**: WebKit pins sticky elements to the scroll container's **content box**, and the container's `padding-top` scrolls away with the content, so `top: 0` would leave a gap the height of that padding. MarkEdit-preview makes `.markdown-body` itself the scroller, so the plugin measures `paddingTop` at runtime and writes `--pe-sticky-top: -40px`; the CSS uses `top: var(--pe-sticky-top, 0px)`. In exported HTML the document scrolls, so export forces the variable to `0px`.
- **Only one divider line**: the header background must be opaque, and with `border-collapse: collapse` stuck cells do not paint borders, so the header's bottom edge is drawn with `box-shadow: inset 0 -1px 0 …`. The header's `border-bottom` and the first row's `border-top` are set to 0 (with `!important`, because themes restate the `border` shorthand later), otherwise the inset line and the real border would sit 1px apart as a double line.
- Exported HTML carries the same attribute and rules, so headers stick in the browser too; when printing to PDF, Chrome/Safari repeat `thead` on every page.

## Folding Levels menu

Menu path: **Extensions > Folding Levels**, in both preview and Markdown source mode:

- **Fold All**: folds every heading section (nested folds). Unfold H1 and the H2s are still folded; unfold an H2 and its H3s are still folded, so you can open one level at a time.
- **Unfold All**: opens every heading section at once (in source mode only heading folds are opened; code-block folds are untouched).
- **Fold to H1–H6**: folds **every** heading section at Hx and deeper. H1–H(x-1) keep their headings and text; the Hx heading row stays visible and only its text and deeper sections collapse. Unfolding an Hx leaves its H(x+1) sections folded. For example, "Fold to H3" leaves H1/H2 content fully visible and folds each level from H3 to H6.
- A level is disabled when the document has no heading at that level or deeper (for example, with only H1–H3, H3 is available and H4–H6 are not).

Preview heading folding: the triangle to the left of a heading is hidden until you hover the heading row; click it to fold or unfold. The triangle's click halo reaches back to the heading text, so it does not vanish while you move the pointer to it. Nested lists get the same hover triangle when `listFolding` is on.

Source mode drives CodeMirror's fold state directly: the menu recomputes folds for the current document and updates the gutter triangles; folding or unfolding by hand with the gutter updates the menu checkmarks too. Source mode never folds automatically when a document opens. Preview heading state survives preview re-renders and theme switches, but not an app restart.

Switching from source to preview scrolls the preview to the `data-line-from` block matching the current cursor / visible line, and calls Bidirectional Preview Sync's `beginPreviewScroll` to mark the scroll source so the preview scroll is not synced back to the editor; the position is corrected once more after the preview re-renders.

### Toolbar button

The plugin registers the menu as a toolbar button itself, with `MarkEdit.addToolbarItem`:

```js
MarkEdit.addToolbarItem({
  id: "markedit-preview-and-export.folding-levels",
  type: "menu",
  title: "Folding Levels",
  icon: "chevron.up.chevron.down",
  initialPlacement: "customization",
  children: foldMenuChildren(),
});
```

The theme menu is registered the same way as `markedit-preview-and-export.preview-theme` ("Preview Theme", `paintpalette` icon), with the same children as the Extensions menu. `initialPlacement: "customization"` means the toolbar does not change on install: open **View > Customize Toolbar** (or right-click the toolbar) and drag either button in. Each opens its full menu. On MarkEdit versions without `addToolbarItem`, the button is skipped and the menu stays under **Extensions**.

## Tone-driven colors

Each theme declares one `tone`, `light` or `dark`. (`auto`, following the system appearance, is still supported in the code for future themes; "Default (no theme)" uses it.)

The plugin writes the resolved value to `.markdown-body[data-pe-tone="dark|light"]` and every derived palette follows it:

- Code tokens: `--code-fg / --code-keyword / --code-string / --code-comment / --code-addition …`. Light uses GitHub Light, dark uses GitHub Dark; Ember and Terminal override a few tokens in their own blocks (amber keywords and green strings for Ember, a green palette for Terminal).
- mermaid: MarkEdit-preview renders mermaid v12 with the neo look, and the diagram colors live in a stylesheet inside the SVG that only follows the host appearance. `[data-pe-mermaid-paint]` controls the override, and the rule is **only dark themes are repainted** (`shouldPaintMermaid(tone) => tone === "dark"`). A dark theme on a light host would otherwise get pale lavender diagrams, close to black-on-black. On dark themes the diagram is painted from the theme's own variables (text, page, code panel, accent). Light themes always keep mermaid's own palette, because repainting flattens `classDef` colored nodes and blends the diagram into cream pages. The cost: a light theme on a dark host gets mermaid's dark palette (consistent within the diagram, just not with the page).
- **Printing dark themes**: under `@media print`, dark-tone themes switch their variables and code tokens to a light set, so they print as dark text on a white page, as markdown.style's dark themes do.

You can check the colors without MarkEdit: run `python3 -m http.server` in the repository root and open `pages/tone-check.html`. It pulls the CSS straight out of `dist/markedit-preview-and-export.js` and renders one panel per theme with a fixed tone; the "switch the host to dark" checkbox changes the stand-in SVG's native mermaid palette, to show dark themes being repainted and light themes not. `pages/theme-pack-harness.html` loads the real highlight.js and mermaid (via jsDelivr); its document has Python/JSON/Bash/diff code blocks, aligned tables, a sequence diagram (autonumber + note), a flowchart with `classDef`, a state diagram, a pie chart, nested quotes, `details`, a relative-path image and footnotes. A browser's system appearance may differ from MarkEdit's, so the harness takes `?host=light|dark` to pin it (switching the hljs stylesheet and mermaid's initial theme) and shows the host appearance at the top. `?theme=<id>` picks the starting theme.

## Exporting themed HTML / PDF

Menu: **Extensions > Preview and Export > Export Current Theme as HTML…**

Export calls MarkEdit-preview's `window.MarkEditGetHtml(true)` for the full HTML, then:

1. writes the current theme's `data-pe-theme` and resolved `data-pe-tone` onto `.markdown-body`, plus `data-pe-mermaid-paint` for dark themes (whether the exported diagrams are repainted);
2. links the theme's Google Fonts stylesheet in `<head>`;
3. appends the pack CSS to the end of the document, overriding MarkEdit-preview's GitHub base CSS;
4. reads local relative images next to the document into base64 data URLs (`MarkEdit.getFileObject`), so the HTML is as close to a single file as possible;
5. appends export page styles: on screen, the theme's background and measure; in print, A4, 16mm/14mm margins, `print-color-adjust: exact`, `pre-wrap` code blocks, tables/images kept off page breaks where possible, and a white page for dark themes;
6. saves with `MarkEdit.showSavePanel` as `<document name>-<theme>.html`. If this MarkEdit has no save panel, the HTML is copied to the clipboard.

The PDF is not generated by the extension: MarkEdit's API has no HTML-to-PDF call (`showPrintPanel` only accepts finished PDF data). Either open the exported HTML in a browser and `Cmd+P` → **Save as PDF**, or use **Export / Print Current Theme as PDF…**, which does the opening for you: it builds the same document with a small script that waits for `document.fonts.ready` and for every `.mermaid` block to contain an SVG (8-second cap), writes it to `MarkEdit.getDirectoryPath("temporary")` as `<document name>-<theme>-print.html` with `MarkEdit.createFile`, and opens it with `MarkEdit.openFile`, so the browser shows its print dialog. If opening fails, the file is revealed in Finder. If Chrome / Edge show **Background graphics**, keep it checked so page colors print.

Limits:

- Remote images keep their original URLs and are not downloaded; mermaid still depends on MarkEdit-preview's exported jsDelivr script, and fonts come from Google Fonts, so those need a network connection.
- MarkEdit's own "File > Share > Export to PDF" and the external `PDF Export` extension use their own templates and do not read the preview theme CSS; use browser printing for themed PDFs.

## settings.json

```json
"extension.markeditPreviewAndExport": {
  "theme": "slate",
  "listFolding": true,
  "stickyTableHeader": true,
  "loadWebFonts": true,
  "debug": false
}
```

- `theme`: the initial theme when there is no state file. One of `none`, `atlas`, `meridian`, `signal`, `handbook`, `mono`, `repo`, `folio`, `journal`, `paper`, `scholar`, `linen`, `minimal`, `slate` (default), `editorial`, `pop`, `swiss`, `carbon`, `ember`, `nocturne`, `terminal`, `markdown-css`. An unknown id falls back to `slate`.
- `listFolding`: hover-only fold triangles on nested lists, in every theme.
- `stickyTableHeader`: sticky headers on long tables, default `true`; `false` restores GitHub's behavior (tables scroll sideways on their own, the header scrolls away). Restart MarkEdit after changing it.
- `loadWebFonts`: request the active theme's Google Fonts, default `true`. `false` uses local fallbacks only.
- `debug`: writes `Documents/debug/preview-and-export-debug.json` with the current theme, tone, font URL and the computed pane and H1 styles, for fine-tuning.

> A menu choice overrides `theme` in `settings.json`. To make the settings value apply, delete `.markedit-preview-and-export.json` first.

## Development files

| File | Purpose |
| --- | --- |
| `../src/theme-pack-main.js` | Plugin behavior: theme list, menus, switching, web fonts, folding, export, persistence, debug |
| `../src/theme-pack-themes.css` | Shared behavior, tone palettes, the theme engine and all 21 themes, scoped to `[data-pe-theme]` |
| `../scripts/build-theme-pack.js` | Inlines the CSS into the JS, writes `../dist/markedit-preview-and-export.js` and syntax-checks it |
| `../scripts/install-theme-pack.sh` | Builds, installs, updates extensions/settings and migrates an earlier 2.0/2.1 install |
| `../pages/theme-pack-harness.html` | Browser test page with GitHub base and a mock MarkEdit: theme and fold buttons, plus highlight.js + mermaid (jsDelivr) rendering code, diff, tables, sequence/flow/state/pie diagrams, quotes, an image and footnotes, as close to MarkEdit-preview's real rendering as possible |
| `../pages/tone-check.html` | One panel per theme with a fixed `data-pe-tone`, to check every theme, code tokens and mermaid tone colors without MarkEdit |
| `../dist/markedit-preview-and-export.js` | Generated install file (do not edit its CSS directly) |

All CSS is scoped to `.markdown-body[data-pe-theme="..."]` and does not affect the editor or other extensions.

> **Do not set `position` / `display` / `min-height` on `.markdown-body` itself.**
> MarkEdit-preview's overlay mode relies on
> `.markdown-body.overlay { position: absolute; inset: 0; display: block; z-index: 10000; }`.
> Changing `position` to `relative` in theme CSS pushes the preview into normal document flow: the menu says "Preview (overlay)" but the screen still shows source, so switching looks broken.

## Known limits

- Ordered lists (`<ol>`) use native numbers as markers; the list fold triangle is placed further left to clear them.
- Table header colors are set explicitly per theme, so GitHub's dark table variables do not leak in when the host is in dark appearance.
- Code token colors come from `data-pe-tone`, not from each theme. Background: MarkEdit-preview injects GitHub's light highlight.js palette when the host is light, and strings (`#032f62`) and comments are nearly unreadable on a dark preview. Inline code colors are not affected.
- mermaid colors follow the host appearance, not the theme. The plugin rewrites common SVG elements (actor, node, cluster, edgeLabel, marker, message/loop/label text, lifelines, sequence-number circles) only on dark tones, and turns off mermaid's drop-shadow filter. **Light themes are never repainted**, which keeps mermaid's native palette and `classDef` colored nodes; the side effect is that a light theme on a dark host shows mermaid's dark diagrams.
- With sticky headers on, tables go back from GitHub base's `display:block; overflow:auto` to a normal table box (sticky would not work otherwise). Very wide tables widen the page and the preview scrolls sideways instead of the table; set `stickyTableHeader` to `false` if you do not want sticky headers.
- Every theme also paints the page overscroll surface while the overlay preview is active.
- Themes are close recreations of markdown.style, not copies of its CSS; see "Fidelity to markdown.style" above.

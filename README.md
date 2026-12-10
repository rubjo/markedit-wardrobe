# MarkEdit Preview and Export

A MarkEdit plugin that spans both **Preview** mode and **Markdown source** mode. It adds 21 switchable preview themes on top of MarkEdit-preview, plus folding, themed HTML/PDF export, sticky table headers and more.

Based on [fast01/markedit-preview-theme-pack](https://github.com/fast01/markedit-preview-theme-pack), with themes from the [markdown.style](https://markdown.style/themes) collection. See [Credits](#credits).

## Enhancements

- **Theme switching and opting out**: **Extensions > Preview and Export**. The active theme is checkmarked and applies immediately. The same menu, export items included, is available as a **Preview Theme** toolbar button (add it with **View > Customize Toolbar**). The first item, **Default (no theme)**, makes the pack step aside completely: it removes every attribute it wrote onto the preview, returning to MarkEdit-preview's GitHub base plus any themes you installed separately. Folding levels, list folding and sticky headers keep working in this mode.

- **Folding controls**: **Extensions > Folding Levels**, with **Fold All / Unfold All / Fold to H1–H6**, available in both preview and source mode. In preview, the disclosure triangle to the left of a heading or nested list is hidden until you hover the row; click it to fold. In source mode it uses MarkEdit's own triangles, and the menu checkmarks follow manual folds. The plugin also offers the menu as a **Folding Levels** toolbar button: add it with **View > Customize Toolbar**. Switching from source to preview keeps your place near the current cursor / visible line instead of jumping back to the top.

- **Themed HTML / PDF export**: **Extensions > Preview and Export > Export Current Theme as HTML…** saves a single self-contained HTML file with the current theme's CSS embedded and its web fonts linked. **Export / Print Current Theme as PDF…** opens the same themed page in your default browser with the print dialog already open: choose **Save as PDF**. Dark themes print as dark text on a white page. MarkEdit's built-in PDF export does not read preview themes.

- **Sticky table headers**: long tables keep their header row pinned while scrolling (`stickyTableHeader` can be turned off in `settings.json`). This is behavior rather than coloring, and its rules use GitHub's own variables, so it still applies under the "no theme" option and alongside other installed themes. The trade-off: wide tables no longer scroll horizontally inside the table — the page scrolls instead.

- **Colors follow theme tone**: code-block syntax highlighting and mermaid diagram colors are chosen automatically from each theme's declared `tone` (`light` / `dark`) instead of being patched theme by theme. Mermaid colors are rewritten only for dark themes, using the theme's own palette; light themes keep mermaid's own colors (light-purple actors, yellow notes, and `classDef` colored nodes untouched).

- **Web fonts, on demand**: each theme names its Google Fonts families, and only the active theme's fonts are requested. Set `"loadWebFonts": false` to stay offline; every theme then falls back to a local font stack.

## Preview themes

Twenty themes are recreated from the published specifications of the [markdown.style](https://markdown.style/themes) collection — fonts, colors, base size, line height, measure and each theme's distinctive details. The twenty-first is a port of [simonlc/Markdown-CSS](https://github.com/simonlc/Markdown-CSS).

| Group | Theme | Tone | Type | Highlights |
| --- | --- | --- | --- | --- |
| Reports | Atlas | light | Public Sans | Navy headings, teal links, navy table header, hairline above each H2 |
| Reports | Meridian | light | Manrope | Extra-bold tight title, deep green H2s and links, warm white page |
| Reports | Signal | light | DM Sans | Near-black text, orange bar beside the title, short underline under H2s |
| Docs and code | Handbook | light | IBM Plex Sans + Plex Mono | Docs-site look, violet links, violet bar beside code blocks |
| Docs and code | Mono | light | IBM Plex Mono | Everything monospace, uppercase headings, no rounded corners |
| Docs and code | Repo | light | System + JetBrains Mono | README on a code host: rules under H1/H2, zebra tables |
| Papers and books | Folio | light | Fraunces + Libre Baskerville | Book chapter on cream, centred title, short centred rules |
| Papers and books | Journal | light | Crimson Pro | Centred title, small-cap H2s, journal-style table rules |
| Papers and books | Paper | light | Lora + Source Serif 4 | Warm off-white page, rule under the title |
| Papers and books | Scholar | light | EB Garamond | 19px justified, hyphenated text, centred title, deep red accent |
| Quiet | Linen | light | Karla | Soft neutrals, sage links, rounded code and tinted quotes |
| Quiet | Minimal | light | Inter | Narrow 36em column, generous spacing, underlined links |
| Quiet | Slate | light | Inter | Cool greys, blue links; the default theme |
| Bold | Editorial | light | Playfair Display + Source Sans 3 | Magazine headlines, title at 3× body size, italic display quotes |
| Bold | Pop | light | Space Grotesk + Work Sans | Pale cream ground, pink bar under the title, 10px corners |
| Bold | Swiss | light | Archivo | Heavy uppercase headings, hard black rules, black table header |
| Dark | Carbon | dark | Inter + JetBrains Mono | Near-black neutral, soft blue links |
| Dark | Ember | dark | Figtree | Warm brown-black, amber links and title rule, amber/green code |
| Dark | Nocturne | dark | Newsreader | Navy night mode with a gold accent |
| Dark | Terminal | dark | JetBrains Mono | Green on black, `$` / `>` prompts before H1/H2 |
| Classic | Markdown CSS | light | Georgia | simonlc's stylesheet: Georgia, quiet blue links, wide grey quote bar |

Try them all side by side, without MarkEdit, in [pages/tone-check.html](pages/tone-check.html). The full interactive sample with live theme switching is [pages/theme-pack-harness.html](pages/theme-pack-harness.html) (`?theme=<id>` picks the starting theme).

## Installation / rebuild

### Automatic install (recommended)

```bash
cd markedit-preview-themes   # or your local directory name
./scripts/install-theme-pack.sh
```

The script builds `dist/markedit-preview-and-export.js`, installs it into MarkEdit and updates the extension configuration. It needs `node` and `python3`. Restart MarkEdit after installation.

If you installed an earlier build of this project (2.0 or 2.1, which used fast01's `markedit-theme-pack.js` file name and settings key), the script removes that copy, carries over your settings and saved theme, and removes the old settings-based Folding Levels toolbar item. fast01's own Preview Theme Pack, if installed, is left untouched.

### Manual install of the built artifact

If you only want to install the already-built `dist/markedit-preview-and-export.js` (committed in this repo), you can skip the install script:

1. Copy the artifact into MarkEdit's extension script directory (create it first if it doesn't exist):

   ```bash
   mkdir -p ~/Library/Containers/app.cyan.markedit/Data/Documents/scripts
   cp dist/markedit-preview-and-export.js \
     ~/Library/Containers/app.cyan.markedit/Data/Documents/scripts/
   ```

2. Quit and reopen MarkEdit completely. Extension scripts are loaded only at launch.
3. Open **Extensions > Manage Extensions…** and confirm **markedit-preview-and-export** is enabled. Scripts newly placed in `scripts/` are usually picked up automatically; if the switch is off, turn it on manually.
4. Use **Extensions > Preview and Export** to pick a theme and **Extensions > Folding Levels** for the folding menu.
5. Optional: add the **Preview Theme** and **Folding Levels** toolbar buttons with **View > Customize Toolbar**. The plugin registers them itself, so no `settings.json` change is needed.

### Using it alongside fast01's Preview Theme Pack

The two plugins use separate settings keys, state files, menus and toolbar IDs, so installing both causes no conflicts in your configuration. They do style and add fold triangles to the same preview pane, though, so enable only one of them at a time in **Extensions > Manage Extensions…**.

## Themed HTML / PDF export

Entry points: **Extensions > Preview and Export > Export Current Theme as HTML…** and **Export / Print Current Theme as PDF…**

The HTML export writes the current theme's CSS, the rendered Markdown, local images (inlined as base64), a link to the theme's web fonts, and print styles into a standalone `.html` file.

The PDF export builds the same page, saves it to MarkEdit's temporary folder and opens it in your default browser. Once the fonts and mermaid diagrams have loaded, the browser's print dialog opens by itself; choose **Save as PDF**. MarkEdit's extension API cannot turn HTML into a PDF directly, so the browser does that step. If the page cannot be opened automatically, it is shown in Finder instead.

- Print styles are A4: code blocks wrap automatically, tables and images try to avoid page breaks.
- Dark themes print as dark text on a white page, like markdown.style's dark themes.
- Under dark themes, mermaid is recolored to the theme palette; `classDef` custom node fills may be replaced by panel colors. Light themes are left untouched.
- Local relative-path images are inlined as data URLs; **remote images** keep their URLs, mermaid still uses MarkEdit-preview's CDN script, and fonts come from Google Fonts, so those need a network connection.
- MarkEdit's built-in **Export to PDF** and the `PDF Export` extension use their own templates and **will not** apply these preview themes; use the browser print flow above for themed PDFs.

## Directory

```
.
├── src/
│   ├── theme-pack-main.js        # menus, theme list, switching, folding, fonts, persistence
│   └── theme-pack-themes.css     # shared engine + all 21 themes
├── scripts/
│   ├── build-theme-pack.js       # builds dist/markedit-preview-and-export.js
│   └── install-theme-pack.sh     # build + install + settings update
├── dist/
│   └── markedit-preview-and-export.js  # generated installable plugin
├── pages/
│   ├── theme-pack-harness.html   # mock MarkEdit harness (real hljs/mermaid, ?host=light|dark, ?theme=<id>)
│   ├── tone-check.html           # every theme side by side (no MarkEdit needed)
│   └── sample-image.svg          # relative image used by the harness
├── docs/
│   └── theme-pack.md             # configuration, theme engine and development notes
└── test.md                       # local test file (gitignored, not distributed)
```

For full details see [docs/theme-pack.md](docs/theme-pack.md).

> Never set `position` / `display` / `min-height` on `.markdown-body`: MarkEdit-preview's overlay mode relies on `.markdown-body.overlay { position:absolute; inset:0; }`, and overriding it makes the preview still look like source mode.

## Credits

- Original plugin: [fast01/markedit-preview-theme-pack](https://github.com/fast01/markedit-preview-theme-pack) by fast01. This project is based on it: the plugin architecture, the Folding Levels menu with source-mode folding, sticky table headers, tone-driven code and mermaid colors, the "Default (no theme)" option and themed HTML/PDF export all come from that project. This version replaces its five built-in themes and is English-only.
- Theme collection: [markdown.style](https://markdown.style/themes) ([source](https://github.com/gaurav-dot-build/markdown.style), Apache-2.0). Twenty of the themes here (Atlas through Terminal) recreate its designs, including their names, fonts, colors and distinctive details. The CSS is written for MarkEdit-preview's DOM from the published theme specifications.
- Markdown CSS theme: [simonlc/Markdown-CSS](https://github.com/simonlc/Markdown-CSS) (Unlicense).

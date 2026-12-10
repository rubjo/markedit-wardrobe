#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DOCS="$HOME/Library/Containers/app.cyan.markedit/Data/Documents"
SCRIPTS="$DOCS/scripts"
TARGET="$SCRIPTS/markedit-theme-pack.js"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="/tmp/markedit-theme-pack-backup-$STAMP"

if [ ! -d "$SCRIPTS" ]; then
  echo "MarkEdit scripts directory not found: $SCRIPTS" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
cp "$DOCS/extensions.json" "$BACKUP_DIR/extensions.json"
cp "$DOCS/settings.json" "$BACKUP_DIR/settings.json"

echo "Building theme pack..."
node scripts/build-theme-pack.js

echo "Installing $TARGET ..."
cp dist/markedit-theme-pack.js "$TARGET"

HASH="$(shasum -a 256 "$TARGET" | awk '{print $1}')"
NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
VERSION="$(grep -m1 '^const VERSION' dist/markedit-theme-pack.js | sed -E 's/.*"([^"]+)".*/\1/')"

python3 - "$DOCS" "$HASH" "$NOW" "$VERSION" <<'PY'
import json
import sys

docs, sha, now, version = sys.argv[1:5]
ext_path = f"{docs}/extensions.json"
settings_path = f"{docs}/settings.json"

with open(ext_path) as fh:
    data = json.load(fh)

installed = data.setdefault("installed", [])

pack = next((entry for entry in installed if entry.get("id") == "markedit-theme-pack"), None)
if pack is None:
    pack = {"id": "markedit-theme-pack", "installDate": now}
    installed.append(pack)

pack.update(
    {
        "enabled": True,
        "file": "markedit-theme-pack.js",
        "id": "markedit-theme-pack",
        "sha256": sha,
        "version": version,
    }
)

with open(ext_path, "w") as fh:
    json.dump(data, fh, indent=2)
    fh.write("\n")

with open(settings_path) as fh:
    settings = json.load(fh)

key = "extension.markeditThemePack"
defaults = {
    "theme": "slate",
    "listFolding": True,
    "stickyTableHeader": True,
    "loadWebFonts": True,
    "debug": False,
}
# Theme ids from 1.x that no longer exist.
retired_themes = {"its", "maple-light", "maple-dark", "obsidianite", "obsidianite-bracket"}

config = settings.get(key)
if not isinstance(config, dict):
    settings[key] = dict(defaults)
else:
    # autoFold / autoFoldLevel belonged to a retired theme.
    config.pop("autoFold", None)
    config.pop("autoFoldLevel", None)
    if config.get("theme") in retired_themes:
        config["theme"] = defaults["theme"]
    for name, value in defaults.items():
        config.setdefault(name, value)

# Register the Folding Levels submenu as a pinnable toolbar item. MarkEdit has no
# extension toolbar API; editor.customToolbarItems with menuName is the official
# way. The user may still need to drag it into the toolbar via Customize Toolbar.
fold_title = "Folding Levels"
# The 1.x menu title, written as escapes so this file stays ASCII-only.
legacy_fold_title = "\u6298\u53e0\u5c42\u7ea7"
fold_toolbar_item = {
    "title": fold_title,
    "icon": "chevron.up.chevron.down",
    "menuName": fold_title,
}
toolbar_items = settings.get("editor.customToolbarItems")
if toolbar_items is None:
    settings["editor.customToolbarItems"] = [fold_toolbar_item]
elif isinstance(toolbar_items, list):
    # Rename a toolbar item left over from 1.x so it keeps pointing at the menu.
    for item in toolbar_items:
        if isinstance(item, dict) and item.get("menuName") == legacy_fold_title:
            item.update(fold_toolbar_item)
    if not any(isinstance(item, dict) and item.get("menuName") == fold_title for item in toolbar_items):
        toolbar_items.append(fold_toolbar_item)

with open(settings_path, "w") as fh:
    json.dump(settings, fh, indent=2)
    fh.write("\n")

print("extensions.json: markedit-theme-pack enabled")
print("settings.json: extension.markeditThemePack ensured; Folding Levels toolbar item registered")
PY

# A theme remembered from 1.x falls back to the default on its own, but clear
# the state file so the settings.json theme applies on the next launch.
STATE="$DOCS/.markedit-theme-pack.json"
if [ -f "$STATE" ] && grep -Eq '"(its|maple-light|maple-dark|obsidianite|obsidianite-bracket)"' "$STATE"; then
  cp "$STATE" "$BACKUP_DIR/.markedit-theme-pack.json"
  /bin/rm -f "$STATE"
  echo "Cleared a 1.x theme choice from $STATE (backed up)"
fi

echo
echo "Backups: $BACKUP_DIR"
echo "SHA-256: $HASH"
echo
echo "Installed v$VERSION. Quit and relaunch MarkEdit, then choose a theme under:"
echo "  Extensions > Preview Theme"

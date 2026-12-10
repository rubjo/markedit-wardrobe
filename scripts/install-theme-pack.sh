#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ID="markedit-preview-and-export"
DOCS="$HOME/Library/Containers/app.cyan.markedit/Data/Documents"
SCRIPTS="$DOCS/scripts"
TARGET="$SCRIPTS/$ID.js"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="/tmp/$ID-backup-$STAMP"

if [ ! -d "$SCRIPTS" ]; then
  echo "MarkEdit scripts directory not found: $SCRIPTS" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
cp "$DOCS/extensions.json" "$BACKUP_DIR/extensions.json"
cp "$DOCS/settings.json" "$BACKUP_DIR/settings.json"

echo "Building..."
node scripts/build-theme-pack.js

echo "Installing $TARGET ..."
cp "dist/$ID.js" "$TARGET"

# Versions 2.0 and 2.1 of this project were installed as markedit-theme-pack.js,
# the same file name fast01's Preview Theme Pack uses. Remove that copy only if
# it is ours (it mentions markdown.style); fast01's own build is left alone.
LEGACY="$SCRIPTS/markedit-theme-pack.js"
REMOVED_LEGACY=0
if [ -f "$LEGACY" ] && grep -q "markdown.style" "$LEGACY"; then
  cp "$LEGACY" "$BACKUP_DIR/markedit-theme-pack.js"
  /bin/rm -f "$LEGACY"
  REMOVED_LEGACY=1
  echo "Removed the earlier build of this project at $LEGACY (backed up)"
fi

# Carry the theme choice over from that earlier build.
OLD_STATE="$DOCS/.markedit-theme-pack.json"
NEW_STATE="$DOCS/.$ID.json"
if [ "$REMOVED_LEGACY" = 1 ] && [ -f "$OLD_STATE" ] && [ ! -f "$NEW_STATE" ]; then
  cp "$OLD_STATE" "$BACKUP_DIR/.markedit-theme-pack.json"
  mv "$OLD_STATE" "$NEW_STATE"
  echo "Moved the saved theme choice to $NEW_STATE"
fi

HASH="$(shasum -a 256 "$TARGET" | awk '{print $1}')"
NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
VERSION="$(grep -m1 '^const VERSION' "dist/$ID.js" | sed -E 's/.*"([^"]+)".*/\1/')"

python3 - "$DOCS" "$HASH" "$NOW" "$VERSION" "$ID" "$REMOVED_LEGACY" <<'PY'
import json
import sys

docs, sha, now, version, ext_id, removed_legacy = sys.argv[1:7]
removed_legacy = removed_legacy == "1"
ext_path = f"{docs}/extensions.json"
settings_path = f"{docs}/settings.json"

with open(ext_path) as fh:
    data = json.load(fh)

installed = data.setdefault("installed", [])

if removed_legacy:
    # The earlier build was registered under fast01's id; drop that entry so
    # MarkEdit does not look for a file that is gone.
    installed[:] = [entry for entry in installed if entry.get("id") != "markedit-theme-pack"]

entry = next((item for item in installed if item.get("id") == ext_id), None)
if entry is None:
    entry = {"id": ext_id, "installDate": now}
    installed.append(entry)

entry.update(
    {
        "enabled": True,
        "file": f"{ext_id}.js",
        "id": ext_id,
        "sha256": sha,
        "version": version,
    }
)

with open(ext_path, "w") as fh:
    json.dump(data, fh, indent=2)
    fh.write("\n")

with open(settings_path) as fh:
    settings = json.load(fh)

key = "extension.markeditPreviewAndExport"
defaults = {
    "theme": "slate",
    "listFolding": True,
    "stickyTableHeader": True,
    "loadWebFonts": True,
    "debug": False,
}

config = settings.get(key)
if not isinstance(config, dict):
    config = {}
    settings[key] = config
    # Earlier builds of this project shared fast01's settings key. Copy its
    # values once, only when the old build was found and removed above.
    old = settings.get("extension.markeditThemePack")
    if removed_legacy and isinstance(old, dict):
        for name in defaults:
            if name in old:
                config[name] = old[name]
for name, value in defaults.items():
    config.setdefault(name, value)

# The plugin now registers its own Folding Levels toolbar button. Remove the
# settings-based item that earlier builds of this project added, so the button
# is not offered twice. fast01's item keeps its own title and is not touched.
toolbar_items = settings.get("editor.customToolbarItems")
if isinstance(toolbar_items, list):
    toolbar_items[:] = [
        item for item in toolbar_items
        if not (isinstance(item, dict) and item.get("menuName") == "Folding Levels")
    ]

with open(settings_path, "w") as fh:
    json.dump(settings, fh, indent=2)
    fh.write("\n")

print(f"extensions.json: {ext_id} enabled")
print(f"settings.json: {key} ensured")
PY

echo
echo "Backups: $BACKUP_DIR"
echo "SHA-256: $HASH"
echo
echo "Installed v$VERSION. Quit and relaunch MarkEdit, then:"
echo "  - choose a theme under Extensions > Preview and Export"
echo "  - add the Folding Levels button via View > Customize Toolbar (optional)"

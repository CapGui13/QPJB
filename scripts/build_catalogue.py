#!/usr/bin/env python3
"""Reconstruit le catalogue public de QPJB sans appel à l'API GitHub côté visiteurs."""
import json
import hashlib
import subprocess
from pathlib import Path
from urllib.parse import quote

root = Path(__file__).resolve().parents[1]
def pbn_sort_key(path: Path):
    """Trie B9 avant B10, sans modifier les noms ni l'ordre des autres fichiers."""
    prefix = path.stem.split(" - ", 1)[0]
    if prefix[:1].casefold() == "b" and prefix[1:].isdigit():
        return (0, int(prefix[1:]), path.name.casefold())
    return (1, 0, path.name.casefold())

# Preserve stable filenames and download URLs for previously published PBNs.
PBN_DISPLAY_NAMES = {("Séance 2-02", "B3 - 4SA - double coupe.pbn"): "B3 - 4C - double coupe.pbn"}
def pbn_entry(folder: Path, f: Path):
    entry = {"name": f.name, "download_url": "./" + quote(folder.name, safe="") + "/" + quote(f.name, safe="")}
    alias = PBN_DISPLAY_NAMES.get((folder.name, f.name))
    if alias:
        entry["displayName"] = alias
    return entry

seances = []
for folder in sorted(root.iterdir(), key=lambda p: (not p.name.casefold().startswith("séance "), p.name.casefold())):
    if not folder.is_dir() or folder.name.startswith(".") or folder.name in {"Docs", "scripts"}:
        continue
    fichiers = [
        pbn_entry(folder, f)
        for f in sorted(folder.iterdir(), key=pbn_sort_key)
        if f.is_file() and f.suffix.lower() == ".pbn"
    ]
    # Le marqueur permet de publier une séance encore vide sans faux PBN.
    if fichiers or (folder / ".seance-vide").is_file():
        seances.append({"folder": folder.name, "fichiers": fichiers})

docs = root / "Docs"
extensions = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"}
def image_entry(f):
    url = "./Docs/" + quote(f.name, safe="")
    digest = hashlib.sha256(f.read_bytes()).hexdigest()
    entry = {"name": f.name, "url": url, "fullUrl": url + "?v=" + digest}
    if f.suffix.lower() in {".jpg", ".jpeg", ".png", ".gif", ".webp"}:
        entry["thumb"] = "./media/thumbs/v1-" + digest + ".webp"
    return entry

images = [
    image_entry(f)
    for f in sorted(docs.iterdir(), key=lambda p: p.name.casefold())
    if f.is_file() and f.suffix.lower() in extensions
] if docs.is_dir() else []
cfg_path = root / "config.json"
cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}
catalogue = {
    "version": 1,
    "seances": seances,
    "images": images,
    "playLinks": cfg.get("links", {}),
    "descMap": cfg.get("descriptions", {})
}
if not seances:
    raise SystemExit("Aucune séance PBN détectée : catalogue non remplacé")
(root / "catalogue.json").write_text(
    json.dumps(catalogue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
# Fichier de version léger, publié avec les autres ressources GitHub Pages.
# Une modification de code/données déclenche ce workflow et une nouvelle révision.
revision = subprocess.check_output(
    ["git", "rev-parse", "HEAD"], cwd=root, text=True
).strip()
(root / "site-version.json").write_text(
    json.dumps({"revision": revision}, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print(f"Catalogue QPJB : {len(seances)} séances, {len(images)} documents ; version {revision[:12]}")

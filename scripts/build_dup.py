#!/usr/bin/env python3
"""DUP Dealer4/Duplimate exports from the same verified catalogue used by QPJB."""
import hashlib
import html
import json
import re
import unicodedata
import zipfile
from pathlib import Path
from urllib.parse import unquote

RANKS = "AKQJT98765432"
SEATS = "NESW"
SUIT_MARKERS = (6, 3, 4, 5)
ZIP_NAME = "QPJB_Seances_DUP.zip"


def read_deal(path):
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"(?m)^[ \t]*%[^\r\n]*", "", text)
    text = re.sub(r"\{[^}]*\}|;[^\r\n]*", "", text)
    matches = re.findall(r'(?mi)^[ \t]*\[Deal[ \t]+"([^"\r\n]+)"[ \t]*\][ \t]*$', text)
    if len(matches) != 1 or len(re.findall(r"(?mi)^[ \t]*\[Deal\b", text)) != 1:
        raise ValueError(f"{path}: exactly one complete Deal expected")
    match = re.fullmatch(r"([NESW]):\s*(.+)", matches[0])
    if not match:
        raise ValueError(f"{path}: invalid Deal direction")
    hands = match[2].split()
    if len(hands) != 4:
        raise ValueError(f"{path}: four hands expected")
    result = [None] * 4
    seen = set()
    for i, hand in enumerate(hands):
        suits = hand.split(".")
        if len(suits) != 4:
            raise ValueError(f"{path}: four suits expected")
        suits = ["" if suit == "-" else suit for suit in suits]
        cards = []
        for suit, ranks in enumerate(suits):
            for rank in ranks:
                if rank not in RANKS:
                    raise ValueError(f"{path}: invalid rank {rank}")
                card = 13 * suit + RANKS.index(rank) + 1
                if card in seen:
                    raise ValueError(f"{path}: duplicate card {card}")
                seen.add(card)
                cards.append(card)
        if len(cards) != 13:
            raise ValueError(f"{path}: 13 cards expected per hand")
        result[(SEATS.index(match[1]) + i) % 4] = tuple(sorted(cards))
    if seen != set(range(1, 53)):
        raise ValueError(f"{path}: incomplete deck")
    return tuple(result)


def encode_record(hands, first, last):
    # BRI: 39 two-digit numbers for N/E/S. W is implied.
    bri = "".join(f"{card:02d}" for hand in hands[:3] for card in hand).encode("ascii")
    # DGE: all four hands in NESW/SHDC, 17 bytes per hand.
    dge = b"".join(bytes([marker]) + "".join(RANKS[(card-1)%13] for card in hand
                    if (card-1)//13 == suit).encode("ascii")
                   for hand in hands for suit, marker in enumerate(SUIT_MARKERS))
    # Actual FFB DUP convention: two flags, first board (3), copies (2), last board (3).
    control = f"YN{first:<3}1 {last:<3}".encode("ascii")
    if (len(bri), len(dge), len(control)) != (78, 68, 10):
        raise ValueError("Invalid DUP record size")
    return bri + dge + control


def filename(folder):
    if folder == "SDE Nov 26":
        return "QPJB_SDE_Novembre_2026.dup"
    slug = unicodedata.normalize("NFKD", folder).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^A-Za-z0-9-]+", "_", slug).strip("_")
    if not slug:
        raise ValueError(f"Invalid session name: {folder}")
    return f"QPJB_{slug}.dup"


def sessions(root):
    catalogue = json.loads((root / "catalogue.json").read_text(encoding="utf-8"))
    used = set()
    for session in catalogue["seances"]:
        folder = session["folder"]
        name = filename(folder)
        if name.casefold() in used:
            raise ValueError(f"Duplicate DUP filename: {name}")
        used.add(name.casefold())
        entries = session["fichiers"]
        hands = []
        numbers = []
        for entry in entries:
            path = root / folder / entry["name"]
            if path.parent != root / folder or path.is_symlink() or not path.is_file():
                raise ValueError(f"Unsafe PBN source: {path}")
            if unquote(entry["download_url"]) != "./" + folder + "/" + entry["name"]:
                raise ValueError(f"Unexpected catalogue link: {path}")
            hands.append(read_deal(path))
            match = re.match(r"^B(\d+)(?:\s|\.|$)", entry["name"], re.I)
            numbers.append(int(match[1]) if match else None)
        count = len(hands)
        if count > 999:
            raise ValueError(f"Too many DUP boards: {folder}")
        # Preserve a contiguous numbered range; DUP cannot encode gaps.
        first = numbers[0] if count and numbers[0] is not None else 1
        if not (1 <= first <= 999 and first + count - 1 <= 999 and
                numbers == list(range(first, first + count))):
            first = 1
        yield folder, catalogue["descMap"].get(folder, ""), name, hands, first


def link(name, raw):
    digest = hashlib.sha256(raw).hexdigest()[:20]
    return f"{name}?v={digest}"


def build(root, out):
    target = out / "DUP"
    target.mkdir()
    rows, exports = [], {}
    count = 0
    esc = html.escape
    previous_group = None
    session_count = 0
    for folder, description, name, hands, first in sessions(root):
        match = re.match(r"^Séance (\d+)-(\d+)(?: .+)?$", folder, re.I)
        group = int(match[1]) if match and int(match[1]) in (1, 2) else 3
        if previous_group is not None and previous_group != group:
            rows.append('<li class="seance-separator" role="separator"></li>')
        previous_group = group
        session_count += 1
        n = len(hands)
        count += n
        if n:
            raw = b"".join(encode_record(h, first, first+n-1) for h in hands)
            (target/name).write_bytes(raw)
            exports[name] = raw
            button = f'<a class="dup-button" href="{link(name, raw)}" download="{name}" aria-label="Télécharger le DUP — {esc(folder, quote=True)}">DUP</a>'
        else:
            button = '<span class="dup-button disabled" aria-disabled="true">DUP</span>'
        detail = f"{n} donne{'s' if n != 1 else ''}"
        rows.append(f'<li class="seance-card"><div class="seance-info"><div class="seance-num">{esc(folder)}</div>'
                    f'<div class="seance-desc">{esc(description)}</div><div class="seance-count">{detail}</div></div>{button}</li>')
    with zipfile.ZipFile(target/ZIP_NAME, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, raw in exports.items():
            info = zipfile.ZipInfo(name, date_time=(1980,1,1,0,0,0))
            archive.writestr(info, raw, compress_type=zipfile.ZIP_DEFLATED)
    zip_raw = (target/ZIP_NAME).read_bytes()
    template = (root/"scripts/dup-page.html").read_text(encoding="utf-8")
    page = template.replace("<!-- ROWS -->", "\n".join(rows)).replace(
        "%%SUMMARY%%", f"{session_count} séances · {count} donnes").replace("%%ZIP%%", link(ZIP_NAME, zip_raw))
    (target/"index.html").write_text(page, encoding="utf-8")
    print(f"DUP_EXPORT: {len(exports)} fichiers, {count} donnes")
    return {f"DUP/{name}" for name in (*exports, ZIP_NAME, "index.html")}


def verify(root, out):
    """Independently decode both representations and check the ZIP against disk."""
    target = out/"DUP"
    files = set()
    with zipfile.ZipFile(target/ZIP_NAME) as archive:
        assert archive.testzip() is None
        for folder, _, name, hands, first in sessions(root):
            if not hands:
                assert not (target/name).exists()
                continue
            raw = (target/name).read_bytes()
            assert archive.read(name) == raw and len(raw) == 156*len(hands), folder
            files.add(name)
            for i, expected in enumerate(hands):
                record = raw[156*i:156*(i+1)]
                assert record[:78].isdigit()
                numbers = [int(record[j:j+2]) for j in range(0,78,2)]
                assert len(set(numbers)) == 39 and all(1 <= c <= 52 for c in numbers)
                actual = [tuple(sorted(numbers[j:j+13])) for j in range(0,39,13)]
                actual.append(tuple(sorted(set(range(1,53)) - set(numbers))))
                assert tuple(actual) == expected, (folder,i,"BRI")
                for seat in range(4):
                    dge = record[78+17*seat:95+17*seat]
                    match = re.fullmatch(rb"\x06([AKQJT98765432]*)\x03([AKQJT98765432]*)\x04([AKQJT98765432]*)\x05([AKQJT98765432]*)", dge)
                    assert match, (folder,i,"DGE")
                    cards = sorted(13*suit+RANKS.index(rank)+1 for suit,ranks in enumerate(match.groups()) for rank in ranks.decode("ascii"))
                    assert tuple(cards) == expected[seat], (folder,i,seat)
                assert record[146:148] == b"YN" and record[151:153] == b"1 "
                assert int(record[148:151]) == first and int(record[153:156]) == first+len(hands)-1
        assert set(archive.namelist()) == files and len(archive.namelist()) == len(files)
    return {f"DUP/{name}" for name in (*files,ZIP_NAME,"index.html")}

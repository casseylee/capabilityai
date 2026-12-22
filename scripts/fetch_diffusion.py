"""Microsoft AI diffusion: share of people aged 15-64 who used a generative AI product, by economy.
Reads the newest country file in github.com/microsoft/ai-diffusion-report (MIT licence) and writes
data/diffusion_series.csv and data/diffusion_meta.json.

Microsoft gives economies with too little data their regional average. Those economies are not named,
but they share exactly the same values in every period. Any set of economies with identical values in
all periods is therefore listed as "regional" and left out of fits and rankings on the site."""
import csv
import io
import json
import re
import subprocess
import tempfile
import unicodedata
from collections import defaultdict

import pandas as pd

from common import COLS, DATA, economies

REPO = "https://github.com/microsoft/ai-diffusion-report"
ALIAS = {"south korea": "KOR", "taiwan": "TWN", "czech republic": "CZE", "slovakia": "SVK", "vietnam": "VNM", "egypt": "EGY",
         "iran": "IRN", "turkiye": "TUR", "turkey": "TUR", "cote d ivoire": "CIV", "gambia": "GMB", "venezuela": "VEN",
         "kyrgyzstan": "KGZ", "russia": "RUS", "congo": "COG", "congo drc": "COD", "laos": "LAO", "syria": "SYR",
         "somalia": "SOM", "yemen": "YEM", "hong kong": "HKG", "puerto rico": "PRI", "north korea": "PRK"}
END = {"H1": "06", "H2": "12", "Q1": "03", "Q2": "06", "Q3": "09", "Q4": "12"}


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]+", " ", s).strip()


def newest():
    """Name and content of the country file with the latest period."""
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a: subprocess.run(["git", *a], check=True, capture_output=True, timeout=180).stdout  # noqa: E731
        git("clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout", REPO, tmp)
        files = git("-C", tmp, "ls-tree", "--name-only", "HEAD", "data/").decode().split("\n")
        files = [f for f in files if re.match(r"data/AI_Diffusion_.*\.csv$", f)]

        def key(n):
            m = re.search(r"([QH])(\d)_?(20\d\d)", n)
            return (int(m[3]), int(END[m[1] + m[2]])) if m else (0, 0)
        name = max(files, key=key)
        return name.split("/")[-1], git("-C", tmp, "show", "HEAD:" + name)


def main():
    name, raw = newest()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("mac_roman")  # as published in 2026
    eco = economies()
    code = {norm(v["name"]): k for k, v in eco.items()} | ALIAS
    rows = list(csv.reader(io.StringIO(text)))
    periods = []
    for h in rows[0][1:]:
        m = re.match(r"([HQ]\d) (20\d\d)", h)
        periods.append((f"{m[2]}-{END[m[1]]}", f"{m[1]} {m[2]}"))
    out, missing, same = [], [], defaultdict(list)
    for r in rows[1:]:
        if not r or not r[0].strip():
            continue
        iso = code.get(norm(r[0]))
        if not iso or iso not in eco:
            missing.append(r[0])
            continue
        vals = [float(v.strip().rstrip("%")) if v.strip() else None for v in r[1:]]
        same[tuple(vals)].append(iso)
        out += [(iso, "ai_use", "M", p, v) for (p, _), v in zip(periods, vals) if v is not None]
    if len(out) < 300:
        raise RuntimeError("too few values; the file layout may have changed")
    pd.DataFrame(out, columns=COLS).to_csv(DATA / "diffusion_series.csv", index=False)
    regional = sorted(c for g in same.values() if len(g) > 1 for c in g)
    (DATA / "diffusion_meta.json").write_text(json.dumps(
        {"file": name, "periods": dict(periods), "regional": regional, "unmatched": missing}, indent=1, ensure_ascii=False))
    print(f"{name}: {len(out)} values; {len(regional)} regional estimates; unmatched: {missing}")


if __name__ == "__main__":
    main()

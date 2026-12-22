"""World Bank: the list of economies with income group and region (data/economies.json) and every
WDI indicator in the catalogue for all economies (data/wdi_series.csv)."""
import json
from concurrent.futures import ThreadPoolExecutor

import pandas as pd

from common import COLS, DATA, FIRST_YEAR, catalogue, get_json

API = "https://api.worldbank.org/v2/country"


def fetch_economies():
    rows = get_json(f"{API}/all?format=json&per_page=400")[1]
    eco = {r["id"]: {"name": r["name"].strip(), "income": r["incomeLevel"]["id"], "region": r["region"]["value"].strip()}
           for r in rows if r["region"]["id"] != "NA"}
    if len(eco) < 200:
        raise RuntimeError(f"only {len(eco)} economies returned")
    (DATA / "economies.json").write_text(json.dumps({"source": "World Bank country classification", "economies": eco}, indent=0, ensure_ascii=False))
    return eco


def fetch(code, keep):
    out, page = [], 1
    while True:
        js = get_json(f"{API}/all/indicator/{code}?format=json&per_page=20000&page={page}&date={FIRST_YEAR}:2035")
        out += [(x["countryiso3code"], code, "A", x["date"], x["value"]) for x in js[1] or []
                if x["value"] is not None and x["countryiso3code"] in keep]
        if page >= js[0]["pages"]:
            return out
        page += 1


def main():
    keep = set(fetch_economies())
    path = DATA / "wdi_series.csv"
    old = pd.read_csv(path, dtype={"period": str}) if path.exists() else pd.DataFrame(columns=COLS)

    def one(s):
        try:
            rows = fetch(s["id"], keep)
            if rows:
                print(f"{s['id']}: {len(rows)} values")
                return pd.DataFrame(rows, columns=COLS)
        except Exception as e:  # noqa: BLE001
            print(f"{s['id']}: failed ({e}); keeping previous values")
        return old[old["indicator"] == s["id"]]

    with ThreadPoolExecutor(4) as pool:
        parts = list(pool.map(one, catalogue("WDI")))
    pd.concat(parts, ignore_index=True).to_csv(path, index=False)


if __name__ == "__main__":
    main()

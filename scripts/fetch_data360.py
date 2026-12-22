"""World Bank Data360: IMF AI Preparedness Index, OECD.AI publications, Epoch AI notable models,
ITU data prices, smartphone prices and the GovTech index. Writes data/d360_series.csv."""
from concurrent.futures import ThreadPoolExecutor

import pandas as pd

from common import COLS, DATA, FIRST_YEAR, catalogue, economies, get_json

URL = "https://data360api.worldbank.org/data360/data?DATABASE_ID={db}&INDICATOR={code}&skip={skip}"


def fetch(s, keep):
    rows, skip = [], 0
    while True:
        js = get_json(URL.format(db=s["db"], code=s["code"], skip=skip))
        rows += js["value"]
        skip += len(js["value"])
        if skip >= js["count"] or not js["value"]:
            break
    flt, out = s.get("filter", {}), {}
    for r in rows:
        if r["REF_AREA"] not in keep or r["REF_AREA"] in s.get("drop", []) or r["OBS_VALUE"] in (None, "") or int(r["TIME_PERIOD"][:4]) < FIRST_YEAR:
            continue
        if any(r.get(k) != v for k, v in flt.items()):
            continue
        key = (r["REF_AREA"], s["id"], "A", r["TIME_PERIOD"][:4])
        if key in out:
            raise RuntimeError(f"duplicate value for {key}: the filter in indicators.json is too loose")
        out[key] = round(float(r["OBS_VALUE"]) * s.get("scale", 1), 6)
    return [(*k, v) for k, v in out.items()]


def main():
    keep = set(economies())
    path = DATA / "d360_series.csv"
    old = pd.read_csv(path, dtype={"period": str}) if path.exists() else pd.DataFrame(columns=COLS)

    def one(s):
        try:
            rows = fetch(s, keep)
            if rows:
                print(f"{s['id']}: {len(rows)} values")
                return pd.DataFrame(rows, columns=COLS)
        except Exception as e:  # noqa: BLE001
            print(f"{s['id']}: failed ({e}); keeping previous values")
        return old[old["indicator"] == s["id"]]

    with ThreadPoolExecutor(4) as pool:
        parts = list(pool.map(one, catalogue("D360")))
    pd.concat(parts, ignore_index=True).to_csv(path, index=False)


if __name__ == "__main__":
    main()

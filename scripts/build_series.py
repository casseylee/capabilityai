"""Merge the source files, keep the economies in data/coverage.json, and write what the site reads:
  data/series.csv     every series (economies shown, benchmarks, regional and world figures)
  data/analysis.json  AI use fitted on income across all measured economies in the world
  data/meta.json      last refresh and latest period of each indicator"""
import json
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from common import COLS, DATA


def group_series(how, d, members, w):
    """Figures by period for a group of economies. A gap in an economy's data is filled with its last value
    for up to three periods, so that averages do not jump when a large economy skips a year; at least half
    the group must have reported in the period itself."""
    raw = d.pivot(index="period", columns="geo", values="value").sort_index()
    if how == "sum":
        return raw.sum(axis=1, min_count=1)
    full = raw.ffill(limit=3)
    if how == "median":
        n, need = len(members), max(3, 0.6 * len(members))
        ok = (full.count(axis=1) >= need) & (raw.count(axis=1) >= n / 2)
        return full.median(axis=1)[ok]
    ww = w.reindex(full.columns).fillna(0)
    total = w.reindex(members).sum()
    got = full.notna().mul(ww, axis=1).sum(axis=1)
    ok = (got >= 0.8 * total) & (raw.notna().mul(ww, axis=1).sum(axis=1) >= 0.5 * total)
    return (full.mul(ww, axis=1).sum(axis=1) / got)[ok]


def main():
    cat = json.loads((DATA / "indicators.json").read_text())["indicators"]
    cov = json.loads((DATA / "coverage.json").read_text())
    dif = json.loads((DATA / "diffusion_meta.json").read_text())
    df = pd.concat([pd.read_csv(DATA / f, dtype={"period": str}) for f in
                    ["wdi_series.csv", "d360_series.csv", "diffusion_series.csv"]], ignore_index=True)[COLS]
    df["value"] = df["value"].astype(float)

    def latest(i):
        return df[df.indicator == i].sort_values("period").groupby("geo").value.last()

    groups = {r["code"]: list(r["economies"]) for r in cov["regions"]}
    groups[cov["region_code"]] = [c for g in groups.values() for c in g]
    groups[cov["world_code"]] = None  # every economy that ever reports the indicator
    w = latest("SP.POP.1564.TO")

    extra = []
    for s in cat:
        if s["agg"] == "ratio":
            continue
        d = df[df.indicator == s["id"]]
        for g, members in groups.items():
            mem = members if members is not None else [c for c in d.geo.unique()]
            if s["agg"] == "popw" and members is None:
                mem = list(w.index)
            dg = d[d.geo.isin(mem)]
            if not dg.empty:
                extra += [(g, s["id"], s["freq"], per, v) for per, v in group_series(s["agg"], dg, mem, w).items()]
    df = pd.concat([df, pd.DataFrame(extra, columns=COLS)], ignore_index=True)

    # publications per million people, for economies and groups
    pop = df[df.indicator == "SP.POP.TOTL"].set_index(["geo", "period"]).value.to_dict()
    pubs = df[df.indicator == "ai_pubs"].copy()
    pubs["value"] = [v / pop[(g, p)] * 1e6 if (g, p) in pop else np.nan for g, p, v in zip(pubs.geo, pubs.period, pubs.value)]
    pubs["indicator"] = "ai_pubs_pm"
    df = pd.concat([df, pubs.dropna()], ignore_index=True)

    # AI use = a + b ln(GDP per person), on every economy Microsoft measures directly
    use = df[df.indicator == "ai_use"]
    per = use.period.max()
    y = use[use.period == per].set_index("geo").value
    x = latest("NY.GDP.PCAP.PP.KD")
    ids = [g for g in y.index if g in x.index and g not in groups and g not in dif["regional"]]
    lx, yy = np.log(x[ids].values), y[ids].values
    b, a = np.polyfit(lx, yy, 1)
    fit = a + b * lx
    r2 = 1 - ((yy - fit) ** 2).sum() / ((yy - yy.mean()) ** 2).sum()
    shown = set(groups[cov["region_code"]]) | set(cov["benchmarks"])
    res = {g: round(float(v), 2) for g, v in zip(ids, yy - fit) if g in shown}
    (DATA / "analysis.json").write_text(json.dumps({"use_income": {
        "period": per, "a": round(float(a), 4), "b": round(float(b), 4), "r2": round(float(r2), 3), "n": len(ids),
        "residuals": dict(sorted(res.items(), key=lambda t: -t[1]))}}, indent=1))

    df = df[df.geo.isin(shown | set(groups))].sort_values(["indicator", "geo", "period"])
    df["value"] = df["value"].map(lambda v: float(f"{v:.7g}"))
    df.to_csv(DATA / "series.csv", index=False)
    (DATA / "meta.json").write_text(json.dumps({
        "last_refresh": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "rows": int(len(df)),
        "latest_period": {i: str(g.period.max()) for i, g in df.groupby("indicator")}}, indent=1))
    print(f"series.csv: {len(df)} rows, {df.indicator.nunique()} indicators; fit r2 {r2:.2f} on {len(ids)}")


if __name__ == "__main__":
    main()

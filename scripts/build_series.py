"""Merge the source files, keep the economies in data/coverage.json, and write what the site reads:
  data/series.csv     every series (economies shown, benchmarks, regional and world figures)
  data/analysis.json  AI use fitted on income, and the four-layer scores and tests, across all measured economies
  data/meta.json      last refresh and latest period of each indicator"""
import json
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from common import COLS, DATA, economies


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


def ols(y, xs):
    """Least squares with a constant. Returns the constant, slopes, their t-statistics and R squared."""
    X = np.column_stack([np.ones(len(y)), *xs])
    b, *_ = np.linalg.lstsq(X, y, rcond=None)
    e = y - X @ b
    se = np.sqrt(np.diag(np.linalg.inv(X.T @ X)) * (e @ e) / (len(y) - X.shape[1]))
    return b, b / se, 1 - (e @ e) / ((y - y.mean()) ** 2).sum()


def ceiling(x, y):
    """Necessary condition analysis: share of the scatter's area that is empty above a stepped ceiling line."""
    o = np.lexsort((-y, x))
    top = np.maximum.accumulate(y[o])
    return ((top[-1] - top[:-1]) * np.diff(x[o])).sum() / (np.ptp(x) * np.ptp(y))


def necessary(L):
    """Necessary condition analysis of each pair of layers, net of income, with a permutation p-value."""
    rng, out = np.random.default_rng(1), {}
    for x, y in ["FR", "FC", "FD", "RC", "RD", "CD"]:
        z = L[[x, y, "g"]].dropna()
        net = []
        for v in (x, y):
            b, a = np.polyfit(z.g, z[v], 1)
            net.append((z[v] - a - b * z.g).values)
        d = ceiling(*net)
        p = np.mean([ceiling(net[0], rng.permutation(net[1])) >= d for _ in range(3000)])
        out[f"{x}>{y}"] = {"raw": round(float(ceiling(z[x].values, z[y].values)), 2), "net": round(float(d), 2), "p": round(float(p), 3), "n": len(z)}
    return out


def scaled(s, log=False):
    """0 to 10 between the 2nd and 98th percentile of all economies."""
    s = np.log(s.clip(lower=1e-3)) if log else s
    lo, hi = s.quantile(0.02), s.quantile(0.98)
    return (10 * (s - lo) / (hi - lo)).clip(0, 10)


def layers(latest, regional, shown, countries):
    """The four layers of the paper in data/paper.json, rebuilt from sources that can be updated every month,
    and its tests rerun on every economy with data. F foundations, R readiness, C capabilities, D diffusion."""
    g = np.log(latest("NY.GDP.PCAP.PP.KD", "2015"))
    parts = {
        "F": [scaled(latest("IT.NET.USER.ZS", "2015")), scaled(latest("IT.NET.BBND.P2", "2015")), scaled(latest("IT.NET.SECR.P6", "2015"), log=True)],
        "R": [latest("aipi", "2015") * 10, scaled(latest("SE.TER.ENRR", "2015"))],
        "C": [scaled(latest("GB.XPD.RSDV.GD.ZS", "2015")), scaled(latest("BX.GSR.CCIS.ZS", "2015"))],
        "D": [latest("ai_use", "2015").drop(regional, errors="ignore") / 10]}
    L = pd.DataFrame({k: pd.concat(v, axis=1).mean(axis=1, skipna=False) for k, v in parts.items()} | {"g": g})
    L = L[L.index.isin(countries)]

    tests = {}
    for y, xs in [("R", "F"), ("C", "R"), ("D", "F"), ("D", "R"), ("D", "C"), ("C", "F"), ("D", "CR"), ("D", "g"), ("C", "g"),
                  ("D", "Fg"), ("D", "Rg"), ("D", "Cg"), ("C", "Rg")]:
        z = L[[y, *xs]].dropna()
        b, t, r2 = ols(z[y].values, [z[x].values for x in xs])
        tests[f"{xs[0]}>{y}" + (f"|{xs[1]}" if len(xs) > 1 else "")] = {
            "a": round(float(b[0]), 3), "b": round(float(b[1]), 3), "t": round(float(t[1]), 1), "r2": round(float(r2), 3), "n": len(z)}

    # The paper's own scores, limited to the economies it lists with all four layers.
    common = json.loads((DATA / "paper.json").read_text())["layers"]["scores"]
    C = pd.DataFrame.from_dict(common, orient="index", columns=list("FRCD"))
    C["g"] = g

    S = L[L.index.isin(shown)][["F", "R", "C", "D"]].dropna(how="all")
    return {"scores": {k: [None if np.isnan(v) else round(float(v), 2) for v in r] for k, r in zip(S.index, S.values)}, "ols": tests,
            "nca": necessary(L), "nca_common": necessary(C)}


def main():
    cat = json.loads((DATA / "indicators.json").read_text())["indicators"]
    cov = json.loads((DATA / "coverage.json").read_text())
    dif = json.loads((DATA / "diffusion_meta.json").read_text())
    df = pd.concat([pd.read_csv(DATA / f, dtype={"period": str}) for f in
                    ["wdi_series.csv", "d360_series.csv", "diffusion_series.csv"]], ignore_index=True)[COLS]
    df["value"] = df["value"].astype(float)

    def latest(i, since=""):
        return df[(df.indicator == i) & (df.period >= since)].sort_values("period").groupby("geo").value.last()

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
        "residuals": dict(sorted(res.items(), key=lambda t: -t[1]))},
        "layers": layers(latest, dif["regional"], shown, set(economies()))}, indent=1))

    df = df[df.geo.isin(shown | set(groups))].sort_values(["indicator", "geo", "period"])
    df["value"] = df["value"].map(lambda v: float(f"{v:.7g}"))
    df.to_csv(DATA / "series.csv", index=False)
    (DATA / "meta.json").write_text(json.dumps({
        "last_refresh": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "rows": int(len(df)),
        "latest_period": {i: str(g.period.max()) for i, g in df.groupby("indicator")}}, indent=1))
    print(f"series.csv: {len(df)} rows, {df.indicator.nunique()} indicators; fit r2 {r2:.2f} on {len(ids)}")


if __name__ == "__main__":
    main()

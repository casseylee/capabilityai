"""Shared helpers: polite HTTP with retries, and the rule that a failed source keeps its old values."""
import json
import time
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
COLS = ["geo", "indicator", "freq", "period", "value"]
FIRST_YEAR = 2005


def get(url, tries=3, timeout=90):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "capabilityai-observatory"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            print(f"  attempt {k + 1} failed for {url[:110]}: {e}")
            if k == tries - 1:
                raise
            time.sleep(5 * (k + 1))


def get_json(url, **kw):
    return json.loads(get(url, **kw))


def catalogue(source):
    return [s for s in json.loads((DATA / "indicators.json").read_text())["indicators"] if s["source"] == source]


def economies():
    """Every World Bank economy plus any in coverage.json that the World Bank does not list (Taiwan)."""
    eco = json.loads((DATA / "economies.json").read_text())["economies"]
    for r in json.loads((DATA / "coverage.json").read_text())["regions"]:
        for iso, name in r["economies"].items():
            eco.setdefault(iso, {"name": name, "income": None, "region": None})
    return eco

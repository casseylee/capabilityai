# CapabilityAI: AI and Development Observatory

Public site at [capabilityai.org](https://capabilityai.org). It asks who in Asia can use, adapt and make artificial
intelligence, and what that means for development. It is built like [seasc.org](https://seasc.org) and
[myecons.com](https://myecons.com): a static site served by GitHub Pages, with no server, no database and no build
step, refreshed by GitHub Actions.

## What is in this repository

| Path | Role |
|---|---|
| `index.html`, `css/site.css` | Page shell and styles. |
| `js/app.js` | Loads the data, builds the navigation and routes between sections; chart helpers `ctx.line` and `ctx.bars`. |
| `js/charts.js` | Small SVG chart library (tooltips, table view, CSV download). |
| `js/sections/*.js` | One file per page of the site. |
| `data/coverage.json` | **Which economies the site covers, by region.** Edit this to change the coverage. |
| `data/indicators.json` | Catalogue of indicators. **Add a row here to add an indicator.** |
| `data/policy.json` | Laws, strategies and alliances, written by hand. |
| `data/paper.json` | Findings and derived figures from Cassey Lee's draft paper on AI in Asian manufacturing, entered by hand. The paper itself is not in this repository. |
| `data/series.csv`, `analysis.json`, `meta.json` | What the site reads. Rebuilt by the workflow; do not edit. |
| `data/*_series.csv`, `economies.json`, `diffusion_meta.json` | What each fetch script writes. |
| `scripts/fetch_*.py`, `scripts/build_series.py` | Download the sources and build the files above. |
| `.github/workflows/update-data.yml` | Data refresh: the 5th of each month, by hand, or when the catalogue, coverage or a script changes. |

## Changing the coverage

The scripts download every economy in the world; `data/coverage.json` decides which are shown. Add or remove
economies or regions there and commit. `benchmarks` are the comparison economies outside Asia: they appear only when a
reader adds them, and never count in Asian rankings or averages. The site's wording about Asia is in `js/sections/` and `index.html`.

## Adding an indicator

* **World Bank WDI:** add a row with the WDI code as `id` and `"source": "WDI"`.
* **World Bank Data360:** add a row with `"source": "D360"`, the `db` and `code`, and a `filter` if the series has several units.

Then use the `id` in a `ctx.line` or `ctx.bars` call in one of the sections.

## Previewing locally

```
python3 -m http.server
```
then open http://localhost:8000.

## Licences of the data

World Bank, Epoch AI and Global Digital Inclusion Partnership data are CC BY 4.0; OECD.AI publications are CC0;
Microsoft's AI diffusion data are under the MIT licence; ITU prices are CC BY-NC-SA 3.0 IGO (no commercial use).
PeeringDB's data-centre counts are left out because its terms do not allow republishing.

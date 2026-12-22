// CapabilityAI app shell: loads the data files, builds the navigation and routes between sections.
import { card, lineChart, barChart, scatter, groupedBars, empty, fmt } from "./charts.js";

import home from "./sections/home.js";
import layers from "./sections/layers.js";
import use from "./sections/use.js";
import foundations from "./sections/foundations.js";
import readiness from "./sections/readiness.js";
import making from "./sections/making.js";
import manufacturing from "./sections/manufacturing.js";
import work from "./sections/work.js";
import economies from "./sections/economies.js";
import policy from "./sections/policy.js";
import methods from "./sections/methods.js";
import download from "./sections/download.js";

const SECTIONS = [home, layers, foundations, readiness, use, making, manufacturing, work, economies, policy, methods, download];
const TITLE = "CapabilityAI: AI and Development Observatory";

function xOf(period, freq) {
  const y = +period.slice(0, 4);
  return freq === "M" ? y + +period.slice(5, 7) / 12 : y;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/), head = lines.shift().split(",");
  return lines.map(l => Object.fromEntries(l.split(",").map((v, i) => [head[i], v])));
}

async function getJSON(path, fallback) {
  try { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw 0; return await r.json(); } catch { return fallback; }
}

async function load() {
  const [cat, cov, meta, dif, analysis, paper, csv] = await Promise.all([
    getJSON("data/indicators.json", { indicators: [] }),
    getJSON("data/coverage.json", { regions: [], benchmarks: {} }),
    getJSON("data/meta.json", null),
    getJSON("data/diffusion_meta.json", { periods: {}, regional: [] }),
    getJSON("data/analysis.json", {}),
    getJSON("data/paper.json", null),
    fetch("data/series.csv", { cache: "no-cache" }).then(r => r.ok ? r.text() : "").catch(() => ""),
  ]);
  const byKey = new Map();
  if (csv) for (const r of parseCSV(csv)) {
    const k = r.indicator + "|" + r.geo;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push({ x: xOf(r.period, r.freq), label: r.freq === "M" ? (dif.periods[r.period] || r.period) : r.period, value: +r.value });
  }
  for (const arr of byKey.values()) arr.sort((a, b) => a.x - b.x);
  return { cat, cov, meta, dif, analysis, paper, byKey, ind: Object.fromEntries(cat.indicators.map(s => [s.id, s])) };
}

const file = t => t.replace(/<[^>]+>/g, "").replace(/\W+/g, "_");
const SRC = { WDI: "World Bank WDI", MSFT: "Microsoft AI Economy Institute" };

function makeCtx(D) {
  const { cov } = D, names = { [cov.region_code]: cov.name, [cov.world_code]: "World", ...cov.benchmarks }, regionOf = {};
  cov.regions.forEach(r => { names[r.code] = r.name; for (const [k, v] of Object.entries(r.economies)) { names[k] = v; regionOf[k] = r.code; } });
  const ctx = {
    ...D, regionOf,
    all: Object.keys(regionOf),
    others: Object.keys(cov.benchmarks), // comparison economies outside Asia
    regions: cov.regions.map(r => r.code),
    ASIA: cov.region_code, WORLD: cov.world_code,
    region: null, // region highlighted across the site; null = none
    compare: false, // whether charts also show the comparison economies
    get shown() { return ctx.compare ? [...ctx.all, ...ctx.others] : ctx.all; },
    on: g => !!regionOf[g] && (!ctx.region || regionOf[g] === ctx.region), // drawn in colour
    place: g => regionOf[g] ? names[regionOf[g]] : "Outside " + cov.name,
    name: g => names[g] || g,
    link: g => regionOf[g] ? `<a href="#economies/${g}">${names[g]}</a>` : names[g] || g,
    get: (id, g) => D.byKey.get(id + "|" + g) || [],
    latest: (id, g) => (D.byKey.get(id + "|" + g) || []).at(-1) || null,
    // Latest value unless it is more than `years` older than the newest one for that indicator.
    recent(id, g, years = 4) {
      const p = ctx.latest(id, g), top = parseInt(D.meta?.latest_period[id]);
      return p && (!top || p.x >= top - years) ? p : null;
    },
    the: g => (["ARE", "PHL", "MDV", "USA", "GBR", "NLD"].includes(g) ? "the " : "") + names[g],
    estimated: g => D.dif.regional.includes(g),
    sourceNote: ids => {
      const s = [...new Set(ids.map(i => D.ind[i]).filter(Boolean).map(i => i.source === "D360" ? (i.origin === "World Bank" ? "World Bank Data360" : `${i.origin}, via World Bank Data360`) : i.source === "CAI" ? "CapabilityAI, from OECD.AI and World Bank data" : SRC[i.source]))];
      return s.length ? "Source: " + s.join("; ") + "." : "";
    },
    // Latest values of one indicator for the economies shown, largest first; values over ten years old are dropped.
    ranking(id, { skipEstimated = false, among = ctx.all } = {}) {
      return among.filter(g => !(skipEstimated && ctx.estimated(g))).map(g => ({ g, p: ctx.recent(id, g, 10) })).filter(d => d.p).sort((a, b) => b.p.value - a.p.value);
    },
    // Line chart: one indicator over several geographies.
    line(parent, { title, id, geos, subtitle, note = "", from, zero, wide }) {
      const s = D.ind[id];
      const c = card(parent, { title, subtitle: subtitle ?? s.unit, note: [note, ctx.sourceNote([id])].filter(Boolean).join(" "), wide });
      lineChart(c, geos.map(g => ({ name: ctx.name(g), points: ctx.get(id, g).filter(p => !from || p.x >= from) })), { unit: s.unit, file: file(title), zero });
      return c;
    },
    // Ranking of every economy shown, latest value; the highlighted region is in colour.
    bars(parent, { title, id, note = "", asc = false, skipEstimated = false }) {
      const s = D.ind[id], rows = ctx.ranking(id, { skipEstimated, among: ctx.shown });
      if (asc) rows.reverse();
      const yrs = rows.map(r => r.p.label).sort(), span = yrs[0] === yrs.at(-1) ? yrs[0] : `latest year, ${yrs[0]} to ${yrs.at(-1)}`;
      const c = card(parent, { title, subtitle: `${s.unit}; ${span}`, note: [note, ctx.sourceNote([id])].filter(Boolean).join(" ") });
      barChart(c, rows.map(({ g, p }) => ({ name: ctx.name(g), value: p.value, highlight: ctx.on(g), extra: `<div class="tu">${p.label} · ${ctx.place(g)}</div>` })), { unit: s.unit, file: file(title) });
      return c;
    },
    card, lineChart, barChart, scatter, groupedBars, empty, fmt,
  };
  // Region buttons; choosing one redraws the section with that region in colour.
  ctx.picker = redraw => {
    const d = document.createElement("div");
    d.className = "pick"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Highlight a region");
    d.innerHTML = `<span>Highlight</span>` + [[null, "All " + cov.name], ...cov.regions.map(r => [r.code, r.name])].map(([k, n]) => `<button type="button" data-r="${k || ""}" aria-pressed="${ctx.region === k}">${n}</button>`).join("");
    d.querySelectorAll("button").forEach(b => b.onclick = () => { ctx.region = b.dataset.r || null; redraw(); });
    const l = document.createElement("label");
    l.innerHTML = `<input type="checkbox"${ctx.compare ? " checked" : ""}> Add ${ctx.others.length} countries outside ${cov.name}, in grey`;
    l.firstChild.onchange = e => { ctx.compare = e.target.checked; redraw(); };
    d.append(l);
    return d;
  };
  return ctx;
}

async function main() {
  const D = await load(), ctx = makeCtx(D), main = document.getElementById("main");
  document.getElementById("refresh").textContent = D.meta ? `Data refreshed ${D.meta.last_refresh}` : "Awaiting first data refresh";
  const draw = keep => {
    const [id, ...rest] = (location.hash.slice(1) || "home").split("/"), sec = SECTIONS.find(s => s.id === id) || home;
    const y = scrollY;
    document.getElementById("nav").innerHTML = SECTIONS.map(s => `<a href="#${s.id}" class="${s === sec ? "on" : ""}"${s === sec ? ' aria-current="page"' : ""}>${s.title}</a>`).join("");
    document.title = (sec === home ? "" : sec.title + " · ") + TITLE;
    main.innerHTML = "";
    sec.render(main, ctx, rest.map(decodeURIComponent));
    const slot = main.querySelector("[data-picker]");
    if (slot) slot.replaceWith(ctx.picker(() => draw(true)));
    window.scrollTo(0, keep ? y : 0);
  };
  addEventListener("hashchange", () => draw());
  draw();
}

main();

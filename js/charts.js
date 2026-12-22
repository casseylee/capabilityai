// Small SVG chart library for CapabilityAI: line charts, horizontal bars, grouped bars and
// scatter plots, all with hover tooltips, a table view and CSV
// download. No dependencies.

const NS = "http://www.w3.org/2000/svg";
export const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)", "var(--s7)", "var(--s8)"];

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

export function fmt(v, unit = "") {
  if (v == null || !isFinite(v)) return "–";
  const a = Math.abs(v);
  if (unit === "models") return String(Math.round(v));
  let s;
  if (a >= 1e9) s = (v / 1e9).toFixed(1) + " billion";
  else if (a >= 1e6) s = (v / 1e6).toFixed(1) + " million";
  else if (a >= 1000) s = Math.round(v).toLocaleString("en-GB");
  else if (a >= 100) s = v.toFixed(0);
  else if (a >= 10) s = v.toFixed(1);
  else s = v.toFixed(unit.startsWith("index, 0 to 1") ? 3 : a < 1 && a > 0 ? 2 : 1);
  return s;
}

function niceTicks(lo, hi, n = 5) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || 10 * mag;
  const out = [];
  for (let t = Math.floor(lo / step + 1e-9) * step; t <= Math.ceil(hi / step - 1e-9) * step + 1e-9; t += step) out.push(+t.toFixed(10));
  out.step = step;
  return out;
}

function tickFmt(t, step) {
  if (Math.abs(t) >= 1e4) return fmt(t);
  const frac = String(+step.toPrecision(6)).split(".")[1] || "";
  const dec = Math.min(3, frac.length);
  return t.toFixed(dec);
}

function tooltip() {
  let t = document.querySelector(".tip");
  if (!t) { t = document.createElement("div"); t.className = "tip"; document.body.appendChild(t); }
  return t;
}
function showTip(html, evt) {
  const t = tooltip();
  t.innerHTML = html; t.style.display = "block";
  const pad = 14, w = t.offsetWidth, h = t.offsetHeight;
  let x = evt.clientX + pad, y = evt.clientY + pad;
  if (x + w > innerWidth - 8) x = evt.clientX - w - pad;
  if (y + h > innerHeight - 8) y = evt.clientY - h - pad;
  t.style.left = x + "px"; t.style.top = y + "px";
}
function hideTip() { tooltip().style.display = "none"; }

// A card: title, subtitle, chart area, notes, and Table / CSV buttons.
export function card(parent, { title, subtitle = "", note = "", wide = false, id = "" }) {
  const c = document.createElement("figure");
  c.className = "card chart-card" + (wide ? " wide" : "");
  if (id) c.id = id;
  c.innerHTML = `<figcaption><h3>${title}</h3>${subtitle ? `<p class="sub">${subtitle}</p>` : ""}</figcaption>
    <div class="plot"></div><div class="tablewrap" hidden></div>
    <div class="cardfoot"><p class="note">${note}</p><div class="btns">
    <button class="btn-table" type="button">Table</button><button class="btn-csv" type="button">CSV</button></div></div>`;
  parent.appendChild(c);
  return c;
}

function attachTableAndCsv(c, rows, header, filename) {
  const wrap = c.querySelector(".tablewrap"), plot = c.querySelector(".plot");
  c.querySelector(".btn-table").onclick = (e) => {
    const on = wrap.hidden;
    wrap.hidden = !on; plot.hidden = on;
    e.target.textContent = on ? "Chart" : "Table";
    if (on && !wrap.innerHTML) {
      wrap.innerHTML = `<table><thead><tr>${header.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
        rows.map(r => `<tr>${r.map(v => `<td>${typeof v === "number" ? fmt(v) : v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    }
  };
  c.querySelector(".btn-csv").onclick = () => {
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = filename + ".csv"; a.click();
  };
}

export function empty(c, msg = "Data will appear after the first data refresh.") {
  c.querySelector(".plot").innerHTML = `<p class="empty">${msg}</p>`;
  c.querySelector(".btns").hidden = true;
}

// series: [{name, points:[{x, label, value}]}]; opts: unit, bands, events, zero, height
export function lineChart(c, series, opts = {}) {
  series = series.filter(s => s.points && s.points.length);
  if (!series.length) return empty(c);
  const plot = c.querySelector(".plot");
  const draw = () => {
    plot.innerHTML = "";
    const W = Math.max(plot.clientWidth || 600, 280), H = opts.height || 260;
    const direct = series.length > 1 && series.length <= 4;
    const m = { l: 46, r: direct ? Math.min(130, 10 + 6.4 * Math.max(...series.map(s => s.name.length))) : 14, t: opts.bands ? 18 : 10, b: 26 };
    const xs = series.flatMap(s => s.points.map(p => p.x)), ys = series.flatMap(s => s.points.map(p => p.value));
    let x0 = Math.min(...xs), x1 = Math.max(...xs);
    if (x0 === x1) { x0 -= 1; x1 += 1; }
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (opts.zero !== false && y0 > 0 && y0 < (y1 - y0) * 0.6) y0 = 0;
    if (y1 < 0) y1 = 0;
    const yt = niceTicks(y0, y1); y0 = Math.min(y0, yt[0]); y1 = Math.max(y1, yt[yt.length - 1]);
    const X = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r);
    const Y = y => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": c.querySelector("h3").textContent }, plot);

    (opts.bands || []).forEach((b, i) => {
      const a = Math.max(b.start, x0), z = Math.min(b.end + 1, x1);
      if (z <= a) return;
      el("rect", { x: X(a), y: m.t, width: X(z) - X(a), height: H - m.t - m.b, class: i % 2 ? "band b2" : "band b1" }, svg);
      if (X(z) - X(a) > 34) { const t = el("text", { x: (X(a) + X(z)) / 2, y: m.t - 5, class: "bandlab", "text-anchor": "middle" }, svg); t.textContent = b.label; }
    });
    yt.forEach(t => {
      el("line", { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: t === 0 ? "zero" : "grid" }, svg);
      const tx = el("text", { x: m.l - 6, y: Y(t) + 4, class: "tick", "text-anchor": "end" }, svg); tx.textContent = tickFmt(t, yt.step);
    });
    const xt = niceTicks(x0, x1, Math.max(3, Math.floor((W - m.l - m.r) / 70))).filter(t => t >= x0 && t <= x1 && (Number.isInteger(t) || x1 - x0 < 1.5));
    xt.forEach(t => { const tx = el("text", { x: X(t), y: H - 8, class: "tick", "text-anchor": "middle" }, svg); tx.textContent = Number.isInteger(t) ? t : t.toFixed(1); });
    (opts.events || []).forEach(e => {
      if (e.x < x0 || e.x > x1) return;
      el("line", { x1: X(e.x), x2: X(e.x), y1: m.t, y2: H - m.b, class: "event" }, svg);
    });
    const labs = [];
    series.forEach((s, i) => {
      const pts = [...s.points].sort((a, b) => a.x - b.x);
      let d = "", prev = null;
      const diffs = pts.slice(1).map((p, k) => p.x - pts[k].x).sort((a, b) => a - b);
      const step = diffs.length ? diffs[Math.floor(diffs.length / 2)] * 2 : 1; // join gaps up to 3x the median spacing
      pts.forEach((p, k) => {
        const joinPrev = prev && p.x - prev.x <= step * 1.5 + 1e-9, nx = pts[k + 1], joinNext = nx && nx.x - p.x <= step * 1.5 + 1e-9;
        d += (joinPrev ? "L" : "M") + X(p.x).toFixed(1) + "," + Y(p.value).toFixed(1);
        if (!joinPrev && !joinNext && pts.length > 1) el("circle", { cx: X(p.x), cy: Y(p.value), r: 3, style: `fill:${s.color || SERIES[i % 8]}` }, svg);
        prev = p;
      });
      el("path", { d, class: "line", style: `stroke:${s.color || SERIES[i % 8]}` }, svg);
      if (pts.length === 1) el("circle", { cx: X(pts[0].x), cy: Y(pts[0].value), r: 4, style: `fill:${s.color || SERIES[i % 8]}` }, svg);
      if (direct) { const last = pts[pts.length - 1]; labs.push({ x: X(last.x) + 5, y: Y(last.value) + 4, name: s.name }); }
    });
    labs.sort((a, b) => a.y - b.y);
    for (let k = 1; k < labs.length; k++) if (labs[k].y - labs[k - 1].y < 13) labs[k].y = labs[k - 1].y + 13;
    for (let k = labs.length - 2; k >= 0; k--) if (labs[k].y > labs[k + 1].y - 13) labs[k].y = labs[k + 1].y - 13;
    const lmax = Math.floor((m.r - 6) / 6.0);
    labs.forEach(l => { const t = el("text", { x: l.x, y: l.y, class: "dlabel" }, svg); t.textContent = l.name.length > lmax ? l.name.slice(0, lmax - 1) + "…" : l.name; });
    // hover layer
    const cross = el("line", { y1: m.t, y2: H - m.b, class: "cross", visibility: "hidden" }, svg);
    const dots = series.map((s, i) => el("circle", { r: 4, class: "hdot", style: `fill:${s.color || SERIES[i % 8]}`, visibility: "hidden" }, svg));
    const hit = el("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }, svg);
    hit.addEventListener("pointermove", evt => {
      const r = svg.getBoundingClientRect(), px = (evt.clientX - r.left) * W / r.width;
      const xv = x0 + (px - m.l) / (W - m.l - m.r) * (x1 - x0);
      let best = null;
      series.forEach(s => s.points.forEach(p => { if (!best || Math.abs(p.x - xv) < Math.abs(best.x - xv)) best = p; }));
      if (!best) return;
      cross.setAttribute("x1", X(best.x)); cross.setAttribute("x2", X(best.x)); cross.setAttribute("visibility", "visible");
      const rows = [];
      series.forEach((s, i) => {
        const p = s.points.find(q => Math.abs(q.x - best.x) < 1e-6);
        if (p) { dots[i].setAttribute("cx", X(p.x)); dots[i].setAttribute("cy", Y(p.value)); dots[i].setAttribute("visibility", "visible");
          rows.push(`<div><i style="background:${s.color || SERIES[i % 8]}"></i>${series.length > 1 ? s.name + ": " : ""}<b>${fmt(p.value, opts.unit || "")}</b></div>`); }
        else dots[i].setAttribute("visibility", "hidden");
      });
      const ev = (opts.events || []).find(e => Math.abs(e.x - best.x) < (opts.eventTol || 0.5));
      showTip(`<div class="tt">${best.label}</div>${rows.join("")}${opts.unit ? `<div class="tu">${opts.unit}</div>` : ""}${ev ? `<div class="te">${ev.title}</div>` : ""}`, evt);
    });
    hit.addEventListener("pointerleave", () => { hideTip(); cross.setAttribute("visibility", "hidden"); dots.forEach(d => d.setAttribute("visibility", "hidden")); });
  };
  draw();
  new ResizeObserver(() => { if (!plot.hidden) draw(); }).observe(plot);
  // legend when more than one series
  if (series.length > 1) {
    const lg = document.createElement("div"); lg.className = "legend";
    const seen = new Set();
    lg.innerHTML = series.map((s, i) => { const k = s.name.trim(); if (seen.has(k)) return ""; seen.add(k); return `<span><i style="background:${s.color || SERIES[i % 8]}"></i>${k}</span>`; }).join("");
    plot.after(lg);
  }
  const labels = [...new Set(series.flatMap(s => s.points.map(p => p.label)))].sort();
  const rows = labels.map(l => [l, ...series.map(s => (s.points.find(p => p.label === l) || {}).value ?? "")]);
  attachTableAndCsv(c, rows, ["Period", ...series.map(s => s.name)], (opts.file || "capabilityai"));
}

// items: [{name, value, highlight}] sorted as given
export function barChart(c, items, opts = {}) {
  items = items.filter(d => d.value != null && isFinite(d.value));
  if (!items.length) return empty(c);
  const plot = c.querySelector(".plot");
  const draw = () => {
    plot.innerHTML = "";
    const W = Math.max(plot.clientWidth || 600, 280), bh = 18, gap = 4;
    const m = { l: Math.min(Math.max(120, W * 0.36), Math.max(...items.map(d => d.name.length)) * 6.2 + 12), r: 52, t: 4, b: 4 };
    const maxc = Math.floor((m.l - 12) / 6.0), cut = t => t.length > maxc ? t.slice(0, maxc - 1) + "…" : t;
    const H = m.t + m.b + items.length * (bh + gap);
    const lo = Math.min(0, ...items.map(d => d.value)), hi = Math.max(0, ...items.map(d => d.value));
    const X = v => m.l + (v - lo) / ((hi - lo) || 1) * (W - m.l - m.r);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": c.querySelector("h3").textContent }, plot);
    items.forEach((d, i) => {
      const y = m.t + i * (bh + gap), a = X(Math.min(0, d.value)), z = X(Math.max(0, d.value));
      const nm = el("text", { x: m.l - 6, y: y + bh / 2 + 4, class: "tick" + (d.highlight ? " strong" : ""), "text-anchor": "end" }, svg); nm.textContent = cut(d.name);
      const r = el("rect", { x: a, y, width: Math.max(1, z - a), height: bh, rx: 3, class: "bar" + (d.highlight ? " hl" : "") }, svg);
      const v = el("text", { x: z + 4, y: y + bh / 2 + 4, class: "tick" }, svg); v.textContent = fmt(d.value, opts.unit || "");
      const show = evt => showTip(`<div class="tt">${d.name}</div><div><b>${fmt(d.value, opts.unit || "")}</b> ${opts.unit || ""}</div>${d.extra || ""}`, evt);
      r.addEventListener("pointermove", show); nm.addEventListener("pointermove", show);
      r.addEventListener("pointerleave", hideTip); nm.addEventListener("pointerleave", hideTip);
    });
    el("line", { x1: X(0), x2: X(0), y1: 0, y2: H, class: "zero" }, svg);
  };
  draw();
  new ResizeObserver(() => { if (!plot.hidden) draw(); }).observe(plot);
  attachTableAndCsv(c, items.map(d => [d.name, d.value]), ["Name", opts.unit || "Value"], opts.file || "capabilityai");
}

// Scatter. pts: [{label, x, y, on}]; "on" points are emphasised and labelled first.
// Labels that would overlap are left out; every point has a tooltip and a row in the table.
// opts.fit {a, b}: line y = a + b*x, on the log of x if opts.logx.
export function scatter(c, pts, opts = {}) {
  if (!pts.length) return empty(c);
  const plot = c.querySelector(".plot");
  const xf = opts.logx ? Math.log : (v => v);
  const draw = () => {
    plot.innerHTML = "";
    const W = Math.max(plot.clientWidth || 600, 280), H = opts.height || 380, m = { l: 46, r: 24, t: 10, b: 38 };
    const xs = pts.map(p => xf(p.x)), ys = pts.map(p => p.y);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(...ys);
    const px = (x1 - x0) * 0.05; x0 -= px; x1 += px;
    const yt = niceTicks(y0, y1); y0 = Math.min(y0, yt[0]); y1 = Math.max(y1, yt[yt.length - 1]);
    const X = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": c.querySelector("h3").textContent }, plot);
    yt.forEach(t => { el("line", { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: t === 0 ? "zero" : "grid" }, svg); const tx = el("text", { x: m.l - 6, y: Y(t) + 4, class: "tick", "text-anchor": "end" }, svg); tx.textContent = tickFmt(t, yt.step); });
    const raw = opts.logx ? [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000] : niceTicks(x0, x1, 5);
    let lastX = -99;
    raw.forEach(t => { const v = xf(t); if (v < x0 || v > x1 || X(v) - lastX < 46) return; lastX = X(v); const tx = el("text", { x: X(v), y: H - 20, class: "tick", "text-anchor": "middle" }, svg); tx.textContent = opts.logx ? t.toLocaleString("en-GB") : fmt(t); });
    if (opts.xlabel) { const t = el("text", { x: (m.l + W - m.r) / 2, y: H - 4, class: "tick", "text-anchor": "middle" }, svg); t.textContent = opts.xlabel; }
    if (opts.fit) {
      const f = v => opts.fit.a + opts.fit.b * v, xa = Math.max(x0, (y0 - opts.fit.a) / opts.fit.b);
      el("line", { x1: X(xa), x2: X(x1), y1: Y(f(xa)), y2: Y(f(x1)), class: "fit" }, svg);
    }
    const boxes = pts.map(p => ({ x: X(xf(p.x)) - 5, y: Y(p.y) - 5, w: 10, h: 10 }));
    const hits = b => boxes.some(o => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    const order = [...pts].sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0));
    const labels = [];
    order.forEach(p => {
      const cx = X(xf(p.x)), cy = Y(p.y);
      const d = el("circle", { cx, cy, r: 5, class: "sdot" + (p.on ? " on" : "") }, svg);
      const hit = el("circle", { cx, cy, r: 11, fill: "transparent" }, svg);
      hit.addEventListener("pointermove", evt => showTip(`<div class="tt">${p.label}</div><div>${opts.xname || "x"}: <b>${fmt(p.x)}</b></div><div>${opts.yname || "y"}: <b>${fmt(p.y)}</b></div>${p.extra || ""}`, evt));
      hit.addEventListener("pointerleave", hideTip);
      labels.push({ p, cx, cy });
    });
    labels.reverse().forEach(({ p, cx, cy }) => {
      const w = p.label.length * 5.8;
      const spot = [[8, 4], [-8 - w, 4], [-w / 2, -9], [-w / 2, 17]].map(([dx, dy]) => ({ x: cx + dx, y: cy + dy - 9, w, h: 11, ty: cy + dy }))
        .find(b => b.x > m.l && b.x + b.w < W - 2 && b.y > 0 && b.y + b.h < H - m.b && !hits(b));
      if (!spot) return;
      boxes.push(spot);
      const t = el("text", { x: spot.x, y: spot.ty, class: "tick small" + (p.on ? " strong" : ""), "pointer-events": "none" }, svg); t.textContent = p.label;
    });
  };
  draw();
  new ResizeObserver(() => { if (!plot.hidden) draw(); }).observe(plot);
  attachTableAndCsv(c, pts.map(p => [p.label, p.x, p.y]), ["Name", opts.xname || "x", opts.yname || "y"], opts.file || "scatter");
}

// Horizontal grouped bars: items [{name, values:[v1, v2, ...]}], groups ["2010", "2022"]
export function groupedBars(c, items, groups, opts = {}) {
  if (!items.length) return empty(c);
  const plot = c.querySelector(".plot");
  const draw = () => {
    plot.innerHTML = "";
    const W = Math.max(plot.clientWidth || 600, 280), bh = 12, gap = 9, G = groups.length;
    const m = { l: Math.min(Math.max(120, W * 0.4), Math.max(...items.map(d => d.name.length)) * 6.2 + 12), r: 60, t: 4, b: 4 };
    const maxc = Math.floor((m.l - 12) / 6.0), cut = t => t.length > maxc ? t.slice(0, maxc - 1) + "…" : t;
    const H = m.t + m.b + items.length * (G * bh + gap);
    const all = items.flatMap(d => d.values).filter(v => v != null);
    const lo = Math.min(0, ...all), hi = Math.max(0, ...all);
    const X = v => m.l + (v - lo) / ((hi - lo) || 1) * (W - m.l - m.r);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", "aria-label": c.querySelector("h3").textContent }, plot);
    items.forEach((d, i) => {
      const y0 = m.t + i * (G * bh + gap);
      const nm = el("text", { x: m.l - 6, y: y0 + G * bh / 2 + 4, class: "tick", "text-anchor": "end" }, svg); nm.textContent = cut(d.name);
      d.values.forEach((v, j) => {
        if (v == null) return;
        const y = y0 + j * bh, a = X(Math.min(0, v)), z = X(Math.max(0, v));
        const r = el("rect", { x: a, y, width: Math.max(1, z - a), height: bh - 1, rx: 2, style: `fill:${SERIES[j % 8]}` }, svg);
        const t = el("text", { x: z + 4, y: y + bh - 2, class: "tick small" }, svg); t.textContent = fmt(v, opts.unit || "");
        r.addEventListener("pointermove", evt => showTip(`<div class="tt">${d.name}</div>${d.values.map((w, k) => `<div><i style="background:${SERIES[k % 8]}"></i>${groups[k]}: <b>${fmt(w, opts.unit || "")}</b></div>`).join("")}${opts.unit ? `<div class="tu">${opts.unit}</div>` : ""}`, evt));
        r.addEventListener("pointerleave", hideTip);
      });
    });
    el("line", { x1: X(0), x2: X(0), y1: 0, y2: H, class: "zero" }, svg);
  };
  draw();
  new ResizeObserver(() => { if (!plot.hidden) draw(); }).observe(plot);
  const lg = document.createElement("div"); lg.className = "legend";
  lg.innerHTML = groups.map((g, i) => `<span><i style="background:${SERIES[i % 8]}"></i>${g}</span>`).join("");
  plot.after(lg);
  attachTableAndCsv(c, items.map(d => [d.name, ...d.values]), ["Name", ...groups], opts.file || "grouped");
}

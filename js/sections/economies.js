// Economy profiles. #economies shows the chooser; #economies/<ISO3> one economy.
const ROWS = [["Reach", ["EG.ELC.ACCS.ZS", "EG.USE.ELEC.KH.PC", "IT.NET.USER.ZS", "IT.NET.BBND.P2", "data_price", "phone_price"]],
  ["Readiness", ["SE.TER.ENRR", "SE.LPV.PRIM", "aipi", "aipi_infra", "aipi_human", "aipi_innov", "aipi_reg", "gtmi"]],
  ["Use", ["ai_use"]], ["Make and adapt", ["ai_pubs_pm", "GB.XPD.RSDV.GD.ZS", "TX.VAL.TECH.MF.ZS"]],
  ["Development", ["NY.GDP.PCAP.PP.KD", "NV.IND.MANF.ZS", "SL.GDP.PCAP.EM.KD", "BX.GSR.CCIS.ZS", "SL.SRV.EMPL.ZS", "SL.AGR.EMPL.ZS", "SL.EMP.SELF.ZS"]]];
const LOW = new Set(["data_price", "phone_price", "SE.LPV.PRIM"]); // lower is better, so rank 1 = lowest
let peer = ""; // economy to compare with, kept while the reader moves between profiles

export default {
  id: "economies", title: "Economies",
  render(main, ctx, [iso]) {
    const { fmt } = ctx;
    if (!ctx.regionOf[iso]) {
      main.innerHTML = `<h2 class="h">Economies</h2><p class="lede">Pick an economy to see where it stands on each step, from reach to development.</p>${
        ctx.cov.regions.map(r => `<h3>${r.name}</h3><p class="chips">${Object.entries(r.economies).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<a class="chip" href="#economies/${k}">${n}</a>`).join("")}</p>`).join("")}`;
      return;
    }
    const reg = ctx.regionOf[iso], nm = ctx.name(iso), an = ctx.analysis.use_income?.residuals?.[iso], u = ctx.latest("ai_use", iso);
    const tile = (id, l, suf = "") => { const p = ctx.latest(id, iso); return `<div class="tile"><b>${p ? fmt(p.value) + suf : "–"}</b><span>${l}<br><small>${p ? p.label : "no data"}</small></span></div>`; };
    const read = !u ? `Microsoft publishes no figure for AI use in ${nm}.` : ctx.estimated(iso) ? `The AI use figure for ${nm} is a regional average that Microsoft applies where it has too little data, so it says little about ${nm} itself.`
      : an == null ? "" : `AI use in ${nm} is ${Math.abs(an) < 2 ? "about what its income predicts" : `${fmt(Math.abs(an))} percentage points ${an > 0 ? "above" : "below"} what its income predicts`}.`;
    main.innerHTML = `<p class="crumb"><a href="#economies">Economies</a> › ${ctx.name(reg)}</p>
      <h2 class="h">${nm}</h2><div class="controls"><label>Economy <select id="s">${ctx.cov.regions.map(r => `<optgroup label="${r.name}">${Object.entries(r.economies).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${k}"${k === iso ? " selected" : ""}>${n}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <label>Compare with <select id="p"><option value="">no other economy</option>${[["Outside Asia", ctx.others], ["Asia", ctx.all]].map(([l, gs]) => `<optgroup label="${l}">${gs.filter(k => k !== iso).map(k => [k, ctx.name(k)]).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${k}"${k === peer ? " selected" : ""}>${n}</option>`).join("")}</optgroup>`).join("")}</select></label></div>
      ${read ? `<p class="lede">${read}</p>` : ""}
      <div class="tiles">${tile("ai_use", "of people aged 15–64 used generative AI", "%")}${tile("IT.NET.USER.ZS", "of people use the internet", "%")}${tile("aipi", "AI Preparedness Index, 0 to 1")}${tile("NY.GDP.PCAP.PP.KD", "GDP per person, 2021 international $")}</div>
      <div class="grid" id="g"></div>
      <h2 class="h">All measures</h2><div class="card scroll" id="t"></div>`;
    main.querySelector("#s").onchange = e => { location.hash = "economies/" + e.target.value; };
    main.querySelector("#p").onchange = e => { const y = scrollY; peer = e.target.value; main.innerHTML = ""; this.render(main, ctx, [iso]); scrollTo(0, y); };
    const g = main.querySelector("#g"), trio = [iso, reg, ctx.ASIA, ...(peer && peer !== iso ? [peer] : [])];
    if (u) {
      const c = ctx.card(g, { title: "Use of generative AI", subtitle: "% of people aged 15–64", note: ctx.sourceNote(["ai_use"]) }), per = ctx.get("ai_use", iso);
      ctx.groupedBars(c, per.map(p => ({ name: p.label, values: trio.map(k => ctx.get("ai_use", k).find(q => q.label === p.label)?.value) })), trio.map(ctx.name), { unit: "%", file: `${iso}_ai_use` });
    }
    if (ctx.latest("aipi_infra", iso) || ctx.latest("aipi_human", iso)) {
      const c = ctx.card(g, { title: "Readiness, by part", subtitle: "each part runs from 0 to 0.25; 2023", note: `Region and Asia show the median economy. ${ctx.sourceNote(["aipi"])}` });
      ctx.groupedBars(c, [["aipi_infra", "Digital infrastructure"], ["aipi_human", "Human capital"], ["aipi_innov", "Innovation"], ["aipi_reg", "Regulation"]].map(([id, n]) => ({ name: n, values: trio.map(k => ctx.latest(id, k)?.value) })), trio.map(ctx.name), { unit: "index, 0 to 0.25", file: `${iso}_readiness` });
    }
    if (ctx.get("IT.NET.USER.ZS", iso).length) ctx.line(g, { title: "Internet users", id: "IT.NET.USER.ZS", geos: trio });
    if (ctx.get("SL.GDP.PCAP.EM.KD", iso).length) ctx.line(g, { title: "Output per worker", id: "SL.GDP.PCAP.EM.KD", geos: trio });
    main.querySelector("#t").innerHTML = `<table><thead><tr><th>Measure</th><th>${nm}</th><th>${ctx.name(reg)}</th>${trio.slice(2).map(k => `<th>${ctx.name(k)}</th>`).join("")}<th>Rank in Asia</th><th>Year</th></tr></thead><tbody>${ROWS.map(([h, ids]) => `<tr><th colspan="${trio.length + 3}" scope="colgroup">${h}</th></tr>` + ids.map(id => {
      const p = ctx.latest(id, iso), rk = ctx.ranking(id, { skipEstimated: id === "ai_use" }); if (LOW.has(id)) rk.reverse();
      const i = rk.findIndex(d => d.p.value === p?.value), ranked = rk.some(d => d.g === iso); // ties share a rank
      return `<tr><td class="wrapok">${ctx.ind[id].label} <span class="muted">(${ctx.ind[id].unit})</span></td><td><b>${p ? fmt(p.value) : "–"}</b></td>${trio.slice(1).map(k => `<td>${ctx.recent(id, k) ? fmt(ctx.recent(id, k).value) : "–"}</td>`).join("")}<td class="nw">${ranked ? `${i + 1} of ${rk.length}` : "–"}</td><td class="nw">${p ? p.label : "–"}</td></tr>`;
    }).join("")).join("")}</tbody></table><p class="note">Economies with equal values share a rank. Rank 1 is the highest value, except for prices and learning poverty, where it is the lowest. How regional figures are made is in <a href="#methods">Methods</a>.</p>`;
  },
};

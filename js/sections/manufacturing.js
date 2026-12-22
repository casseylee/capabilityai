// AI in manufacturing. Findings and derived figures from Cassey Lee's paper (data/paper.json); the
// manufacturing share of GDP comes from the monthly data.
const MODELS = [["manufacturing", "Manufacturers"], ["sme", "Small and medium manufacturers"], ["large", "Large manufacturers"], ["all", "All sectors"]];
let model = "manufacturing", inputs = "domestic";

export default {
  id: "manufacturing", title: "Manufacturing",
  render(main, ctx) {
    const P = ctx.paper;
    if (!P) { main.innerHTML = `<p class="empty">The manufacturing data could not be loaded.</p>`; return; }
    const cite = `${P.paper.author}, “${P.paper.title}”, ${P.paper.status}`, F = P.firms, S = P.services;
    const total = F.samples.Total.toLocaleString("en-GB");
    main.innerHTML = `<h2 class="h">AI in manufacturing</h2>
      <p class="lede">Factories drove much of Asia's growth. This page asks how far AI has reached them, which firms use it, and what it does for productivity and work. It draws on research by Cassey Lee.</p>
      <div class="findings">
        <div class="card finding"><span class="kicker">Reach</span><h3>Factories trail the rest of the economy</h3><p>In South Korea 5.7% of manufacturers use AI, against 9.2% of all firms. In Singapore 8.9% of manufacturers do, although its foundations and readiness are among the best anywhere.</p></div>
        <div class="card finding"><span class="kicker">Firms</span><h3>Capable firms adopt first</h3><p>Across all sectors, firms where most workers use computers are more likely to use AI in seven of eight countries. Among manufacturers that falls to four, while good management counts in three countries instead of one.</p></div>
        <div class="card finding"><span class="kicker">Impact</span><h3>Gains are clear for tasks, less so for firms</h3><p>Experiments show large time savings on single tasks. For firms, gains favour larger ones and can take years. There is little firm-level evidence for Southeast and South Asia.</p></div>
      </div>
      <h2 class="h">How many firms use AI</h2><div class="card scroll" id="a"></div>
      <h2 class="h">Which firms use AI</h2>
      <div class="controls"><label>Firms <select id="m">${MODELS.map(([k, n]) => `<option value="${k}"${k === model ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>
      <div class="card scroll" id="f"></div>
      <h2 class="h">Manufacturing and the services it buys</h2>
      <p class="lede">A factory can gain from AI through its suppliers. Where manufacturers buy many services, AI in logistics, finance or engineering firms reaches them indirectly.</p>
      <div class="grid" id="s"></div>
      <div class="controls panel"><label>Services bought <select id="i"><option value="domestic">At home</option><option value="imported">From abroad</option></select></label></div>
      <div class="card scroll" id="c"></div>
      <h2 class="h">What AI does for firms and workers</h2><div class="card scroll" id="e"></div>
      <h2 class="h">What policy can do</h2>
      <div class="grid"><div class="card"><h3>By aim</h3><ul class="plain">${P.policy.map(([a, b]) => `<li><b>${a}.</b> ${b}</li>`).join("")}</ul></div>
      <div class="card"><h3>By economy</h3><ul class="plain">${P.policy_groups.map(([a, b]) => `<li><b>${a}.</b> ${b}</li>`).join("")}</ul>
        <h3>Producer, adopter or consumer</h3><p>Few economies can compete in frontier models or advanced chips. The paper argues that most of Asia should put using AI in production first, then build niches in industrial applications and services. Economies that only consume AI capture little of its revenue.</p></div></div>
      <h2 class="h">Manufacturing by economy</h2><div data-picker></div><div class="grid" id="g"></div>
      <p class="note panel">Unless another source is given, the findings on this page come from ${cite}. They may change as the draft is revised.</p>`;

    main.querySelector("#a").innerHTML = `<table><thead><tr><th>Economy</th><th>Manufacturing</th><th>All firms</th><th>Year</th><th>What counts as using AI</th><th>Source</th></tr></thead><tbody>${
      [["Asia", true], ["For comparison", false]].map(([h, asia]) => `<tr><th colspan="6" scope="colgroup">${h}</th></tr>` + P.adoption.filter(r => !!ctx.regionOf[r[0]] === asia).map(([g, m, a, y, d, s]) => `<tr><td>${ctx.link(g)}</td><td class="nw"><b>${m ?? "–"}</b></td><td>${a ?? "–"}</td><td class="nw">${y}</td><td class="wrapok">${d}</td><td class="wrapok muted">${s}</td></tr>`).join("")).join("")}</tbody></table>
      <p class="note">These surveys define AI differently, so compare economies only where the definition is the same. The two US rows show why: one country, two definitions, 19.8% and 41.4%. A dash means no figure in the sources used. Compiled in ${cite}.</p>`;

    const firms = () => {
      const M = F.models[model], stars = n => "*".repeat(n);
      main.querySelector("#f").innerHTML = `<table class="matrix"><thead><tr><th>Firm…</th>${F.economies.map(g => `<th>${ctx.name(g)}</th>`).join("")}</tr></thead><tbody>${
        F.predictors.map((p, i) => `<tr><td>${p}</td>${M[i].map(c => c ? `<td class="mx ${c[2] >= 2 ? (c[0] > 0 ? "pos" : "neg") : ""}">${c[0] > 0 ? "+" : c[0] < 0 ? "−" : ""}${Math.abs(c[0]).toFixed(1)}${stars(c[2])}<small>± ${c[1].toFixed(1)}</small></td>` : `<td class="mx muted">–</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="note">Difference in the chance of using AI, in percentage points, between firms with and without each trait, other things equal. For labour productivity it is the change per log point. The smaller figure is the standard error. Shaded cells are significant at 5%: blue for more likely, orange for less likely. Stars mark 10%, 5% and 1%. A dash means it could not be estimated.</p>
        <p class="note">${total} firms in eight countries, all sectors together; Malaysia has only ${F.samples.MYS}. ${model === "all" ? "" : "Results by group rest on far fewer firms, "}${model === "large" ? "and those for large manufacturers are too few to lean on. " : model === "all" ? "" : "so single cells can mislead. "}These are associations, not effects. Source: ${cite}, from the World Bank Enterprise Survey AI module.</p>`;
    };
    firms();
    main.querySelector("#m").onchange = e => { model = e.target.value; firms(); };

    const io = `Source: ${cite}, computed from Asian Development Bank input-output tables.`;
    const order = Object.entries(S.inputs).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]);
    const c = ctx.card(main.querySelector("#s"), { title: "Services used to make manufactured goods", subtitle: "services inputs per 100 units of manufacturing output", wide: true, note: io });
    ctx.groupedBars(c, order.map(([g, v]) => ({ name: ctx.name(g), values: v })), ["Bought at home", "Imported"], { unit: "per 100 units of output", file: "manufacturing_services_inputs" });
    const mix = () => {
      const M = S[inputs];
      main.querySelector("#c").innerHTML = `<table class="matrix"><thead><tr><th>Economy</th>${S.groups.map(g => `<th>${g}</th>`).join("")}</tr></thead><tbody>${order.map(([g]) => `<tr><td>${ctx.link(g)}</td>${M[g].map(v => `<td class="mx ${v < 20 ? "m1" : v < 40 ? "m2" : "m3"}">${Math.round(v)}%</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="note">Share of each kind in the services that manufacturers buy ${inputs === "domestic" ? "at home" : "from abroad"}. Business services include engineering, software and other professional work. ${io}</p>`;
    };
    main.querySelector("#i").value = inputs;
    main.querySelector("#i").onchange = e => { inputs = e.target.value; mix(); };
    mix();

    main.querySelector("#e").innerHTML = `<table><thead><tr><th>Study</th><th>Where</th><th>Finding</th><th>Evidence</th></tr></thead><tbody>${
      [...new Set(P.impacts.map(r => r[0]))].map(k => `<tr><th colspan="4" scope="colgroup">${k}</th></tr>` + P.impacts.filter(r => r[0] === k).map(r => `<tr><td class="wrapok"><b>${r[1]}</b></td><td class="wrapok">${r[2]}</td><td class="wrapok">${r[3]}</td><td class="nw muted">${r[4]}</td></tr>`).join("")).join("")}</tbody></table>
      <p class="note">Selected from the review in ${cite}. Survey studies show what goes together, not what causes what, and studies of listed firms say little about small ones.</p>`;

    const g = main.querySelector("#g");
    ctx.bars(g, { title: "Manufacturing in the economy", id: "NV.IND.MANF.ZS" });
    ctx.line(g, { title: "Manufacturing over time", id: "NV.IND.MANF.ZS", geos: ctx.regions, note: "Median economy in each region; years with too few reports are left out." });
  },
};

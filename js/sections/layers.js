// The four-layer framework of Cassey Lee's paper: scores, how the layers relate, and the paper's tests
// beside the same tests rerun on the site's own data (data/paper.json and data/analysis.json).
const L = { F: ["Foundations", "Internet, broadband and servers", "foundations"], R: ["Readiness", "Skills, institutions and rules", "readiness"], C: ["Capabilities", "Research and technology services", "making"], D: ["Diffusion", "People who use generative AI", "use"] };
const KEYS = ["F", "R", "C", "D"], PATHS = ["R>D", "F>R", "R>C", "F>D", "C>D", "F>C"];
let source = "live", path = "R>D"; // choices kept while the reader moves around the site

export default {
  id: "layers", title: "Four layers",
  render(main, ctx) {
    const { fmt, paper } = ctx, live = ctx.analysis.layers;
    if (!paper || !live) { main.innerHTML = `<p class="empty">The layer scores could not be loaded.</p>`; return; }
    const cite = `${paper.paper.author}, “${paper.paper.title}”, ${paper.paper.status}`;
    const o = live.ols, n = live.nca, nc = live.nca_common, pn = paper.layers.nca, po = paper.layers.ols;
    const pct = v => Math.round(100 * v) + "%", sig = t => Math.abs(t) >= 2;

    main.innerHTML = `<h2 class="h">Four layers of AI development</h2>
      <p class="lede">Does an economy need good infrastructure, skills and research before its people use AI? This page follows a framework by Cassey Lee, who sorts AI development into four layers and tests which ones depend on which. The focus is Asia; economies elsewhere are included so that the tests have enough cases.</p>
      <ol class="steps">${KEYS.map((k, i) => `<li><a class="card" href="#${L[k][2]}"><h3>${i + 1}. ${L[k][0]}</h3><p>${L[k][1]}.</p></a></li>`).join("")}</ol>
      <h2 class="h">What the tests show</h2>
      <div class="findings">
        <div class="card finding"><span class="kicker">Income</span><h3>Income explains ${pct(po["g>D"].r2)} of the differences in AI use in the paper, and ${pct(o["g>D"].r2)} in this site's wider data</h3><p>Once income is counted, ${["F>D|g", "R>D|g", "C>D|g"].some(k => sig(o[k].t)) ? "the paper finds that no other layer adds" : "neither foundations, readiness nor capabilities adds"} anything clear.</p></div>
        <div class="card finding"><span class="kicker">Two paths</span><h3>Making AI and using AI are different things</h3><p>With readiness counted, capabilities ${sig(o["C>D|R"].t) ? "do not predict use in the paper, though they do in the site's data" : "do not predict use, in the paper or in the site's data"}. People can take up AI without a domestic AI industry.</p></div>
        <div class="card finding"><span class="kicker">Building</span><h3>Readiness may limit who can make AI, but the evidence is only suggestive</h3><p>Is readiness a precondition for capabilities, whatever the income? The answer depends on the sample: p = ${pn["R>C"].p} in the paper, ${n["R>C"].p} in the open data and ${nc["R>C"].p.toFixed(2)} on the ${nc["R>C"].n} economies the paper lists. A few economies at the edge of the data decide it.</p></div>
      </div>
      <h2 class="h">Where each economy stands</h2>
      <div data-picker></div>
      <div class="controls"><label>Scores <select id="src"><option value="live">From open data, updated monthly</option><option value="paper">From the paper, December 2026</option></select></label></div>
      <div class="grid"><div id="sc" class="wide"></div></div><div class="card scroll panel" id="t"></div>
      <h2 class="h">The tests, side by side</h2><div class="card scroll" id="x"></div>
      <h2 class="h">Is one layer a precondition for the next?</h2><div class="card scroll" id="y"></div>
      <div class="card prose panel"><h3>How to read this</h3>
        <p>Each layer is scored from 0 to 10. The paper combines the ITU's ICT Development Index, internet users, broadband and secure servers for foundations; the IMF's preparedness index, the Oxford government AI readiness index and tertiary enrolment for readiness; and research spending and ICT service exports for capabilities. Diffusion is Microsoft's estimate of AI use divided by ten.</p>
        <p>The open-data version leaves out the ITU and Oxford indices, which cannot be fetched automatically, and covers more economies. Its scales also differ, so compare the direction and strength of a link between the two columns and not the size of the slope.</p>
        <p>These links describe differences between economies. They do not prove that one layer causes another. ICT service exports are a weak sign of AI capability: they lift economies that host outsourced IT work.</p>
        <p class="note">Framework and paper results: ${cite}. Economies with only a regional estimate of AI use are left out of the open-data tests.</p></div>`;

    const draw = () => {
      const S = source === "live" ? live.scores : paper.layers.scores, ids = ctx.shown.filter(g => S[g]);
      const [a, b] = path.split(">"), box = main.querySelector("#sc"), fit = source === "live" ? o[path] : null;
      box.innerHTML = `<div class="controls"><label>Compare <select id="path">${PATHS.map(p => `<option value="${p}"${p === path ? " selected" : ""}>${L[p[0]][0]} and ${L[p[2]][0].toLowerCase()}</option>`).join("")}</select></label></div>`;
      const i = KEYS.indexOf(a), j = KEYS.indexOf(b);
      const c = ctx.card(box, { title: `${L[a][0]} and ${L[b][0].toLowerCase()}`, subtitle: "scores from 0 to 10", note: (fit ? `The dashed line is fitted on ${fit.n} economies worldwide; ${L[a][0].toLowerCase()} explains ${pct(fit.r2)} of the differences in ${L[b][0].toLowerCase()}, before counting income. ` : "") + (source === "live" ? "Source: CapabilityAI, from World Bank, IMF and Microsoft data." : `Source: ${cite}.`) });
      ctx.scatter(c, ids.filter(g => S[g][i] != null && S[g][j] != null).map(g => ({ label: ctx.name(g), x: S[g][i], y: S[g][j], on: ctx.on(g) })), { fit, xname: L[a][0], yname: L[b][0], xlabel: `${L[a][0]} score`, file: `layers_${a}_${b}_${source}`, height: 420 });
      box.querySelector("#path").onchange = e => { path = e.target.value; draw(); };

      const mean = g => S[g].some(v => v == null) ? null : S[g].reduce((x, y) => x + y, 0) / 4;
      const rows = ids.filter(g => S[g].filter(v => v != null).length >= 3).map(g => ({ g, m: mean(g) })).sort((x, y) => (y.m ?? -1) - (x.m ?? -1) || ctx.name(x.g).localeCompare(ctx.name(y.g)));
      const missing = ctx.all.filter(g => !rows.some(r => r.g === g)).map(ctx.name);
      main.querySelector("#t").innerHTML = `<table class="matrix"><thead><tr><th>Economy</th><th>Region</th>${KEYS.map(k => `<th>${L[k][0]}</th>`).join("")}<th>Mean</th></tr></thead><tbody>${
        rows.map(({ g, m }) => `<tr><td>${ctx.on(g) ? `<b>${ctx.link(g)}</b>` : ctx.link(g)}</td><td class="nw muted">${ctx.place(g)}</td>${S[g].map(v => `<td class="mx ${v == null ? "" : "m" + (v < 10 / 3 ? 1 : v < 20 / 3 ? 2 : 3)}">${v == null ? "–" : v.toFixed(1)}</td>`).join("")}<td class="mx">${m == null ? "–" : m.toFixed(1)}</td></tr>`).join("")}</tbody></table>
        <p class="note">A stronger colour means a higher score. A dash means no usable figure, and such economies get no mean. Left out because two or more layers are missing: ${missing.join(", ")}.</p>`;
    };
    main.querySelector("#src").value = source;
    main.querySelector("#src").onchange = e => { source = e.target.value; draw(); };
    draw();

    const cell = r => r ? `<td class="nw">${r.b.toFixed(2)} <span class="muted">(t = ${r.t})</span></td>` : `<td class="muted">not tested</td>`, nn = r => `<td class="nw">${r?.n ?? "–"}</td>`;
    const row = (label, k) => `<tr><td class="wrapok">${label}</td>${cell(po[k])}${nn(po[k])}${cell(o[k])}${nn(o[k])}</tr>`;
    const nrow = k => { const f = r => `<td class="nw">${r.net.toFixed(2)} <span class="muted">(p ${r.p < 0.001 ? "below 0.001" : "= " + r.p})</span></td>`; return `<tr><td class="wrapok">${L[k[0]][0]} before ${L[k[2]][0].toLowerCase()}</td>${f(pn[k])}${f(n[k])}${f(nc[k])}</tr>`; };
    const head = t => `<tr><th colspan="5" scope="colgroup">${t}</th></tr>`;
    main.querySelector("#x").innerHTML = `<table><thead><tr><th>Test</th><th>Paper</th><th>Economies</th><th>Open data, this month</th><th>Economies</th></tr></thead><tbody>
      ${head("Does a higher score in one layer go with a higher score in the next? (slope)")}
      ${row("Foundations and readiness", "F>R")}${row("Readiness and capabilities", "R>C")}${row("Readiness and diffusion", "R>D")}${row("Capabilities and diffusion, with readiness counted", "C>D|R")}
      ${head("Does it still, once income per person is counted? (slope)")}
      ${row("Income and diffusion", "g>D")}${row("Foundations and diffusion", "F>D|g")}${row("Readiness and diffusion", "R>D|g")}${row("Capabilities and diffusion", "C>D|g")}${row("Readiness and capabilities", "R>C|g")}
      </tbody></table>
      <p class="note">A t-statistic beyond about 2 in either direction means the link is unlikely to be chance. The paper does not state the number of economies for some tests.</p>`;
    const rng = `${Math.min(...Object.values(n).map(r => r.n))}–${Math.max(...Object.values(n).map(r => r.n))}`;
    main.querySelector("#y").innerHTML = `<table><thead><tr><th>Precondition</th><th>Paper<br><span class="muted">wider samples, 56–69 economies</span></th><th>Open data, this month<br><span class="muted">${rng} economies</span></th><th>Paper's scores, listed economies only<br><span class="muted">${nc["R>C"].n} economies</span></th></tr></thead><tbody>${["R>C", "F>R", "F>C", "F>D", "R>D", "C>D"].map(nrow).join("")}</tbody></table>
      <p class="note">Effect sizes from 0 to 1, net of income, from a necessary condition analysis: it asks how empty the corner is where the first layer is low and the second is high. Under 0.1 is trivial, up to 0.3 small, up to 0.5 medium. A p-value under 0.05 means the result is unlikely to be chance. The three columns differ in sample: the paper used every economy available for each pair, the open data use other sources and more economies, and the last column keeps only the economies the paper lists with all four layers. The ceiling rests on a few economies at the edge, so results can change when those drop out.</p>`;
  },
};

// Home: what the observatory asks, headline numbers, findings computed from the data, regions compared.
export default {
  id: "home", title: "Home",
  render(main, ctx) {
    const { fmt, ASIA, WORLD } = ctx, use = ctx.ranking("ai_use", { skipEstimated: true });
    const v = (id, g) => ctx.latest(id, g)?.value;
    const tile = (b, l) => `<div class="tile"><b>${b}</b><span>${l}</span></div>`;
    const t = (id, l, suf = "%") => { const p = ctx.latest(id, ASIA); return p ? tile(fmt(p.value) + suf, `${l}<br><small>Asia, ${p.label}</small>`) : ""; };

    main.innerHTML = `
      <section class="hero">
        <div>
          <h2>Who in Asia can use, adapt and make AI?</h2>
          <p class="lede">Artificial intelligence will help development only where people can reach it, have the skills to use it, and can shape it to local needs. This observatory tracks those capabilities across ${ctx.all.length} Asian economies.</p>
          <p class="chips"><a class="chip" href="#use">Who uses AI</a><a class="chip" href="#layers">What drives AI use</a><a class="chip" href="#manufacturing">AI in factories</a><a class="chip" href="#economies">Pick an economy</a><a class="chip" href="#policy">Laws and strategies</a><a class="chip" href="#data">Download the data</a></p>
        </div>
        <div id="hero"></div>
      </section>
      <h2 class="h">Asia now</h2>
      <div class="tiles">${t("ai_use", "of people aged 15–64 used generative AI")}${t("IT.NET.USER.ZS", "of people use the internet")}${t("data_price", "of monthly income buys a basic mobile data plan (median economy)")}${t("SL.AGR.EMPL.ZS", "of jobs are in farming")}</div>
      <h2 class="h">Key findings <small>computed from the latest data</small></h2>
      <div class="findings" id="f"></div>
      <h2 class="h">Five steps of AI capability</h2>
      <ol class="steps">${[["foundations", "1. Reach", "Electricity, internet, and data and phones that people can afford."], ["readiness", "2. Readiness", "Skills, institutions and rules that let AI be used well."], ["use", "3. Use", "How many people already use generative AI."], ["making", "4. Make and adapt", "Research, notable models and the capacity to build."], ["work", "5. Development", "What work looks like, and where AI could change it."]].map(([h, a, b]) => `<li><a class="card" href="#${h}"><h3>${a}</h3><p>${b}</p></a></li>`).join("")}</ol>
      <h2 class="h">Where the regions stand</h2>
      <div class="card scroll" id="m"></div>`;

    const c = ctx.card(main.querySelector("#hero"), { title: "People who used generative AI", subtitle: "% of people aged 15–64", note: `Regions are weighted by population. ${ctx.sourceNote(["ai_use"])}` });
    const per = ctx.get("ai_use", ASIA), first = per[0]?.label, last = per.at(-1)?.label;
    ctx.groupedBars(c, [...ctx.regions, ASIA, WORLD].map(g => ({ name: ctx.name(g), values: [ctx.get("ai_use", g)[0]?.value, v("ai_use", g)] })).sort((a, b) => b.values[1] - a.values[1]), [first, last], { unit: "%", file: "ai_use_regions" });

    const F = [];
    if (use.length > 10) {
      const hi = use[0], lo = use.at(-1);
      F.push(["Use", `AI use runs from ${fmt(lo.p.value)}% of people in ${ctx.the(lo.g)} to ${fmt(hi.p.value)}% in ${ctx.the(hi.g)}`, `People aged 15–64 who used a generative AI product, ${hi.p.label}.`, "use"]);
      const g = use.map(d => ({ g: d.g, a: ctx.get("ai_use", d.g)[0], b: d.p })).map(d => ({ ...d, ch: d.b.value - d.a.value })).sort((a, b) => b.ch - a.ch);
      F.push(["Pace", `AI use rose fastest in ${ctx.the(g[0].g)}, by ${fmt(g[0].ch)} percentage points`, `From ${g[0].a.label} to ${g[0].b.label}. The smallest rise was ${fmt(g.at(-1).ch)} points, in ${ctx.the(g.at(-1).g)}.`, "use"]);
    }
    const an = ctx.analysis.use_income;
    if (an) {
      const poor = Object.entries(an.residuals).filter(([g, r]) => r > 3 && ctx.regionOf[g] && v("NY.GDP.PCAP.PP.KD", g) < 20000).map(([g]) => ctx.the(g));
      if (poor.length > 1) F.push(["Beyond income", `AI use is higher than income predicts in ${poor.slice(0, -1).join(", ")} and ${poor.at(-1)}`, `Income explains about ${Math.round(an.r2 * 100)}% of the differences in use across ${an.n} economies.`, "use"]);
    }
    const mod = g => ctx.get("ai_models", g).filter(p => p.x >= 2020).reduce((s, p) => s + p.value, 0), top = ctx.all.map(g => ({ g, n: mod(g) })).sort((a, b) => b.n - a.n);
    if (top[0]?.n) F.push(["Making AI", `${ctx.name(top[0].g)} accounts for ${Math.round(100 * top[0].n / mod(ASIA))}% of Asia's notable AI models since 2020`, `${top.filter(d => d.n === 0).length} of ${ctx.all.length} economies have none on record.`, "making"]);
    const dear = ctx.ranking("data_price").filter(d => d.p.value > 2 && +d.p.label >= 2024);
    if (dear.length) F.push(["Reach", `Mobile data costs more than 2% of income in ${dear.length} economies`, `That is the UN's line for affordable internet. ${ctx.name(dear[0].g)} is the furthest from it, at ${fmt(dear[0].p.value)}%.`, "foundations"]);
    const off = ctx.all.map(g => (100 - (v("IT.NET.USER.ZS", g) ?? 100)) / 100 * (v("SP.POP.TOTL", g) || 0)).reduce((a, b) => a + b, 0);
    if (off) F.push(["Offline", `About ${fmt(off)} people in Asia do not use the internet`, "AI tools that need a connection cannot reach them.", "foundations"]);
    const ly = ctx.analysis.layers;
    if (ly && ctx.paper) {
      if (Math.abs(ly.ols["C>D|R"].t) < 2) F.push(["Two paths", "Making AI and using AI are different things", "With skills and institutions counted, economies that build more AI do not use it more. From research by Cassey Lee, rerun here each month.", "layers"]);
      F.push(["Factories", "In South Korea 5.7% of manufacturers use AI, against 9.2% of all firms", "The country has some of the strongest digital foundations in the world. From research by Cassey Lee, 2024 data.", "manufacturing"]);
    }
    main.querySelector("#f").innerHTML = F.map(([k, h, b, s]) => `<a class="card finding" href="#${s}"><span class="kicker">${k}</span><h3>${h}</h3><p>${b}</p></a>`).join("") || `<p class="empty">Findings appear once the first data refresh has run.</p>`;

    // Regions by step, shaded by thirds of the range in each column (darker = stronger).
    const cols = [["EG.USE.ELEC.KH.PC", "Electricity per person", 1], ["IT.NET.USER.ZS", "Internet users", 1], ["data_price", "Data price", -1], ["SE.TER.ENRR", "Tertiary enrolment", 1], ["aipi", "AI preparedness", 1], ["ai_use", "Use generative AI", 1], ["ai_pubs_pm", "AI papers per million", 1]];
    const shade = {};
    cols.forEach(([id, , dir]) => { const x = ctx.regions.map(g => ctx.recent(id, g)?.value).filter(n => n != null), lo = Math.min(...x), hi = Math.max(...x); shade[id] = n => { const s = (n - lo) / ((hi - lo) || 1); return "m" + (1 + Math.min(2, Math.floor((dir > 0 ? s : 1 - s) * 3))); }; });
    const short = { "EG.USE.ELEC.KH.PC": "kWh a year", "data_price": "% of income", "aipi": "index, 0 to 1", "ai_pubs_pm": "a year", "SE.TER.ENRR": "% gross", "IT.NET.USER.ZS": "% of people", "ai_use": "% aged 15–64" };
    main.querySelector("#m").innerHTML = `<table class="matrix"><thead><tr><th>Region</th>${cols.map(([id, l]) => `<th>${l}<small>${short[id]}</small></th>`).join("")}</tr></thead><tbody>${
      [...ctx.regions, ASIA, WORLD].map(g => `<tr><td>${g === ASIA || g === WORLD ? `<b>${ctx.name(g)}</b>` : ctx.name(g)}</td>${cols.map(([id]) => { const p = ctx.recent(id, g); return `<td class="mx ${p && ctx.regions.includes(g) ? shade[id](p.value) : ""}" title="${p ? p.label : "no data"}">${p ? fmt(p.value) : "–"}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
      <p class="note">A stronger colour means a stronger position; for the data price it means cheaper. Hover for the year; figures more than four years behind the newest are left out. Data price, tertiary enrolment and preparedness show the median economy; the other columns are weighted by population. ${ctx.sourceNote(cols.map(c => c[0]))}</p>`;
  },
};

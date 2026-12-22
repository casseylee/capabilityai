// Who uses AI: levels, change, and use against income.
export default {
  id: "use", title: "AI use",
  render(main, ctx) {
    const { fmt } = ctx, est = ctx.all.filter(g => ctx.estimated(g) && ctx.latest("ai_use", g)).map(ctx.name), none = ctx.all.filter(g => !ctx.latest("ai_use", g)).map(ctx.name);
    main.innerHTML = `<h2 class="h">Who uses AI</h2>
      <p class="lede">The share of people aged 15–64 who used a generative AI product, estimated by Microsoft from its own usage data and adjusted for each economy's devices and internet access. It counts anyone who used a tool, whether once or every day.</p>
      <div data-picker></div><div class="grid" id="g"></div>`;
    const g = main.querySelector("#g");
    ctx.bars(g, { title: "Use of generative AI by economy", id: "ai_use", skipEstimated: true, note: `Left out: ${est.join(", ")}, which carry a regional average rather than their own figure, and economies with no data (${none.join(", ")}).` });

    const rows = ctx.ranking("ai_use", { skipEstimated: true }).map(({ g: k, p }) => { const a = ctx.get("ai_use", k)[0]; return { k, ch: p.value - a.value, a, p }; }).sort((x, y) => y.ch - x.ch);
    const c = ctx.card(g, { title: "Change in use", subtitle: `percentage points, ${rows[0]?.a.label} to ${rows[0]?.p.label}`, note: ctx.sourceNote(["ai_use"]) });
    ctx.barChart(c, rows.map(r => ({ name: ctx.name(r.k), value: r.ch, highlight: !ctx.region || ctx.regionOf[r.k] === ctx.region, extra: `<div class="tu">from ${fmt(r.a.value)}% to ${fmt(r.p.value)}%</div>` })), { unit: "percentage points", file: "ai_use_change" });

    const an = ctx.analysis.use_income;
    if (!an) return;
    const pts = Object.entries(an.residuals).filter(([k]) => ctx.regionOf[k]).map(([k, r]) => ({ label: ctx.name(k), x: ctx.latest("NY.GDP.PCAP.PP.KD", k).value, y: ctx.latest("ai_use", k).value, on: !ctx.region || ctx.regionOf[k] === ctx.region, extra: `<div class="te">${fmt(Math.abs(r))} points ${r > 0 ? "above" : "below"} the line</div>` }));
    const s = ctx.card(g, { title: "Use against income", subtitle: "% of people aged 15–64 who used generative AI; GDP per person on a log scale", wide: true, note: `The dashed line is fitted on ${an.n} economies worldwide that Microsoft measures directly; income explains ${Math.round(an.r2 * 100)}% of the differences. Being above the line is not proof of better policy: language, age, and devices also matter. ${ctx.sourceNote(["ai_use", "NY.GDP.PCAP.PP.KD"])}` });
    ctx.scatter(s, pts, { logx: true, fit: an, xname: "GDP per person (2021 PPP $)", yname: "Used generative AI (%)", xlabel: "GDP per person, 2021 international $", file: "ai_use_income", height: 440 });
  },
};

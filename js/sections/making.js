export default {
  id: "making", title: "Making AI",
  render(main, ctx) {
    main.innerHTML = `<h2 class="h">Making and adapting AI</h2>
      <p class="lede">Few economies build frontier models. Many more can do the research and engineering needed to adapt AI to local languages, farms, clinics and schools. These measures show where that capacity sits.</p>
      <div data-picker></div><div class="grid" id="g"></div>`;
    const g = main.querySelector("#g"), sum = (id, k, a, b) => ctx.get(id, k).filter(p => p.x >= a && p.x <= b).reduce((s, p) => s + p.value, 0);
    const on = k => !ctx.region || ctx.regionOf[k] === ctx.region;
    const last = Math.max(...ctx.get("ai_models", ctx.WORLD).map(p => p.x));
    const c = ctx.card(g, { title: "Notable AI models since 2020", subtitle: `number of models, 2020 to ${last}`, note: `Epoch AI's list of models that advanced the field, were widely cited or used, or cost over US$1 million to train. ${last} is a part year. A model built in two economies can count in both. Economies not shown have none on record. ${ctx.sourceNote(["ai_models"])}` });
    ctx.barChart(c, ctx.all.map(k => ({ name: ctx.name(k), value: sum("ai_models", k, 2020, last), highlight: on(k) })).filter(d => d.value).sort((a, b) => b.value - a.value), { unit: "models", file: "ai_models" });
    // Counts of recent papers fall everywhere because indexing lags, so shares of the world are shown instead.
    const W = ctx.get("ai_pubs", ctx.WORLD), geos = ["CHN", "IND"].filter(k => ctx.regionOf[k]);
    const share = (name, f) => ({ name, points: W.map(p => { const v = f(p.x); return v == null ? null : { x: p.x, label: p.label, value: 100 * v / p.value }; }).filter(Boolean) });
    const at = (k, x) => ctx.get("ai_pubs", k).find(p => p.x === x)?.value;
    const l = ctx.card(g, { title: "Share of the world's AI publications", subtitle: "% of world total, fractional count", note: `Shares are used because counts for recent years are still incomplete. ${ctx.sourceNote(["ai_pubs"])}` });
    ctx.lineChart(l, [...geos.map(k => share(ctx.name(k), x => at(k, x))), share("Rest of Asia", x => at(ctx.ASIA, x) - geos.reduce((s, k) => s + (at(k, x) || 0), 0)), share("United States", x => at("USA", x))], { unit: "% of world total", file: "ai_publication_shares" });
    ctx.bars(g, { title: "AI publications per million people", id: "ai_pubs_pm", note: "Recent counts are still incomplete, which lowers every economy's figure. The source has no figures for Vietnam." });
    ctx.bars(g, { title: "Research and development spending", id: "GB.XPD.RSDV.GD.ZS", note: "Some economies last reported many years ago; hover for the year. Figures over ten years old are left out." });
  },
};

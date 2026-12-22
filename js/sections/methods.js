export default {
  id: "methods", title: "Methods",
  render(main, ctx) {
    const SRC = { MSFT: ["Microsoft AI Economy Institute, AI Diffusion", "https://github.com/microsoft/ai-diffusion-report", "MIT licence"], WDI: ["World Bank, World Development Indicators", "https://datacatalog.worldbank.org/search/dataset/0037712", "CC BY 4.0"], D360: ["World Bank Data360", "https://data360.worldbank.org", "licence of each source, below"], CAI: ["Computed by CapabilityAI", "#data", ""] };
    const LIC = { "OECD.AI": "CC0", "Epoch AI": "CC BY 4.0", "ITU": "CC BY-NC-SA 3.0 IGO", "Global Digital Inclusion Partnership": "CC BY 4.0", "World Bank": "CC BY 4.0" };
    const AGG = { popw: "mean weighted by population aged 15–64", median: "median economy", sum: "total", ratio: "total divided by population" };
    const by = {};
    ctx.cat.indicators.forEach(s => (by[s.source] = by[s.source] || []).push(s));
    main.innerHTML = `<h2 class="h">Methods & sources</h2><div class="card prose">
      <h3>What the site covers</h3>
      <p>Asia as the United Nations defines it, in five regions, plus Taiwan: ${ctx.all.length} economies, from the poorest to the richest. Regional and world averages, and ${ctx.others.length} economies outside Asia, are shown for comparison. Those economies never count in Asian rankings or averages; tick the box above a set of charts to add them. Where a source has no figure for an economy, the site says so and does not fill the gap.</p>
      <h3>AI use</h3>
      <p>Microsoft estimates the share of people aged 15–64 who used a generative AI product from its own anonymised usage data, then adjusts for devices, internet access and population. These are model estimates, not survey results, and they say nothing about how often or how well people use AI. The method is in <a href="https://doi.org/10.48550/arXiv.2511.02781">Misra and others (2025)</a>.</p>
      <p>Where Microsoft has too little data it gives an economy its regional average. It does not name these economies, but they share identical figures in every period, which is how this site finds them. They are left out of rankings and of the income line. In Asia they are ${ctx.dif.regional.filter(g => ctx.regionOf[g]).map(ctx.name).join(", ")}.</p>
      <h3>Use against income</h3>
      <p>AI use is regressed on the logarithm of GDP per person (2021 PPP) across ${ctx.analysis.use_income?.n || "all"} economies in the world with their own estimate. "Above what income predicts" is the distance from that line. It is a description, not a causal result.</p>
      <h3>Four layers and manufacturing</h3>
      <p>These pages report findings from ${ctx.paper ? `${ctx.paper.paper.author}, “${ctx.paper.paper.title}”, ${ctx.paper.paper.status}` : "research by Cassey Lee"}. The figures from the paper are entered by hand and will be revised with it. The layer tests are also rerun each month on open data, on every economy in the world with the figures needed (${ctx.analysis.layers?.ols["g>D"].n || "about 100"} for income and AI use).</p>
      <p>In the open-data version, foundations is the mean of internet users, broadband and secure servers; readiness is the mean of the IMF index and tertiary enrolment; capabilities is the mean of research spending and ICT service exports. Each is scaled from 0 to 10 between the 2nd and 98th percentile of all economies, servers on a log scale. Values from before 2015 are not used. The precondition test draws a stepped ceiling over the points after removing income, and compares it with 3,000 random reshuffles. It is run twice: on the open data, and on the paper's own scores for the economies it lists.</p>
      <h3>Regional and world figures</h3>
      <p>Most shares and averages are weighted by the population aged 15–64, and need economies with at least 80% of the region's population in that age group. Prices, indices, enrolment and export shares use the median economy, and need at least 60% of economies. If an economy skips a year, its last value is used for up to three years, and at least half the group must have reported that year. Years that fall short are left blank. The list below shows which rule applies. World figures made this way are close to those the World Bank publishes, but not identical.</p>
      <h3>Updates</h3>
      <p>Scripts on GitHub fetch every series each month. If a source is unavailable, the last values are kept. The policy record is written by hand.</p>
      <h3>Sources</h3>
      ${Object.entries(by).map(([k, v]) => `<h4><a href="${SRC[k][1]}">${SRC[k][0]}</a>${SRC[k][2] ? ` <span class="muted">${SRC[k][2]}</span>` : ""}</h4><ul class="plain">${v.map(s => `<li>${s.label} <span class="muted">(${s.unit}; ${[s.origin && s.origin + (LIC[s.origin] ? ", " + LIC[s.origin] : ""), s.source === "WDI" ? s.id : s.code, "regions: " + AGG[s.agg]].filter(Boolean).join("; ")})${s.drop_note ? " " + s.drop_note : ""}</span></li>`).join("")}</ul>`).join("")}
      <h3>Related observatories</h3>
      <p><a href="https://seasc.org">SEASC</a> tracks structural change in Southeast Asia, including AI hardware trade and data centres. <a href="https://myecons.com">MyEcons</a> covers Malaysia.</p></div>`;
  },
};

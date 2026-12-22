export default {
  id: "work", title: "Work & growth",
  render(main, ctx) {
    main.innerHTML = `<h2 class="h">Work and growth</h2>
      <p class="lede">What AI does for development depends on what people do for a living. Where many work on farms or for themselves, AI replaces fewer office tasks, but its gains also arrive more slowly. Where services and ICT exports are large, both the gains and the disruption come sooner.</p>
      <div class="card prose"><h3>What the evidence says so far</h3><ul class="plain">
        <li>The World Bank puts 4.5% of jobs in low- and middle-income countries at risk of automation by generative AI, against 14.2% in high-income countries. It finds that 16.2% of jobs in developing economies could become meaningfully more productive, close to the 18.7% in high-income countries (<a href="https://www.worldbank.org/en/news/press-release/2026/08/04/ai-offers-lifeline-to-developing-economies-in-an-era-of-weak-growth">World Development Report 2026</a>).</li>
        <li>An ILO and World Bank study of 135 countries warns that disruption may come before the gains: many workers in jobs open to automation are already online, while many who could gain lack a reliable connection (<a href="https://ilo.org/resource/news/new-ilo%E2%80%93world-bank-paper-highlights-uneven-global-impact-generative-ai-jobs">March 2026</a>).</li></ul></div>
      <h2 class="h">By economy</h2><div data-picker></div><div class="grid" id="g"></div>
      <h2 class="h">Over time</h2><div class="grid" id="t"></div>`;
    const g = main.querySelector("#g"), t = main.querySelector("#t");
    ctx.bars(g, { title: "ICT service exports", id: "BX.GSR.CCIS.ZS", note: "Software, IT and telecom services: the exports most directly exposed to AI." });
    ctx.bars(g, { title: "Output per worker", id: "SL.GDP.PCAP.EM.KD" });
    ctx.bars(g, { title: "Jobs in farming", id: "SL.AGR.EMPL.ZS", note: "ILO modelled estimates." });
    ctx.bars(g, { title: "Self-employment", id: "SL.EMP.SELF.ZS", note: "ILO modelled estimates. Often informal work, where training and tools are harder to reach." });
    ctx.line(t, { title: "Jobs in services", id: "SL.SRV.EMPL.ZS", geos: ctx.regions, note: "Weighted by population. ILO modelled estimates." });
    ctx.line(t, { title: "Output per worker", id: "SL.GDP.PCAP.EM.KD", geos: ctx.regions, note: "Weighted by population aged 15–64." });
  },
};

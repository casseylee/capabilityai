export default {
  id: "readiness", title: "Readiness",
  render(main, ctx) {
    main.innerHTML = `<h2 class="h">Readiness for AI</h2>
      <p class="lede">The IMF's AI Preparedness Index scores economies on four equal parts: digital infrastructure, human capital and labour policy, innovation and economic integration, and regulation and ethics. It dates from 2023 and has not been updated since, so it shows starting positions rather than recent progress.</p>
      <div data-picker></div><div class="grid" id="g"></div>`;
    const g = main.querySelector("#g"), P = [["aipi_infra", "Digital infrastructure"], ["aipi_human", "Human capital and labour policy"], ["aipi_innov", "Innovation and integration"], ["aipi_reg", "Regulation and ethics"]];
    const c = ctx.card(g, { title: "The four parts by region", subtitle: "median economy; each part runs from 0 to 0.25", wide: true, note: ctx.sourceNote(["aipi_infra"]) });
    ctx.groupedBars(c, P.map(([id, n]) => ({ name: n, values: ctx.regions.map(r => ctx.latest(id, r)?.value) })), ctx.regions.map(ctx.name), { unit: "index, 0 to 0.25", file: "aipi_parts" });
    ctx.bars(g, { title: "AI Preparedness Index", id: "aipi" });
    ctx.bars(g, { title: "Digital government", id: "gtmi", note: "GovTech Maturity Index: core systems, online services, citizen engagement and enabling rules." });
  },
};

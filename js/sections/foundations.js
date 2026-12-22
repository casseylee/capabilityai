export default {
  id: "foundations", title: "Foundations",
  render(main, ctx) {
    main.innerHTML = `<h2 class="h">Digital foundations</h2>
      <p class="lede">AI reaches people through power, a connection and a device they can afford. These measures show where each of the three is still missing.</p>
      <h2 class="h">Over time</h2><div class="grid" id="t"></div>
      <h2 class="h">By economy</h2><div data-picker></div><div class="grid" id="g"></div>`;
    const t = main.querySelector("#t"), g = main.querySelector("#g");
    const w = "Regions are weighted by population; years with too few reports are left out.";
    ctx.line(t, { title: "Internet users", id: "IT.NET.USER.ZS", geos: ctx.regions, note: w });
    ctx.line(t, { title: "Electricity use per person", id: "EG.USE.ELEC.KH.PC", geos: ctx.regions, note: w });
    ctx.line(t, { title: "Fixed broadband", id: "IT.NET.BBND.P2", geos: ctx.regions, note: w });
    ctx.line(t, { title: "Tertiary enrolment", id: "SE.TER.ENRR", geos: ctx.regions, note: "Median economy in each region; years with too few reports are left out." });
    ctx.bars(g, { title: "Internet users", id: "IT.NET.USER.ZS" });
    ctx.bars(g, { title: "Price of mobile data", id: "data_price", note: "Cheapest plan with at least 2 GB a month. The UN's line for affordable internet is 2% of monthly income." });
    ctx.bars(g, { title: "Price of the cheapest smartphone", id: "phone_price", note: ctx.ind.phone_price.drop_note });
    ctx.bars(g, { title: "Access to electricity", id: "EG.ELC.ACCS.ZS", asc: true, note: "Lowest first." });
  },
};

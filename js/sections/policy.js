// Laws, strategies and international groups. Rows come from data/policy.json.
export default {
  id: "policy", title: "Policy",
  render(main, ctx) {
    main.innerHTML = `<h2 class="h">Laws, strategies and alliances</h2>
      <p class="lede">A short, dated record of the rules and groupings that shape AI in Asia. It starts small and will grow; each row links to its source.</p>
      <div class="controls"><label>Economy <select id="s"><option value="">All</option></select></label></div><div class="card scroll" id="t"></div>`;
    const box = main.querySelector("#t"), sel = main.querySelector("#s");
    fetch("data/policy.json", { cache: "no-cache" }).then(r => r.json()).then(d => {
      [...new Set(d.items.flatMap(i => i.economies))].sort((a, b) => ctx.name(a).localeCompare(ctx.name(b))).forEach(k => sel.add(new Option(ctx.name(k), k)));
      const draw = () => { box.innerHTML = `<table><thead><tr><th>Date</th><th>What</th><th>Type</th><th>Asian economies</th><th>Source</th></tr></thead><tbody>${
        d.items.filter(i => !sel.value || i.economies.includes(sel.value)).sort((a, b) => b.date.localeCompare(a.date)).map(i => `<tr><td>${i.date}</td><td class="wrapok"><b>${i.title}</b><br>${i.text}</td><td class="nw">${i.type}</td><td class="wrapok">${i.economies.map(k => ctx.regionOf[k] ? ctx.link(k) : ctx.name(k)).join(", ") || "All"}</td><td><a href="${i.url}">${i.source}</a></td></tr>`).join("")}</tbody></table><p class="note">${d.note}</p>`; };
      sel.onchange = draw; draw();
    }).catch(() => { box.innerHTML = `<p class="empty">The policy record could not be loaded.</p>`; });
  },
};

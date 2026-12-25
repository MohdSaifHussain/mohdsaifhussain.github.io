/* Before enhancement the catalogue links lead directly to the full records.
   The viewer uses those exact nodes, including the original diagrams. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const viewer = $("#viewer");
  if (!viewer || !viewer.showModal) return;
  const source = $("#records")?.content || document;
  const sheets = [...source.querySelectorAll("[data-sheet]")];
  const records = new Map(sheets.map((sheet) => [sheet.dataset.sheet, sheet]));
  const entries = all("[data-record]");
  const search = $("#find");
  const filters = all("[data-filter]");
  const groups = all("[data-kind]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active, opener;
  for (const sheet of sheets) {
    sheet.hidden = true;
    sheet.tabIndex = 0;
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", sheet.querySelector("h2").textContent);
    viewer.append(sheet);
  }

  const searchIndex = entries.map((entry) =>
    records.get(entry.dataset.record).textContent.toLowerCase().replace(/\s+/g, " "),
  );
  function filter() {
    if (!search) return;
    const kind = location.hash.slice(1);
    const selected = ["work", "cases"].includes(kind) ? kind : "all";
    for (const button of filters)
      button.setAttribute("aria-pressed", String(button.dataset.filter === selected));
    const query = search.value.toLowerCase().trim();
    let count = 0;
    entries.forEach((entry, i) => {
      const group = entry.closest("[data-kind]").dataset.kind;
      entry.hidden = (selected !== "all" && selected !== group) || !searchIndex[i].includes(query);
      if (!entry.hidden) count++;
    });
    for (const group of groups) group.hidden = !group.querySelector("[data-record]:not([hidden])");
    $("#resultcount").textContent = count + (count === 1 ? " entry" : " entries");
    $("#empty").hidden = count > 0;
  }
  if (search) {
    $(".tools").hidden = false;
    search.addEventListener("input", filter);
    for (const button of filters)
      button.onclick = () => {
        const kind = button.dataset.filter;
        history.replaceState(null, "", kind === "all" ? location.pathname : "#" + kind);
        filter();
      };
    $("#clear").onclick = () => {
      search.value = "";
      $('[data-filter="all"]').click();
      search.focus();
    };
    filter();
  }
  function choices() {
    if (!entries.length) return sheets;
    const visible = entries.filter((e) => !e.hidden).map((e) => records.get(e.dataset.record));
    return visible.includes(active) ? visible : sheets;
  }
  function display(sheet) {
    if (active) active.hidden = true;
    active = sheet;
    sheet.hidden = false;
    const name = sheet.getAttribute("aria-label");
    viewer.setAttribute("aria-label", name);
    $(".viewlabel").textContent = sheet.dataset.group;
    $("#reading").textContent = name;
    $(".previous").disabled = $(".next").disabled = choices().length < 2;
    if (!viewer.open) viewer.showModal();
    sheet.dispatchEvent(new Event("show-sheet", { bubbles: true }));
    if (!reduced.matches && sheet.animate) {
      sheet.animate(
        [
          { transform: "translateY(12px)", opacity: 0.3 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 380 },
      );
    }
  }
  function sync() {
    const sheet = records.get(location.hash.slice(1));
    if (sheet) {
      display(sheet);
      return;
    }
    if (viewer.open) {
      viewer.close();
      active.hidden = true;
      opener?.focus({ preventScroll: true });
      opener = null;
    }
    filter();
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-detail]");
    if (
      !link ||
      event.defaultPrevented ||
      event.button ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const sheet = records.get(link.dataset.detail);
    if (!sheet) return;
    event.preventDefault();
    opener = link;
    history.pushState({ record: true }, "", "#" + link.dataset.detail);
    display(sheet);
  });
  function change(dir) {
    const list = choices();
    if (list.length < 2) return;
    const next = list[(list.indexOf(active) + dir + list.length) % list.length];
    history.replaceState(history.state, "", "#" + next.dataset.sheet);
    display(next);
  }
  function dismiss() {
    if (history.state?.record) history.back();
    else {
      history.replaceState(null, "", location.pathname);
      sync();
    }
  }
  $(".previous").onclick = () => change(-1);
  $(".next").onclick = () => change(1);
  $(".close").onclick = dismiss;
  viewer.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  viewer.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest(".diagram-scroll")) return;
    if (e.target.closest(".flow, .flow-nav, .flow-tabs")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      if (!e.target.closest(".viewbar")) $(".close").focus({ preventScroll: true });
      change(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  function outside(event) {
    const box = viewer.getBoundingClientRect();
    return (
      event.target === viewer &&
      (event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom)
    );
  }
  let startOutside = false;
  viewer.onpointerdown = (event) => {
    startOutside = outside(event);
  };
  viewer.onclick = (event) => {
    if (startOutside && outside(event)) dismiss();
  };
  window.addEventListener("popstate", sync);
  sync();

  if ("IntersectionObserver" in window && !reduced.matches) {
    const reveal = new IntersectionObserver((changes) => {
      for (const { isIntersecting, target } of changes) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (reduced.matches || !target.animate) continue;
        target.animate(
          [
            { opacity: 0.3, transform: "translateY(16px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 360 },
        );
        target.querySelectorAll(".etch > *").forEach((line, i) => {
          line.animate(
            [
              { opacity: 0, transform: "scale(.75)" },
              { opacity: 1, transform: "none" },
            ],
            { delay: i * 22, duration: 400, fill: "backwards" },
          );
        });
      }
    });
    for (const row of all(".entry,.proof,.steps article")) reveal.observe(row);
  }
})();

/* Each portfolio page is its own document. The same verse and sculpture
   also work in reading mode, with ordinary links between chapters. */
(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const body = document.body;
  const title = document.title;
  const main = $("#main");
  const chapter = body.dataset.page;
  const stage = $(".studio");
  const restore = $("#restore");
  const read = $(".read");
  const close = $(".reader-close");

  function useStills() {
    if (!restore) return;
    function showEnding() {
      const ended = body.classList.contains("returned");
      $('[data-art="audit"]').hidden = ended;
      $('[data-art="ending"]').hidden = !ended;
    }
    showEnding();
    restore.onclick = () => {
      body.classList.add("returned");
      showEnding();
      if (body.classList.contains("reading")) $(".verse-next").focus({ preventScroll: true });
    };
  }
  document.addEventListener("still-art", useStills);
  if (!stage.classList.contains("ready")) useStills();
  body.classList.add("enhanced");
  read.hidden = false;

  function mode(event) {
    const reading = location.hash === "#poem";
    if (body.classList.contains("reading") === reading) return;
    body.classList.toggle("reading", reading);
    document.title = reading ? "Yet I Did · " + title : title;
    for (const a of document.querySelectorAll("[data-beat]")) {
      a.href = a.dataset.beat + (reading ? "#poem" : "");
    }
    if (stage.classList.contains("ready")) {
      document.dispatchEvent(new CustomEvent("page-art", { detail: chapter }));
    } else {
      body.classList.remove("returned");
      useStills();
    }
    if (event) main.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", mode);
  document.addEventListener("keydown", (event) => {
    if (!body.classList.contains("reading") || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") close.click();
    if (event.target.closest(".studio")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const link = $(event.key === "ArrowLeft" ? ".verse-prev" : ".verse-next");
      if (link.getClientRects().length) link.click();
      else restore.focus();
    }
  });
  mode();

  const facts = $(".recordstrip");
  if (facts) {
    const compact = matchMedia("(max-width:760px)");
    function positionFacts() {
      if (compact.matches) $(".intro").append(facts);
      else $(".front").before(facts);
    }
    positionFacts();
    compact.addEventListener("change", positionFacts);
  }
  for (const table of document.querySelectorAll(".audit-table")) {
    const head = table.querySelector(".audit-head");
    const labels = Array.from(head.children, (cell) => cell.textContent.trim());
    table.setAttribute("role", "table");
    table.setAttribute("aria-label", labels.join(" "));
    for (const row of table.children) {
      row.setAttribute("role", "row");
      Array.from(row.children).forEach((cell, i) => {
        cell.setAttribute("role", row === head ? "columnheader" : "cell");
        if (row !== head) cell.dataset.column = labels[i];
      });
    }
  }
})();

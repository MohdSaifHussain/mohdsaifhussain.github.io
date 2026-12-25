/* Each record keeps its own zoom. The chart is static. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const trace =
    "IntersectionObserver" in window && !reduced.matches
      ? new IntersectionObserver((changes) => {
          for (const { isIntersecting, target } of changes) {
            if (!isIntersecting) continue;
            trace.unobserve(target);
            if (reduced.matches) continue;
            target.classList.add("post-pending");
            requestAnimationFrame(() => {
              target.classList.add("is-posted");
              setTimeout(() => target.classList.remove("post-pending", "is-posted"), 2500);
            });
          }
        })
      : null;
  for (const figure of document.querySelectorAll(".diagram-wrap")) {
    const svg = figure.querySelector(".diagram");
    const controls = figure.querySelector(".diagram-zoom");
    if (!svg || !controls) continue;
    trace?.observe(svg);
    let factor = 1;
    function zoom(action) {
      factor = action === "reset" ? 1 : Math.min(3, Math.max(1, factor + (action === "in" ? 0.25 : -0.25)));
      svg.style.minWidth = 1040 * factor + "px";
      svg.style.width = 100 * factor + "%";
      controls.querySelector('[data-zoom="in"]').disabled = factor === 3;
      controls.querySelector('[data-zoom="out"]').disabled = factor === 1;
    }
    for (const button of controls.querySelectorAll("[data-zoom]")) {
      button.onclick = () => zoom(button.dataset.zoom);
    }
    zoom("reset");
    controls.classList.add("is-live");
  }
})();

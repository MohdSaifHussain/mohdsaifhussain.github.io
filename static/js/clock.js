/* Local IST clock. The static location remains available without script. */
(function () {
  "use strict";

  var host = document.querySelector("[data-clock]");
  if (!host) { return; }
  var text = host.querySelector("[data-clock-text]");
  if (!text) { return; }

  var fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
  } catch (e) {
    /* No Intl, or no tz database: leave the honest snapshot label in place
       rather than substituting the visitor's own clock, which would not be
       IST and would quietly be a false claim. */
    return;
  }

  function tick() {
    text.textContent = fmt.format(new Date()) + " IST";
  }

  tick();
  host.classList.add("is-live");
  setInterval(tick, 1000);
})();

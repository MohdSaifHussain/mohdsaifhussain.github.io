# Interaction QA matrix

## v2.0 preview · 25 December 2026

These are automated Chromium checks of the isolated candidate. The human
observations further down this page describe the earlier design. They
remain dated and do not certify the new one.

| Area | Exercise | Preview result |
|---|---|---|
| Five pages | Load each scene with motion enabled and compare frames. Pause, rotate with the arrow keys and resume on the four portfolio pages. On Audit, select MSH and complete the knot. | Distinct frames on all five pages. Controls responded. |
| Reader | Open both titles from the index and reveal every stanza. Restart, press Escape and check focus. | The nine Urdu stanzas and seven English stanzas match their source. Focus returns to the reading link. |
| Reader actions | Open both notes from each poem. Use both return links. Try Escape, print and the local share panel. | Current stanza retained. Printing hides verse and notes. No share targets or write controls are active in the local file. |
| Architecture | Inspect each component of six diagrams, compare both lists and the highlighted arrows with the source SVG, switch views, select a neighbour, go back, reset and zoom. | All 57 components and 60 directed connections agreed. Parallel requests retained their own labels. The map and lists fit their containers at 320, 390, 768, 920 and 1320 px, with the full map horizontally scrollable. |
| Portfolio records | Compare the rendered descriptions and roles to the previous build. Open every record. Check filters, search, clear, zoom, close, back, forward and reload. | The nine project and case-study records and six roles retain their wording. A refreshed GitHub date affects ordering. |
| Alternatives | Use reduced motion, unavailable WebGL and disabled scripting. | Reduced motion starts settled. Each fallback image loads. The native Audit fragment exposes the entire poem with scripting off. All project records are available. |
| Accessibility | Test axe, CSP and console reports in dark and light, then axe before and after the reader reveal. | No violations reported by those checks. The theme and contrast choices survive same-tab navigation. |
| Reader layout | Check widths for the index, both expanded poems and four notes in dark, light, high contrast and emulated forced colours. | All 252 combinations passed. |

The layout sizes were 320×700, 360×780, 390×844, 414×896, 768×1024,
1024×768, 1280×800, 1440×900 and 1920×1080. The separate mobile gate
opened records and checked link targets at 320, 375, 390, 900 and 1280 px.
These were emulated viewports. Manual NVDA, physical-device testing, a
hardware frame-rate trace and the owner's visual review remain pending.

## Previous design

**The frozen project rule (handoff §6):** *no animation or overlay may block or overlap any interactive element in any state.*

That rule exists because the committed design was rebuilt after an earlier version's evidence layer covered the links column. This matrix is how the rule stops being a sentence and becomes something checkable, component by component, state by state.

**Scope:** every component the site ships, in every state it can be in.

## Evidence legend — what each mark actually means

The distinction matters more than the marks. A structural proof and a human looking at the thing are different kinds of evidence, and collapsing them would make this document flattering rather than useful.

| Mark | Means |
|---|---|
| **`C`** | **Verified structurally in code** — the property is asserted by a gate, a test, or a quoted rule. Proves the property exists; does **not** prove it feels right. |
| **`O`** | **Observed by the director** on the live site, with the date. The only evidence that the thing actually behaves. |
| **`—`** | Not applicable in this state (e.g. hover on a touch device). |
| **`?`** | **Not yet verified by either route.** Named, not hidden. |

I have no browser in this environment. **Every `O` in this table is the director's observation, never mine.** Nothing here is marked verified because I expected it to work.

## The overlay question, answered once

The site ships exactly one overlay: **A3.1**, the Home evidence layer. Everything else that changes on interaction changes colour or background in place, with no element stacked over another.

A3.1 satisfies the frozen rule by two independent properties, either of which alone would be sufficient:

1. **Bounded** — `left: calc(120px + var(--gap-grid))`, `right: calc(220px + var(--gap-grid))`. Derived from the grid tokens, so the bounds cannot drift away from the columns they clear. The layer ends before the links column begins.
2. **Inert** — `pointer-events: none`. Even if the bounds were wrong, the layer could not intercept a click.

Asserted by `test_evidence_layer_never_covers_the_links_column`. Observed clickable with the layer open by the director, 2026-08-06.

## Matrix

| # | Component | Rest | Hover | Focus-visible | Active | Keyboard-only | Reduced motion | Touch (no hover) |
|---|---|---|---|---|---|---|---|---|
| 1 | Nav link | `C` | `C O` instant colour swap, no transition | `C O` accent outline | `C` | `C O` reachable, logical order | `C` unaffected — no motion | `C` tap target ≥ label box |
| 2 | Nav current indicator | `C` accent + underline + ✓ | `—` non-interactive | `—` not focusable, deliberately | `—` | `C` skipped, no dead stop | `C` | `C` |
| 3 | Skip link | `C` off-screen | `—` | `C O` first tab stop, becomes visible | `C` | `C O` jumps to `#main` | `C` | `—` |
| 4 | **Home ledger row + A3.1 layer** | `C` layer `opacity: 0` | `C O` reveals, 200ms opacity only | `C O` reveals on `focusin` | `C` | `C O` tab into row reveals same evidence | `C O` reveals **instantly**, 0ms, still reachable | `C` layer hidden < 900px; all metrics inline |
| 5 | **Ledger links (REPO / CONTAINER / AS OF)** | `C` | `C O` colour swap | `C O` outline | `C` | `C O` **clickable with the layer open** | `C O` | `C` |
| 6 | Truth-strip clock | `C` no-JS shows `SNAPSHOT <stamp>` | `—` | `—` | `—` | `—` | `C` text tick is not motion | `C` |
| 7 | Projects slider (A3.2) | `C` scroll-snap, native scrollbar | `—` | `C` container focusable, it *is* a scroll region | `C` | `C O` arrow keys scroll | `C` native scroll unaffected | `C O` swipe, snap holds |
| 8 | Project card links | `C` | `C O` | `C O` | `C` | `C O` | `C` | `C` |
| 9 | Experience PDF button | `C` 1px accent border | `C O` inverts to solid accent | `C O` | `C` | `C O` | `C` no transition | `C` |
| 10 | **Receipts row (A3.4)** | `C` | `C` tint + body→bright, instant | `C` `:focus-within`, identical treatment | `—` | **`?`** see limit 1 | `C` instant, nothing to disable | `C` no hover, rest state only |
| 11 | Certification specimen tile | `C` dashed, labelled `VERIFIABLE` | `—` non-interactive | `—` | `—` | `C` no dead stop | `C` | `C` |
| 12 | Audit table rows | `C` | `—` | `—` | `—` | `C` | `C` | `C` restacks < 900px |
| 13 | Footer links | `C` | `C O` | `C O` | `C` | `C O` | `C` | `C` |
| 14 | **Theme toggle (P4.2)** | `C` bordered control, accent on ground | `C` inverts to solid accent | `C` accent outline — the selector gained `button`, see limit 5 | `C` | `C` native `<button>`: Tab reaches it, Space and Enter activate | `C` instant, nothing to disable | `C` tap target ≥ label box + 7/11px padding |

## Honest limits of this matrix

1. **Row 10, keyboard-only, is `?` and stays `?` until the data changes.** A3.4's focus half is `:focus-within`, and **no receipts row currently contains a focusable element** — so there is nothing to focus, and the focus state cannot fire on today's content. It is not broken; it is inert, by the ruling that chose it over `tabindex` (dead tab stops cost more against C-07/C-08 than they gain). Declared on /audit as A3.4's stated limit. The cell becomes verifiable the day a receipts row gains a link.

2. **Every `C` proves a property, not an experience.** `C` on "instant colour swap" means the CSS declares no transition. Whether a user perceives it as instant is `O`, and only `O`.

3. **Touch column is largely `C`.** The director's 375px pass (P3.2 close, DevTools plus a physical phone, all five pages) covers layout and overflow. Per-component touch *interaction* on a physical device is verified for the slider only.

4. **`active` states are structural throughout.** No component defines a distinct `:active` treatment; the column records that absence deliberately, rather than leaving it blank as though never considered.

5. **Row 14 carries no `O` yet, and that is the point.** The theme toggle is the
   site's first `<button>`. Every structural property is asserted — it is hidden
   until `theme.js` can act on it, so no dead affordance or dead tab stop ships;
   its label is constant with state in `aria-pressed`; it reuses the inverted
   accent pair the skip link already uses, which `check_contrast.py` measures in
   both themes. None of that is evidence that it *feels* like a control, which
   is `O` and only `O`. The director's live check fills this row.

6. **Every `O` in rows 1-13 is a DARK-MODE observation.** They were all made
   before light mode existed. The properties they record are theme-independent
   in construction — hover swaps, focus outlines and the A3.1 layer are declared
   in tokens that theme, and no rule changes structure between themes — but that
   is a reading of the CSS, not a second observation. **Light mode inherits the
   `C` marks and inherits none of the `O` marks.** The matrix does not quietly
   widen to cover a theme nobody has looked at; the live check covers both.

## Where the observations came from

- **2026-08-06, P3.2 close** — 375px by eye in DevTools and on a physical phone, all five pages: no horizontal scrollbar, no side-to-side pan, full scroll depth.
- **2026-08-06, P3.3 review stop** — Home: evidence reveal instant and smooth; **links column clickable with the layer open**; keyboard tab pass clean with no dead stops; under emulated `prefers-reduced-motion` the reveal still functions with zero transition.
- **2026-08-06, link-by-link review** — every evidence link opened by hand. Produced defect report D-30, which measurement did not reproduce; the anchor stands as shipped.

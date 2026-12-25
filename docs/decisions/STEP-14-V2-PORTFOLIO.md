# STEP-14 · Portfolio v2.0

**Tier** FULL · **Opened** 25 December 2026 · **Status** Owner approved · Live build verified

## Scope

Keep the five public URLs and their five interactive sculptures. Put the
owner's two poems on Audit only. Use the original structured content, keep
source links and update the public measurement record at release. Preserve
the charter, prior decisions and the original record of human observations.

### Approved scope · 25 December

Keep the five-page boundary. Audit contains a reading index, two original
poems, two summaries and both sets of four explanation stages. Keep the
supplied words and line breaks. Verify right-to-left Nastaliq rendering.
Going back from a note restores the current stanza. Share only a canonical
link after publication. The local preview contains the text and is private.
Exclude the file importer, likes, comments, counters and remote widgets.
Review publication of the two works explicitly before pushing source or
generated pages. Never commit a client-side write credential.

Move the author's two introductions to the start of their corresponding
summaries. Retain the entire body of each stage and the summary paragraph.

For each architecture figure, use the [pinned documentation](../ARCHITECTURE-MAPS.md)
and distinguish requests, responses, conditional work, parallel exports,
group membership and mutually exclusive decisions. Show every direct link
for one component. Validate coordinate ports, branching, parallel links,
selection, backtracking, reduced motion, zoom and narrow layouts.

### Mobile rendering

Keep all plate counts, cross sections, bevels, lighting, interaction and
animation timing. Generate typed buffers directly, sample each rim once and
omit the unused vertices at the rosette opening. Use the same renderer in
a dedicated worker with OffscreenCanvas or on the page. Allow one outstanding
frame, pause offscreen and retain the local still if WebGL 2 fails.
Reserve the controls' space while loading and while the MSH plate waits.
Load the map and reader styles on the pages that use them. Build the map
controls when a record opens. Keep every underlying SVG and record in HTML.

Compare settled and rotated canvases against the earlier preview on phone
and desktop layouts. Check motion, input, the reduced-motion setting, the
reader ending, direct project links and both fallbacks. Repeat the local
five-page measurement matrix with the same settings. Keep both reports and
label the local results separately from the CI record.

## Verification and release order

1. Check the current public files against 6363405. Establish a read-only
   baseline against the published origin with the two Lighthouse profiles,
   three samples per page. Retain slow runs and warnings. Validate markup,
   run the accessibility checks and check the evidence links. A laptop
   baseline is diagnostic. It cannot replace the GitHub Actions record.
2. Build in an isolated copy. Run the local gates, their negative controls,
   the full test suite and a second build for reproducibility. Confirm the
   original text, all five interactive scenes, old reader links, the ending
   and the static fallback. Exercise the viewport ladder in the interaction
   record and record outstanding manual work.
3. Show the owner a preview. Wait for approval before committing or pushing.
   The release is pending through this stop. The preview still shows the
   dated CI report for the earlier design.
4. Follow [SOP §5](../SOP.md#5-pre-release-checklist) and
   [RELEASE.md](../RELEASE.md). Verify all checks, deploy, measure once,
   inspect Audit after the measurement rebuild and verify the annotated
   candidate, including the deliberate failure. Obtain the owner's word for
   the final tag. Verify again and publish v2.0.0 in GitHub Releases.

## Close criteria

The published site agrees with the checked-out release, every captured
measurement has its provenance, limitations remain visible, and the owner's
main branch agrees with the remote. Update this record with the release
evidence after verification. A new human inspection of interaction states,
an NVDA review and a hardware frame-rate trace require separate evidence.

## Before the change

On 25 December 2026 all 33 deployed files checked matched the build at
6363405. Nu found no HTML errors and issued 19 advisories. The live axe,
CSP and console checks returned no violations across the ten page and
theme combinations. Six source gates passed. All evidence links resolved.

The read-only Lighthouse baseline used LHCI 0.15.1 and isolated headless
Chromium on the owner's Windows machine. The 30 runs covered five pages,
two profiles and three samples per combination. Eight had slow-load
warnings and were retained. The lowest category medians were 60, 100,
100 and 100 in performance, accessibility, best practices and SEO order.
The highest medians were 1.93 s LCP and 0.173 CLS. Home transfer was
214,690 bytes. The performance and layout targets were missed here.
These are local diagnostics of the previous site. Only the post-deploy
GitHub Actions measurement supplies the public scorecard.

The [interaction record](../INTERACTION-QA.md) describes the preview
checks. The release guard was exercised against the old report and
correctly returned AUDIT_STALE. Its passing case uses a test fixture.

## Live verification · 25 December 2026

The owner approved publication of the preview and the v2.0 release.
After [PR #40](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/pull/40) merged,
all 45 files on Pages matched the local build of [464c9a7](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/commit/464c9a74188979126bef5fa2a8577b39c4445d77).
The [measurement workflow](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/actions/runs/51800815787)
ran once against that deployment. The [report commit](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/commit/e805664ecce72376956126350c75d29642c5b0a9)
changed only the generated Audit data. We recalculated the ten sets
of medians from the 30 reports and checked every A1 row on the live page.

GitHub Actions measured the published site at 20:14 IST. The three-run
mobile performance medians were 99 on Home and Projects and 100 on the
other three pages. All desktop performance medians were 100. Accessibility,
Best Practices and SEO each scored 100 across all ten combinations.

A1 marks the perfect-score target and the 1.5 s LCP target as unmet.
Projects on mobile had the slowest median LCP at 2.10 s. The worst median
CLS was zero and the larger Home transfer median was 227,017 bytes.
The live HTML validator found no errors. On the checked-out build, axe
found no violations, all four palettes passed AA contrast and all six
gates passed. Navigation runs leave INP unmeasured.

Automated browser checks on the live site covered all five pages at 320,
375, 390, 900 and 1280 CSS pixels. The checks exercised map navigation and
zoom, stanza progression and returning from notes. All five sculptures
rendered in mobile emulation. Reduced motion, the main-thread renderer
and fallback artwork passed their checks. Manual interaction review, NVDA
testing and sustained frame rate on a physical phone remain open.

The [v2.0.0 release record](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/releases/tag/v2.0.0)
is the reference for the tagged revision and the results of the candidate,
final and deliberately altered builds.

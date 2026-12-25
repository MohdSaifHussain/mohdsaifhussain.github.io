# Reading the architecture diagrams

The six diagrams are interpretations of specific project revisions. The links below open those revisions, including the lines that describe return paths, safeguards and exceptions. Labels are shortened for the drawings. The project descriptions and evidence links are unchanged.

**Full map** shows the complete drawing. A triangular arrowhead points to the receiving component. **Connections** lists every arrow into and out of one selected component. Multiple actions with the same endpoints share a card. Its heading counts arrows, so three requests to the same endpoint still count as three arrows. Choose a neighbour to inspect its connections. Back retraces selections and Reset restores the initial component. Those controls have no effect on the system represented.

A box inside a group describes its contents. Drawing a group does not establish a sequence among its members. A connection can represent a request, response, decision, handoff or dependency. Separate arrows with opposite directions appear only where the project documentation or implementation supports both. The diagrams cover the cited processes, not every possible runtime call.

| Project | Components | Directed connections | Sources |
|---|---:|---:|---|
| Finding Bridge | 15 | 14 | [README](https://github.com/MohdSaifHussain/finding-bridge/blob/41a33edab67d827f02209c37c3a1e063aeee1f98/README.md#L42-L102) |
| TS-Sentry | 9 | 9 | [README](https://github.com/MohdSaifHussain/ts-sentry/blob/977d520ce04df92af397efd0a8a67303c82eb6c9/README.md#L25-L50) · [Session diagrams](https://github.com/MohdSaifHussain/ts-sentry/blob/977d520ce04df92af397efd0a8a67303c82eb6c9/docs/diagrams.md) |
| Switchyard | 9 | 18 | [README](https://github.com/MohdSaifHussain/switchyard/blob/560c107bef8646ea8d4dcfe21e6dbe5846a591df/docs/showcase/README.md#L16-L111) · [Job API](https://github.com/MohdSaifHussain/switchyard/blob/560c107bef8646ea8d4dcfe21e6dbe5846a591df/src/switchyard/app.py#L922-L999) · [Worker](https://github.com/MohdSaifHussain/switchyard/blob/560c107bef8646ea8d4dcfe21e6dbe5846a591df/src/switchyard/worker.py#L471-L545) |
| Delivery Engine | 4 | 3 | [README](https://github.com/MohdSaifHussain/delivery-engine/blob/4d402932194a26e37f46f63dc9164bdf145dc2ee/README.md#L55-L127) |
| OpsKit | 14 | 11 | [README](https://github.com/MohdSaifHussain/OpsKit/blob/959b352174323076260a7d6b09e0875004bf60a7/README.md#L130-L191) · [Playbooks](https://github.com/MohdSaifHussain/OpsKit/blob/959b352174323076260a7d6b09e0875004bf60a7/opskit4.py#L749-L765) · [Drill rules](https://github.com/MohdSaifHussain/OpsKit/blob/959b352174323076260a7d6b09e0875004bf60a7/opskit4.py#L585-L614) |
| AnalystKit | 6 | 5 | [README](https://github.com/MohdSaifHussain/analystkit/blob/3a516af98229611f55a62cf2288c112648a78c5d/README.md#L185-L208) |

## Review cases

1. **Finding Bridge** — Two source formats enter Ingest. The raw material goes to the sealed store, and the metadata preview takes the review path. An explicit unseal creates an exposure record. The optional writing aid receives no raw material. The ledger supports four exports. They are independent destinations.
2. **TS-Sentry** — The mandate check can stop dispatch. The consequence gate can reject a proposal that is within scope. An out-of-scope refusal, a failed consequence check and a pass all reach the ledger. Review evidence can go to an analyst. The agent has no route to ENFORCE.
3. **Switchyard** — Chat is a request followed by an answer. A job submission returns an ID and polling URL. A later status request can retrieve a result. The two pods invoke the provider independently. A stream delivers work to the worker, and the worker acknowledges and records results. Both pods emit telemetry. Git and Argo CD control deployment separately. A recorded answer depends on successful acknowledgement and result storage.
4. **Delivery Engine** — The README draws three handoffs between four components. Classification and human approval belong inside the planner. The executor contains a stage contract and a set of stage families. The approved plan determines which run. Group membership is separate from execution order.
5. **OpsKit** — The weekly and trend playbooks reach a common volume comparison after different initial checks. The data-quality playbook stops after its own checks, while TOML supplies its own sequence. The driver drill is conditional. Averages do not support the additive attribution. In the example, the second percentage applies inside the first selected segment.
6. **AnalystKit** — Three SQL safeguards are grouped because each covers a different risk. Calculation is deterministic. Only the optional narrative route sends the findings and their hash to the model.

## Maintenance

Update the pinned source and its interpretation together. The source declarations live in `data/projects.json` and the drawing definitions in `tools/gen_diagrams.py`. Regenerate with `python tools/gen_diagrams.py`, then run `python -m pytest tests/test_diagrams.py` and `python tools/check_mobile.py` against a fresh build. Verify the source links and inspect both themes.

The generator checks identity, endpoints, action labels, duplicate links and label or node collisions. Tests also check specific joins, branches, parallel requests and deliberate isolation. Human review is still needed for the meaning of an arrow or a changed source. The separate Prevalence Kit chart follows STEP-13. The case-study outcome tables are evidence, so neither is converted into a flow graph.

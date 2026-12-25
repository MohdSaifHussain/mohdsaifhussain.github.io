"""Generate the inline SVG architecture diagrams under templates/diagrams/.

These maps interpret the versioned project READMEs and referenced implementation
files. The SVG records each connection once, including its direction and action.
The reader uses these same edges for the incoming and outgoing lists. Run after editing the specs below:

    python tools\\gen_diagrams.py

The generator refuses to write a diagram in which any text box overlaps a node
or another text box (REASON=DIAGRAM_OVERLAP), so a label can never start in one
box and end in the next. Widths are estimated from IBM Plex Mono's advance
(0.6em) with a margin, which is conservative rather than exact.

Arrows use a final-segment heading. Only transform and opacity animate.
"""
from __future__ import annotations

import math
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8")

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "templates" / "diagrams"

LABEL_PX = 11      # .d-label   (--type-mono-meta-sm)
EYEBROW_PX = 10    # .d-eyebrow (--type-mono-label, letter-spaced)
CHAR = 0.62        # advance per character, em, with a little margin
LH = 13            # line height inside a node


def text_w(s: str, px: int, spaced: bool = False) -> float:
    return len(s) * px * (CHAR + (0.08 if spaced else 0))


class Diagram:
    def __init__(self, name: str, title: str, width: int, height: int):
        self.name, self.title, self.w, self.h = name, title, width, height
        self.focus = ""
        self.parts = set()
        self.connections = []
        self.nodes: dict[str, dict] = {}
        self.items: list[str] = []      # DOM order = posting order
        self.boxes: list[tuple[float, float, float, float, str]] = []  # collision set

    # ---- geometry helpers -------------------------------------------------
    def node(self, i, x, y, lines, kind="box", w=None, h=None, anchor=None):
        lines = list(lines)
        w = w or max(text_w(l, LABEL_PX) for l in lines) + 24
        h = h or len(lines) * LH + 16
        if kind == "diamond":
            w += 40; h += 22
        self.nodes[i] = dict(x=x, y=y, w=w, h=h, lines=lines, kind=kind)
        self.boxes.append((x, y, x + w, y + h, f"node {i}"))
        return self

    def n(self, i): return self.nodes[i]
    def cx(self, i): d = self.n(i); return d["x"] + d["w"] / 2
    def cy(self, i): d = self.n(i); return d["y"] + d["h"] / 2
    def left(self, i):   d = self.n(i); return d["x"], self.cy(i)
    def right(self, i):  d = self.n(i); return d["x"] + d["w"], self.cy(i)
    def top(self, i):    d = self.n(i); return self.cx(i), d["y"]
    def bottom(self, i): d = self.n(i); return self.cx(i), d["y"] + d["h"]

    # ---- emitters -----------------------------------------------------------
    def eyebrow(self, x, y, text, accent=False):
        cls = "d-eyebrow d-eyebrow--accent" if accent else "d-eyebrow"
        self.items.append(f'<g class="d-item d-region"><text class="{cls}" x="{x}" y="{y}">{esc(text)}</text></g>')
        w = text_w(text, EYEBROW_PX, spaced=True)
        self.boxes.append((x, y - EYEBROW_PX, x + w, y + 3, f"eyebrow '{text[:24]}'"))

    def region(self, x, y, w, h, text, accent=False, ref="", inset=12):
        cls = "d-eyebrow d-eyebrow--accent" if accent else "d-eyebrow"
        key = f' data-part="{esc(ref)}"' if ref else ""
        self.items.append(f'<g class="d-item d-region"{key}><rect class="d-boundary" x="{x}" y="{y}" width="{w}" height="{h}" rx="2"/>'
                          f'<text class="{cls}" x="{x + inset}" y="{y + 16}">{esc(text)}</text></g>')
        tw = text_w(text, EYEBROW_PX, spaced=True)
        self.boxes.append((x + inset, y + 6, x + inset + tw, y + 19, f"region '{text[:24]}'"))

    def emit_node(self, i):
        d = self.n(i); x, y, w, h, lines, kind = d["x"], d["y"], d["w"], d["h"], d["lines"], d["kind"]
        cx, cy = self.cx(i), self.cy(i)
        g = [f'<g class="d-item d-node d-node--{kind}" data-part="{esc(i)}">']
        if kind == "diamond":
            g.append(f'<polygon class="d-shape" points="{cx:.0f},{y:.0f} {x + w:.0f},{cy:.0f} {cx:.0f},{y + h:.0f} {x:.0f},{cy:.0f}"/>')
        else:
            rx = 8 if kind == "store" else 1
            g.append(f'<rect class="d-shape" x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="{rx}"/>')
        y0 = cy - (len(lines) - 1) * LH / 2 + 4
        for k, line in enumerate(lines):
            g.append(f'<text class="d-label" x="{cx:.0f}" y="{y0 + k * LH:.0f}" text-anchor="middle">{esc(line)}</text>')
        g.append("</g>")
        self.items.append("".join(g))

    def describe(self, i, name, note, focus=False):
        """Attach reading notes to the most recently drawn node or region."""
        if i in self.parts or f'data-part="{i}"' not in self.items[-1]:
            raise ValueError("Map part missing or duplicated: " + i)
        self.parts.add(i)
        if focus:
            self.focus = i
        self.items[-1] = self.items[-1].replace(
            'data-part=', f'data-name="{esc(name)}" data-note="{esc(note)}" data-part=', 1)

    def part(self, key, x, y, w, lines, name, note, kind="box", focus=False, h=None):
        if kind == "diamond":
            w -= 40
        self.node(key, x, y, lines, kind, w=w, h=h)
        self.emit_node(key)
        self.describe(key, name, note, focus)

    def member(self, parent, i):
        """An annotation belongs to its group, with no invented flow arrow."""
        self.emit_node(i)
        self.items[-1] = self.items[-1].replace(f'data-part="{i}"', f'data-member="{parent}"')

    def edge(self, a, b, label="", dashed=False, at=None, label_at=None, kind=None, refs=None,
             action="", via=()):
        """a, b: node ids or explicit (x, y) points. `at` picks the ports:
        ('right','left') etc. label_at: explicit (x, y) for the label, else
        just above the midpoint. Labels are collision-checked like nodes."""
        (x1, y1), (x2, y2) = self._ports(a, b, at)
        cls = "d-item d-edge" + (" d-edge--dashed" if dashed else "") + (f" d-edge--{kind}" if kind else "")
        if y2 < y1:
            cls += " d-edge--up"
        if x2 < x1:
            cls += " d-edge--back"
        start, end = refs or (a, b)
        if not isinstance(start, str) or not isinstance(end, str):
            raise ValueError("Coordinate ports must identify their diagram parts")
        action = action or label
        self.connections.append((start, end, action))
        points = [(x1,y1), *via, (x2,y2)]
        route = " ".join(f"{x:.1f},{y:.1f}" for x,y in points)
        px, py = points[-2]
        angle = math.degrees(math.atan2(y2 - py, x2 - px))
        e = [f'<g class="{cls}" data-from="{esc(start)}" data-to="{esc(end)}" data-action="{esc(action)}">'
             f'<polyline class="d-line" fill="none" points="{route}"/>'
             f'<path class="d-tip" transform="translate({x2:.1f} {y2:.1f}) rotate({angle:.2f})" d="M0 0L-9 -4L-9 4Z"/>']
        if label:
            lx, ly = label_at or ((x1 + x2) / 2, (y1 + y2) / 2 - 6)
            e.append(f'<text class="d-edge-label" x="{lx:.0f}" y="{ly:.0f}" text-anchor="middle">{esc(label)}</text>')
            tw = text_w(label, EYEBROW_PX)
            self.boxes.append((lx - tw / 2, ly - EYEBROW_PX, lx + tw / 2, ly + 3, f"label '{label[:28]}'"))
        e.append("</g>")
        self.items.append("".join(e))

    def _ports(self, a, b, at):
        if at is None:
            at = ("right", "left")
        pa = a if isinstance(a, tuple) else getattr(self, at[0])(a)
        pb = b if isinstance(b, tuple) else getattr(self, at[1])(b)
        return pa, pb

    # ---- output -------------------------------------------------------------
    def check(self) -> list[str]:
        out = []
        if self.parts:
            if self.focus not in self.parts:
                out.append(f"{self.name}: invalid starting component")
            if len(set(self.connections)) != len(self.connections):
                out.append(f"{self.name}: duplicate connection")
            for a,b,action in self.connections:
                if not action or a not in self.parts or b not in self.parts:
                    out.append(f"{self.name}: missing endpoint or action for {a} -> {b}")
        for i, (ax1, ay1, ax2, ay2, an) in enumerate(self.boxes):
            for bx1, by1, bx2, by2, bn in self.boxes[i + 1:]:
                if an.startswith("region") or bn.startswith("region"):
                    pass
                if ax1 < bx2 and bx1 < ax2 and ay1 < by2 and by1 < ay2:
                    # a node sitting INSIDE a region rectangle is by design;
                    # only text/eyebrow strips and nodes are compared here.
                    out.append(f"{self.name}: {an} overlaps {bn}")
            if ax2 > self.w or ay2 > self.h or ax1 < 0 or ay1 < 0:
                out.append(f"{self.name}: {an} leaves the {self.w}x{self.h} canvas")
        return out

    def svg(self) -> str:
        head = (f'<svg class="diagram" data-post="" data-focus="{esc(self.focus)}" viewBox="0 0 {self.w} {self.h}" role="img" '
                f'aria-labelledby="{self.name}-diagram-title" xmlns="http://www.w3.org/2000/svg">\n'
                f'<title id="{self.name}-diagram-title">{esc(self.title)}</title>\n')
        return head + "\n".join(self.items) + "\n</svg>\n"


def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


# =============================================================================
# The diagrams. SOURCE names the README lines each is transcribed from.
# =============================================================================

def finding_bridge() -> Diagram:
    # README.md:42-102, 41a33ed. Two input formats. One human gate. Four export formats.
    d = Diagram("finding-bridge", "Finding Bridge: raw content goes to the sealed store. The metadata preview goes to human review and four export formats.", 1200, 410)
    d.eyebrow(6, 18, "SOURCES")
    d.eyebrow(203, 18, "DETERMINISTIC CORE")
    d.eyebrow(1015, 18, "DESTINATIONS")
    d.part("G", 6, 45, 147, ["garak hitlog JSONL"], "garak hitlog", "One supported source format. Its adapter sends records to the same intake as transcripts.")
    d.part("T", 6, 130, 147, ["attack transcript,", "text or JSON"], "Attack transcript", "A text or JSON transcript can enter directly. It does not have to pass through garak.")
    d.part("I", 200, 86, 92, ["ingest"], "Ingest", "Two formats enter here. Ingest seals the raw content and creates a metadata preview for review. Both happen on intake.", focus=True)
    d.part("P", 335, 80, 126, ["safe metadata", "preview"], "Safe preview", "The preview carries length, line count, a keyed digest and flags. Reviewers can assess a finding without reading the raw material.")
    d.part("H", 493, 80, 134, ["stamp: RFC 8785", "hash and chain"], "Stamp", "The deterministic core stamps each finding before the exact-match check.")
    d.part("D", 659, 80, 105, ["dedup,", "exact match"], "Deduplication", "The check identifies exact matches before human review.")
    d.part("C", 797, 58, 168, ["human gate:", "confirm or reject"], "Human review", "A person confirms or rejects the finding. Optional writing suggestions cannot grant approval. The diagram shows one route for recording the decision.", "diamond", h=62)
    d.part("L", 809, 216, 144, ["ledger and head"], "Ledger", "The ledger can supply four output formats. They are separate destinations. No export contains the raw material.", "store", h=46)
    d.region(180, 241, 476, 153, "SEALING BOUNDARY: RAW CONTENT ENCRYPTED AT REST", True, inset=124)
    d.part("S", 192, 315, 153, ["sealed store,", "Fernet blobs"], "Sealed store", "Raw content stays encrypted here. An explicit unseal creates a separate exposure record.", "store")
    d.part("X", 487, 315, 145, ["exposure log,", "append-only"], "Exposure log", "Every explicit read is logged. This is an audit record of access, separate from exports.", "store")
    d.part("AI", 592, 166, 222, ["optional --ai", "prose suggestions only"], "Optional writing aid", "Off by default. It can read the preview and suggest wording to the reviewer. It cannot read the sealed content.", "dashed")
    d.edge("G","I",action="JSONL records")
    d.edge("T","I",action="Text or JSON")
    d.edge("I","S","raw content",at=("bottom","top"),label_at=(308,195))
    d.edge("I","P",action="Metadata only")
    d.edge("P","H",action="Stamp the preview")
    d.edge("H","D",action="Check for a match")
    d.edge("D","C",action="Request a decision")
    d.edge("AI",(841,121),"optional",True,refs=("AI","C"),label_at=(789,155),via=[(841,187)])
    d.edge("C","L",action="Record decision",at=("bottom","top"))
    d.edge("S","X","logged unseal",True,label_at=(414,320),action="Explicit unseal only")
    for n,(key,name) in enumerate([("M","Markdown packet"),("SA","SARIF 2.1.0"),("TR","tracker JSON"),("F","FLARE-AI, provisional")]):
        d.part(key,1018,123+n*68,174,[name],name,"An export of the ledger’s preview and metadata. The raw content stays inside the sealing boundary." if key!="F" else "This export is provisional. The file identifies it as such because the format has no published schema.")
        d.edge("L",key,action="Export")
    return d


def ts_sentry() -> Diagram:
    # README.md:29-50 and docs/diagrams.md, 977d520. ENFORCE is deliberately isolated.
    d = Diagram("ts-sentry", "TS-Sentry: two gates, separate refusal paths and a common ledger. No agent path reaches enforcement.",1200,366)
    d.part("A",6,68,108,["Agent","proposes"],"Agent","An agent can propose an action. Dispatch depends on its mandate.")
    d.part("F",153,68,176,["Input firewall","content is inert data"],"Input firewall","Content is handled as data before the orchestrator checks the proposal.")
    d.part("V",378,47,165,["Mandate check","before dispatch"],"Mandate check","Outside the mandate, dispatch stops. Inside it, the proposal still has to pass the consequence gate.", "diamond",True,h=62)
    d.part("G",633,47,300,["Consequence gate","OBSERVE / ASSEMBLE / RECOMMEND"],"Consequence gate","A failed check produces a rejection. A pass and a rejection both leave evidence in the ledger.", "diamond",h=62)
    d.part("R",380,189,161,["Never executed","and ledgered"],"Outside mandate","An out-of-scope action is recorded without being dispatched.")
    d.part("RJ",702,189,162,["GATE_REJECTION"],"Gate rejection","The rejection is logged. It does not grant authority to act.")
    d.part("L",1002,63,187,["Hash-chained ledger"],"Ledger","Three paths reach the ledger: a pass, a refusal before dispatch and a failed gate. A log entry records the outcome. It does not authorize enforcement.", "store",h=52)
    d.part("H",994,283,203,["Analyst signs","the only route to ENFORCE"],"Analyst review","A human analyst holds enforcement authority. A recorded refusal stays a refusal.", "gate")
    d.part("X",6,250,240,["ENFORCE","unreachable by any agent,","at type level"],"ENFORCE","Deliberately isolated in the source. Agents cannot reach enforcement.", "danger")
    d.edge("A","F",action="Proposal")
    d.edge("F","V",action="Check scope")
    d.edge("V","G","inside")
    d.edge("V","R","outside",at=("bottom","top"),label_at=(495,161))
    d.edge("G","RJ","fails",at=("bottom","top"),label_at=(804,161))
    d.edge("G","L","passes")
    d.edge("R",(1045,115),refs=("R","L"),action="Log refusal",at=("bottom","left"),via=[(460.5,256),(1045,256)])
    d.edge("RJ",(1018,115),refs=("RJ","L"),action="Log rejection",via=[(1018,203.5)])
    d.edge("L","H",at=("bottom","top"),action="Evidence for review")
    return d


def delivery_engine() -> Diagram:
    # README.md:55-127, 4d40293. The source has three arrows connecting four groups.
    d = Diagram("delivery-engine","Delivery Engine: a dataset and goal enter the planner. The approved plan goes to the executor, which assembles the package.",1200,470)
    d.part("A",4,200,120,["User goal","+ dataset"],"Goal and dataset","The goal describes the requested analysis. The dataset supplies its inputs.")
    d.region(164,150,336,175,"PLANNER",ref="planner")
    d.describe("planner","Planner","Classification is deterministic first. The LLM handles ambiguous wording. Human Gate 1 must approve the plan before execution.",True)
    d.node("B1",179,185,["80% deterministic classification,","20% LLM (ambiguity only)"])
    d.node("B2",179,255,["Human Gate 1: plan approved","before execution"],"gate")
    d.region(550,10,420,450,"EXECUTOR: STAGE CONTRACT",ref="executor")
    d.describe("executor","Executor","The plan selects the stages. Each stage checks inputs, runs, hashes outputs, evaluates its gate and records the result. A failed quality gate can halt delivery.")
    d.node("C0",565,40,["declared inputs, execution, output hashed,","gate evaluated, audit entry, next stage"])
    d.node("C1",565,105,["KIT stages: AnalystKit (profile, validate,","dedupe) and OpsKit (weekly-review, drill)","via MCP servers, findings sealed into the store"])
    d.node("C2",565,182,["AI stages: prose and structure only,","every number injected from the store.","Human Gate 2: AI-drafted rules approved by hash"],"gate")
    d.node("C3",565,259,["MODEL stage: deterministic fixed-seed","baseline; metrics hashed; no AI-generated code"])
    d.node("C4",565,323,["STATS stage: deterministic inference,","alpha pre-registered; significance never gates"])
    d.node("C5",565,387,["MATH stage: deterministic shape,","MAD outliers, distribution fits, entropy, temporal"])
    for key in ("B1","B2"): d.member("planner",key)
    for key in ("C0","C1","C2","C3","C4","C5"): d.member("executor",key)
    d.part("D",1000,203,196,["PACKAGE: notebook, reports,","PPT, DQ workpaper, README,","audit log, manifest"],"Package","The artifacts, audit log and manifest travel together. The manifest records a hash tree for the package.", "store")
    d.edge("A",(164,221),refs=("A","planner"),action="Inputs")
    d.edge((500,237),(550,237),refs=("planner","executor"),action="Approved plan")
    d.edge((970,230.5),"D",refs=("executor","D"),action="Verified artifacts")
    return d


def switchyard() -> Diagram:
    # docs/showcase/README.md:16-111 + src/switchyard/{app,job_api,worker}.py, 560c107.
    # Each port has a direction. A job receipt and a later poll are distinct.
    d = Diagram("switchyard","Switchyard: direct completions and queued jobs have different return paths. Both pods send telemetry. Argo CD manages the cluster.",1200,656)
    d.region(363,46,264,502,"KIND KUBERNETES CLUSTER",ref="cluster")
    d.describe("cluster","Kubernetes cluster","The gateway and worker run here. Argo CD reconciles the cluster with the Helm chart. That control path is separate from model requests.")
    d.part("client",6,122,148,["Client","OpenAI-format","requests"],"Client","A direct call returns an answer. A queued request returns a job ID. The client uses that ID to poll for the result.",h=178)
    d.part("gw",385,112,219,["Gateway pod","routing, fallback, quotas,","cost, tracing"],"Gateway","Chat goes to Ollama and returns in the same request. Jobs go to Redis. The gateway gives the caller a job ID so it can check the result later.",focus=True,h=201)
    d.part("worker",385,405,219,["Worker pod","async jobs, same provider","path as the gateway"],"Worker","A consumer group delivers a queued job to a worker. The worker uses the same provider path as the gateway. Only the owner of the acknowledgement writes the result.",h=106)
    d.part("redis",749,281,187,["Redis","quotas, cost records,","job streams and status"],"Redis","The gateway checks quotas and submits jobs here. A worker consumes a stream entry and records the result. A pending job can be reclaimed after a worker failure.","store",h=126)
    d.part("ollama",1003,131,188,["Ollama on the host","qwen3:4b, llama3.2:1b"],"Ollama","Both pods call the same provider. A direct response goes to the gateway. A queued response goes to the worker that issued the call.","store",h=103)
    d.part("otel",26,414,211,["OpenTelemetry Collector","to Prometheus, to Grafana"],"Telemetry collector","The gateway and worker both emit spans and metrics. Prometheus scrapes the collector and Grafana displays those measurements.",h=83)
    d.part("git",26,591,211,["This Git repository","Helm chart on main"],"Git repository","The Helm chart on main specifies the desired cluster state.","store")
    d.part("argo",422,590,140,["Argo CD"],"Argo CD","Argo CD checks the chart against the running cluster and corrects drift. Model requests do not pass through it.",h=46)
    for y,action in [(141,"POST /v1/chat/completions"),(171,"POST /v1/jobs"),(201,"GET /v1/jobs/{job_id}")]:
        d.edge((154,y),(385,y),action,label_at=(269,y-6),refs=("client","gw"))
    for y,action in [(232,"Answer and routing headers"),(261,"Job ID and poll URL"),(290,"Job status or result")]:
        d.edge((385,y),(154,y),action,label_at=(269,y-6),refs=("gw","client"))
    d.edge((604,144),(1003,144),"Direct completion",refs=("gw","ollama"))
    d.edge((1003,180),(604,180),"Model answer",refs=("ollama","gw"))
    d.edge((604,235),(801,281),"Quota, cost and jobs",refs=("gw","redis"),via=[(801,235)],label_at=(704,228),action="Check quota, write cost, submit or look up job")
    d.edge((749,301),(604,301),"Quota / job state",refs=("redis","gw"))
    d.edge((749,359),(520,405),"Job delivery",refs=("redis","worker"),via=[(520,359)],label_at=(677,351))
    d.edge((604,435),(812,407),"Acknowledge and save",refs=("worker","redis"),via=[(812,435)],label_at=(711,429),action="Acknowledge and save result")
    d.edge((604,473),(1056,234),"Queued completion",via=[(1056,473)],label_at=(937,467),refs=("worker","ollama"))
    d.edge((1140,234),(604,504),"Model answer",via=[(1140,504)],label_at=(977,498),refs=("ollama","worker"))
    d.edge((420,313),(138,414),"Spans and metrics",refs=("gw","otel"),via=[(420,351),(138,351)],label_at=(248,345))
    d.edge((385,462),(237,462),"Spans and metrics",refs=("worker","otel"))
    d.edge("git","argo","Helm chart on main")
    d.edge("argo",(492,548),"Reconcile cluster",at=("top","top"),refs=("argo","cluster"),label_at=(564,572))
    return d


def analystkit() -> Diagram:
    # README.md:185-208, 3a516af. The three controls are safeguards, not competing paths.
    d = Diagram("analystkit","AnalystKit: three SQL safeguards protect one deterministic engine. Only findings and their hash can reach optional narrative generation.",1200,350)
    d.part("src",6,141,119,["Source data"],"Source data","The data source is handled by the deterministic engine. It is never sent to the optional narrative model.",h=53)
    d.region(174,28,278,289,"THREE STACKED DEFENCES",ref="guards")
    d.describe("guards","SQL safeguards","These controls cover different risks. The attachment is read-only, query values are bound as parameters, and identifiers are checked against the schema before quoting.",True)
    for n,lines in enumerate([["READ_ONLY attach:","even a successful injection","cannot write"],["Prepared-statement parameter","binding: values can never","become SQL"],["Validate-then-quote identifiers:","names can never become SQL"]]):
        key=f"d{n+1}"
        d.node(key,190,64+82*n,lines,w=246,h=63)
        d.member("guards",key)
    d.part("eng",488,140,134,["deterministic","engine first"],"Deterministic engine","The engine produces the findings. Optional prose comes later and cannot change the calculated results.")
    d.region(654,106,227,127,"AUDIT BOUNDARY",True)
    d.part("hash",666,140,200,["findings hashed","to SHA-256"],"Hashed findings","With validate --ai, only the findings JSON and its hash cross the audit boundary. Validation also works without a model.","store",h=50)
    d.part("model",966,140,213,["only the hash and findings","JSON reach the model"],"Optional AI","The model can describe existing findings. It cannot write SQL, query the source, or produce a number.","dashed",h=50)
    d.part("narr",950,263,246,["narrative labeled: verify against","the deterministic findings above"],"Narrative","Readers verify the narrative against the original deterministic findings.")
    d.edge("src",(174,167),refs=("src","guards"),action="Read source")
    d.edge((452,161),"eng",refs=("guards","eng"),action="Protected queries")
    d.edge("eng","hash",action="Findings")
    d.edge("hash","model","--ai only",True,action="Optional · hash and findings JSON")
    d.edge("model","narr",at=("bottom","top"),action="Draft prose")
    return d


def opskit() -> Diagram:
    # README.md:130-191 and opskit4.py:585-614,749-765, 959b352.
    d = Diagram("opskit","OpsKit: weekly and trend playbooks share a volume comparison. Driver attribution is conditional. A data-quality review ends after its checks.",1200,495)
    d.eyebrow(8,18,"PLAYBOOKS")
    d.eyebrow(253,18,"CHECKS BEFORE COMPARISON")
    d.eyebrow(578,18,"SHARED ANALYSIS")
    d.part("p1",8,54,177,["weekly-review"],"Weekly review","The weekly playbook checks missing values and duplicates as well as time coverage before comparing volumes.")
    d.part("p3",8,143,177,["trend-investigation"],"Trend investigation","The trend playbook checks shape and time coverage before the volume comparison.")
    d.part("p2",8,241,177,["data-quality"],"Data quality","This built-in review checks numeric sanity. It ends after checking time coverage.")
    d.part("p4",8,347,177,["Custom (TOML)"],"Custom playbook","A configuration file supplies the steps. The built-in order does not constrain the custom sequence.","dashed")
    d.part("weekly",253,43,245,["shape, missing, duplicates,","time coverage"],"Weekly checks","These four checks precede volume change in the weekly review.")
    d.part("trend",253,136,245,["shape, time coverage"],"Trend checks","After those two checks the trend investigation joins the same volume comparison used by the weekly review.")
    d.part("quality",253,228,245,["shape, missing, duplicates,","numeric sanity, time coverage"],"Quality checks","This playbook stops here. The built-in data-quality review does not run the driver drill.")
    d.part("custom",253,334,245,["Configured steps","in the declared order"],"Configured steps","Only the steps listed in the TOML file run. Unknown step names are rejected when the file loads.","dashed")
    d.part("change",580,72,175,["Volume change"],"Volume change","Weekly and trend reviews both compare windows. A change at or above the configured threshold can trigger a drill for counts and sums. Averages still get a change result, with no attribution.","gate",True,h=52)
    d.part("days",835,76,128,["Anomaly days"],"Anomaly days","Both built-in reviews check for unusual days after volume comparison, including when no attribution is available.",h=44)
    d.part("concentration",1021,76,166,["Concentration"],"Concentration","The weekly and trend playbooks both finish by measuring concentration.",h=44)
    d.part("driver",567,225,200,["Conditional drill-down","count or sum"],"Driver attribution","The default threshold is a 20% change in either direction. Each deeper contribution is measured inside the segment selected at the previous level.","gate",h=55)
    d.region(538,315,651,151,"WORKED EXAMPLE: EACH LEVEL IS COMPUTED INSIDE ITS PARENT",inset=163)
    d.part("l1",550,372,234,["service='payments' explains 84%","of the change (312 to 578)"],"Payments segment","The first level selects payments. The next split considers payments alone.")
    d.part("l2",920,372,249,["within that, severity='P2' explains","67% (198 to 412)"],"P2 within payments","The second percentage is relative to the parent segment. Its denominator is the change within payments.")
    for key,dest in [("p1","weekly"),("p2","quality"),("p3","trend"),("p4","custom")]:
        d.edge(key,dest,action="Run steps",dashed=key=="p4")
    d.edge("weekly","change",action="Weekly comparison")
    d.edge("trend","change",action="Trend comparison")
    d.edge("change","days",action="Next scheduled step")
    d.edge("days","concentration",action="Final check")
    d.edge("change","driver","Threshold met and metric additive",True,("bottom","top"),(793,183),action="Conditional · threshold and additivity")
    d.edge("driver","l1","Example",True,("bottom","top"),(702,306),action="Example · find leading segment")
    d.edge("l1","l2","Within payments",action="Restrict to the parent")
    return d


DIAGRAMS = [finding_bridge, ts_sentry, delivery_engine, switchyard, analystkit, opskit]


def main() -> int:
    OUT.mkdir(exist_ok=True)
    problems = []
    for make in DIAGRAMS:
        d = make()
        problems += d.check()
        if not problems:
            (OUT / f"{d.name}.svg.j2").write_text(d.svg(), encoding="utf-8", newline="\n")
            print(f"  wrote {d.name:18s} {len(d.nodes):2d} nodes  {len(d.items):2d} items  {d.w}x{d.h}")
    if problems:
        print("DIAGRAM CHECK FAILED")
        for p in problems:
            print(f"  REASON=DIAGRAM_OVERLAP  {p}")
        return 1
    print("DIAGRAMS OK: no text box overlaps a node or another text box")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

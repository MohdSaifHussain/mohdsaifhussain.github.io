"""P5.4: the architecture diagrams are generated, not hand-edited, and no text
in any of them may overlap a node or another text. Both facts are guarded here
so a drawing cannot drift from its generator and a collision cannot ship."""
from __future__ import annotations

import json
import pathlib
import sys
from xml.etree import ElementTree

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import gen_diagrams  # noqa: E402


def test_every_diagram_is_collision_free():
    for make in gen_diagrams.DIAGRAMS:
        d = make()
        assert d.check() == [], d.name


def test_committed_diagrams_match_their_generator():
    """A hand edit to an .svg.j2 would bypass the overlap check; the committed
    file must be byte-identical to what the generator produces."""
    for make in gen_diagrams.DIAGRAMS:
        d = make()
        committed = (ROOT / "templates/diagrams" / f"{d.name}.svg.j2").read_text(encoding="utf-8")
        assert committed == d.svg(), f"{d.name}: run python tools/gen_diagrams.py"


def test_every_declared_diagram_exists_and_is_cited():
    data = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
    names = {make().name for make in gen_diagrams.DIAGRAMS}
    for p in data["projects"]:
        if "diagram" in p:
            assert p["diagram"] in names, p["id"]
            assert (ROOT / "templates/diagrams" / f"{p['diagram']}.svg.j2").exists()
            assert "README" in p.get("diagram_source", ""), f"{p['id']}: cite the README lines"


def test_overlap_checker_refuses_a_collision():
    """Negative control: a label placed on a node must trip the checker."""
    d = gen_diagrams.Diagram("x", "x", 400, 200)
    d.node("a", 0, 50, ["alpha"], w=100); d.node("b", 200, 50, ["beta"], w=100)
    d.emit_node("a"); d.emit_node("b")
    d.edge("a", "b", "a label that sits on beta", label_at=(250, 70))
    assert any("overlaps" in p for p in d.check())


def test_all_connections_have_two_named_endpoints():
    for make in gen_diagrams.DIAGRAMS:
        doc = ElementTree.fromstring(make().svg())
        ids = [item.attrib["data-part"] for item in doc.findall(".//*[@data-part]")]
        assert len(ids) == len(set(ids))
        edges = [g for g in doc if "d-edge" in g.get("class", "").split()]
        assert edges
        for edge in edges:
            for key in ("data-from", "data-to"):
                assert edge.attrib[key] in ids


def test_coordinate_port_without_reference_is_rejected():
    d = gen_diagrams.Diagram("x", "x", 400, 200)
    with pytest.raises(ValueError, match="Coordinate ports"):
        d.edge((1, 1), (2, 2))


def test_connections_preserve_source_directions_and_parallel_requests():
    """Guard the cases where a linear tour gave a misleading interpretation."""
    models = {diagram.name: diagram for diagram in (make() for make in gen_diagrams.DIAGRAMS)}

    def connections(project, endpoint, incoming=False):
        return [(b, msg) if not incoming else (a, msg)
                for a, b, msg in models[project].connections
                if (b if incoming else a) == endpoint]

    def peers(project, endpoint, incoming=False):
        return {node for node, _ in connections(project, endpoint, incoming)}

    assert peers("finding-bridge", "I", True) == {"T", "G"}
    assert peers("finding-bridge", "I") == {"P", "S"}
    assert peers("finding-bridge", "S") == {"X"}
    assert peers("finding-bridge", "L") == {"M", "SA", "TR", "F"}
    assert peers("ts-sentry", "V") == {"G", "R"}
    assert peers("ts-sentry", "G") == {"L", "RJ"}
    assert peers("ts-sentry", "L", True) == {"G", "RJ", "R"}
    assert not peers("ts-sentry", "X", True) and not peers("ts-sentry", "X")
    assert [(a,b) for a,b,_ in models["delivery-engine"].connections] == [
        ("A","planner"), ("planner","executor"), ("executor","D")]
    assert peers("analystkit", "src") == {"guards"}
    assert peers("analystkit", "guards") == {"eng"}
    assert peers("analystkit", "model", True) == {"hash"}
    assert peers("opskit", "change", True) == {"weekly", "trend"}
    assert peers("opskit", "change") == {"days", "driver"}
    assert peers("opskit", "l2", True) == {"l1"}
    assert peers("opskit", "quality") == set()
    assert peers("opskit", "custom") == set()
    assert connections("switchyard", "client") == [
        ("gw","POST /v1/chat/completions"), ("gw","POST /v1/jobs"), ("gw","GET /v1/jobs/{job_id}")]
    assert len(connections("switchyard", "client", True)) == 3
    for node in ("gw", "worker"):
        assert peers("switchyard", node) & peers("switchyard", node, True) >= {"ollama","redis"}
    assert peers("switchyard", "otel", True) == {"gw","worker"}
    assert peers("switchyard", "argo") == {"cluster"}


def test_connections_refuse_an_unresolved_or_repeated_map_edge():
    d = gen_diagrams.switchyard()
    d.connections.append(d.connections[0])
    d.connections.append(("gw", "unknown", "Missing destination"))
    report = d.check()
    assert any("duplicate connection" in item for item in report)
    assert any("missing endpoint" in item for item in report)

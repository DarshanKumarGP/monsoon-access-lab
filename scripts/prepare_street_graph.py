"""Build the bundled Marathahalli motor-vehicle graph from an OSM map export."""

import argparse
from datetime import date
import hashlib
import itertools
import json
from pathlib import Path
from xml.etree import ElementTree


BOUNDS = (77.688, 12.948, 77.705, 12.963)
SPEEDS = {
    "motorway": 60, "trunk": 45, "primary": 40, "secondary": 35, "tertiary": 30,
    "unclassified": 25, "residential": 20, "living_street": 10, "service": 15,
    "motorway_link": 30, "trunk_link": 25, "primary_link": 25,
    "secondary_link": 20, "tertiary_link": 20,
}
ACCESS_KEYS = ("motorcar", "motor_vehicle", "vehicle", "access")
PUBLIC_ACCESS = {None, "yes", "permissive", "designated"}


def prepare(raw, retrieved_on):
    root = ElementTree.fromstring(raw)
    west, south, east, north = BOUNDS
    locations = {}
    for node in root.findall("node"):
        lat, lon = float(node.attrib["lat"]), float(node.attrib["lon"])
        if south <= lat <= north and west <= lon <= east:
            locations[node.attrib["id"]] = [lat, lon]

    points, ways, indices = [], [], {}
    for way in root.findall("way"):
        tags = {tag.attrib["k"]: tag.attrib["v"] for tag in way.findall("tag")}
        kind = tags.get("highway")
        access = next((tags[key] for key in ACCESS_KEYS if key in tags), None)
        if kind not in SPEEDS or access not in PUBLIC_ACCESS or tags.get("service") in {"driveway", "parking_aisle"}:
            continue
        oneway = tags.get("oneway:motorcar", tags.get("oneway"))
        direction = 0
        if oneway in {"reversible", "alternating"}:
            continue
        if oneway in {"yes", "1", "true"} or (
            oneway is None and (kind == "motorway" or tags.get("junction") in {"roundabout", "circular"})
        ):
            direction = 1
        elif oneway == "-1":
            direction = -1

        parts = []
        for inside, nodes in itertools.groupby(
            (node.attrib["ref"] for node in way.findall("nd")), key=locations.__contains__
        ):
            refs = list(nodes)
            if not inside or len(refs) < 2:
                continue
            for ref in refs:
                if ref not in indices:
                    indices[ref] = len(points)
                    points.append(locations[ref])
            parts.append([indices[ref] for ref in refs])
        if parts:
            ways.append([int(way.attrib["id"]), tags.get("name") or tags.get("ref") or kind, SPEEDS[kind], direction, parts])

    return {
        "bounds": BOUNDS,
        "retrievedOn": retrieved_on.isoformat(),
        "inputSha256": hashlib.sha256(raw).hexdigest(),
        "points": points,
        "ways": ways,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--retrieved-on", type=date.fromisoformat, required=True)
    paths = parser.parse_args()
    graph = prepare(paths.input.read_bytes(), paths.retrieved_on)
    paths.output.write_text(json.dumps(graph, separators=(",", ":")) + "\n", encoding="utf-8")

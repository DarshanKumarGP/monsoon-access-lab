"""Build the two public reference layers from a dated tile extract and a GeoTIFF."""

import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path

from PIL import Image
from mapbox_vector_tile import decode
from numpy import arctan, degrees, sinh
from shapely import transform
from shapely.geometry import box, shape


BOUNDS = (77.648, 12.908, 77.776, 13.022)
CLIP = box(*BOUNDS)
ROAD_CLASSES = {"motorway", "trunk", "primary", "secondary", "tertiary", "minor", "bridge"}
CARE_TYPES = {"hospital", "clinic", "doctors"}


def geometry_parts(geometry, geometry_type):
    if geometry.is_empty:
        return
    if geometry.geom_type == geometry_type:
        yield geometry
    elif hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from geometry_parts(part, geometry_type)


def lat_lng(coordinates):
    return [[round(lat, 5), round(lon, 5)] for lon, lat in coordinates]


def streets(tile_directory, snapshot):
    roads = {kind: [] for kind in sorted(ROAD_CLASSES)}
    water = []
    care = {}
    localities = {}
    digest = hashlib.sha256()
    files = sorted(tile_directory.glob("*.pbf"))
    if not files:
        raise ValueError("No vector tiles were provided.")

    for file in files:
        z, x, y = (int(value) for value in file.stem.split("-"))
        raw = file.read_bytes()
        digest.update(file.name.encode())
        digest.update(raw)
        if raw.startswith(b"\x1f\x8b"):
            raw = gzip.decompress(raw)
        tile = decode(raw, default_options={"y_coord_down": True})
        for layer_name in ("transportation", "water", "poi", "place"):
            layer = tile.get(layer_name)
            if not layer:
                continue
            extent = layer["extent"]

            def to_lon_lat(a, b):
                return (
                    (x + a / extent) / (2 ** z) * 360 - 180,
                    degrees(arctan(sinh(math.pi * (1 - 2 * (y + b / extent) / (2 ** z))))),
                )

            for feature in layer["features"]:
                properties = feature["properties"]
                kind = properties.get("class")
                subtype = properties.get("subclass")
                name = properties.get("name:en") or properties.get("name_en") or properties.get("name")
                if layer_name == "transportation" and kind not in ROAD_CLASSES:
                    continue
                if layer_name == "water" and kind == "swimming_pool":
                    continue
                if layer_name == "poi" and (subtype not in CARE_TYPES and kind not in CARE_TYPES or not name):
                    continue
                if layer_name == "place" and not name:
                    continue
                geometry = transform(shape(feature["geometry"]), to_lon_lat, interleaved=False)

                if layer_name == "transportation":
                    for line in geometry_parts(geometry.intersection(CLIP).simplify(0.000025), "LineString"):
                        if kind == "minor" and line.length < .0012:
                            continue
                        path = lat_lng(line.coords)
                        if len(path) > 1 and any(point != path[0] for point in path[1:]):
                            roads[kind].append(path)
                elif layer_name == "water":
                    if not geometry.is_valid:
                        geometry = geometry.buffer(0)
                    for polygon in geometry_parts(geometry.intersection(CLIP).simplify(0.000035), "Polygon"):
                        if polygon.area < .0000001:
                            continue
                        water.append([lat_lng(polygon.exterior.coords), *[lat_lng(ring.coords) for ring in polygon.interiors]])
                elif geometry.geom_type == "Point" and CLIP.covers(geometry):
                    lat, lon = lat_lng(geometry.coords)[0]
                    identifier = (lat, lon, name)
                    if layer_name == "poi":
                        care[identifier] = [lat, lon, name, subtype if subtype in CARE_TYPES else kind]
                    else:
                        localities[identifier] = [lat, lon, name]

    if not any(roads.values()) or not care:
        raise ValueError("The map extract is missing roads or mapped care facilities.")
    return {
        "snapshot": snapshot, "tiles": len(files), "inputSha256": digest.hexdigest(),
        "bounds": BOUNDS, "roads": roads, "water": water,
        "care": sorted(care.values(), key=lambda item: (item[2].casefold(), item[0], item[1])),
        "localities": sorted(localities.values(), key=lambda item: (item[2].casefold(), item[0], item[1])),
    }


def population(raster):
    with Image.open(raster) as im:
        dx, dy, _ = im.tag_v2[33550]
        i0, j0, _, west_origin, north_origin, _ = im.tag_v2[33922]
        geo_keys = im.tag_v2[34735]
        expected_crs = (2048, 0, 1, 4326)
        keys = {tuple(geo_keys[index:index + 4]) for index in range(4, len(geo_keys), 4)}
        if im.mode != "F" or dx <= 0 or dy <= 0 or i0 != 0 or j0 != 0 or expected_crs not in keys:
            raise ValueError("Expected a north-up WorldPop WGS84 float raster.")
        west, south, east, north = BOUNDS
        first_col, last_col = math.floor((west - west_origin) / dx), math.ceil((east - west_origin) / dx)
        first_row, last_row = math.floor((north_origin - north) / dy), math.ceil((north_origin - south) / dy)
        if not (0 <= first_col < last_col <= im.width and 0 <= first_row < last_row <= im.height):
            raise ValueError("The provided raster does not cover the study area.")
        window = im.crop((first_col, first_row, last_col, last_row))
        cells = []
        for r in range(window.height):
            for c in range(window.width):
                count = window.getpixel((c, r))
                if not math.isfinite(count) or count < 0:
                    continue
                left = west_origin + (first_col + c) * dx
                top = north_origin - (first_row + r) * dy
                if west <= left + dx / 2 <= east and south <= top - dy / 2 <= north:
                    cells.append([round(left, 6), round(top - dy, 6), round(left + dx, 6), round(top, 6), round(count)])
    if not cells:
        raise ValueError("No population pixels intersect the study area.")
    return {"epoch": 2020, "resolutionArcSeconds": 30, "bounds": BOUNDS, "cells": cells}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tiles", type=Path, required=True, help="Directory of z-x-y.pbf tiles")
    parser.add_argument("--snapshot", required=True)
    parser.add_argument("--population", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    sources = {
        "openstreetmap-east.json": streets(args.tiles, args.snapshot),
        "worldpop-east.json": population(args.population),
    }
    args.output.mkdir(parents=True, exist_ok=True)
    for name, data in sources.items():
        (args.output / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(name)


if __name__ == "__main__":
    main()

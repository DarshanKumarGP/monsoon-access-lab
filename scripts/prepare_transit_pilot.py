"""Extract direct, dated bus and metro departures for the East Bengaluru exercise."""

import argparse
import csv
import hashlib
import io
import json
import math
import zipfile
from collections import defaultdict
from pathlib import Path


ANCHORS = ((12.999998, 77.67734), (12.987485, 77.73737))
WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
REVISIONS = {
    "bmtc": "a4702664d65bfbb37290a5f75effaa24ead1d9dd",
    "bmrcl": "f402c4c69a5d314320024f84620fa83e909c4188",
}
CHECKSUMS = {
    "bmtc": "812c7d472ff116024ca1e0a7ff6e28662f762ca09265da8d5c7e9f6241cf8a45",
    "bmrcl": "c19f56f32ad53525c71191125409dc8dded12dd2cebfc576ad9a4db23a62b8a7",
}


def rows(archive, table):
    name = table + ".txt"
    if name not in archive.namelist():
        return
    with archive.open(name) as file:
        yield from csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig", newline=""))


def seconds(value):
    if not value:
        return None
    hours, minutes, seconds = map(int, value.split(":"))
    return hours * 3600 + minutes * 60 + seconds


def iso(value):
    return f"{value[:4]}-{value[4:6]}-{value[6:]}"


def walk_seconds(stop, anchor, allowance):
    lat, lon = map(math.radians, anchor)
    dlat = math.radians(float(stop["stop_lat"])) - lat
    dlon = math.radians(float(stop["stop_lon"])) - lon
    distance_km = 6371 * math.hypot(dlat, dlon * math.cos(lat))
    return math.ceil(distance_km * 1.25 / 4 * 60) * 60 + allowance


def extract(path, operator, origin_ids, destination_ids, routes_wanted, station_allowance=0):
    with path.open("rb") as file:
        checksum = hashlib.file_digest(file, "sha256").hexdigest()
    if checksum != CHECKSUMS[operator]:
        raise ValueError(f"{operator}: input archive does not match the pinned source")
    corridor_stops = origin_ids | destination_ids
    with zipfile.ZipFile(path) as archive:
        if list(rows(archive, "frequencies")):
            raise ValueError("Use the explicit-departure GTFS archive.")

        stops = {row["stop_id"]: row for row in rows(archive, "stops")}
        if not corridor_stops <= stops.keys():
            raise ValueError(f"{operator}: one of the configured stops is missing")
        routes = {row["route_id"]: row["route_short_name"] or row["route_long_name"]
                  for row in rows(archive, "routes")}
        trips = {row["trip_id"]: (routes[row["route_id"]], row["service_id"])
                 for row in rows(archive, "trips") if routes[row["route_id"]] in routes_wanted}

        visited = defaultdict(list)
        for row in rows(archive, "stop_times"):
            stop, trip = row["stop_id"], row["trip_id"]
            if trip in trips and stop in corridor_stops:
                visited[trip].append((int(row["stop_sequence"]), row))

        patterns = defaultdict(set)
        for trip, sequence in visited.items():
            route, service = trips[trip]
            boarding = {}
            for _, row in sorted(sequence, key=lambda item: item[0]):
                stop = row["stop_id"]
                if stop in origin_ids and row.get("pickup_type", "0") in ("", "0"):
                    depart = seconds(row["departure_time"])
                    if depart is not None:
                        boarding[stop] = depart
                if stop in destination_ids and row.get("drop_off_type", "0") in ("", "0"):
                    arrive = seconds(row["arrival_time"])
                    for board, depart in boarding.items():
                        if arrive is not None and arrive > depart:
                            patterns[(route, service, board, stop)].add((depart, arrive))

        services_in_use = {key[1] for key in patterns}
        calendars = {}
        for row in rows(archive, "calendar"):
            if row["service_id"] in services_in_use:
                calendars[row["service_id"]] = {
                    "start": iso(row["start_date"]), "end": iso(row["end_date"]),
                    "days": [int(row[day]) for day in WEEKDAYS], "exceptions": {},
                }
        for row in rows(archive, "calendar_dates"):
            if row["service_id"] in services_in_use:
                calendars.setdefault(row["service_id"], {"exceptions": {}})["exceptions"][iso(row["date"])] = row["exception_type"] == "1"

        services = []
        for (route, service, board, alight), departures in sorted(patterns.items()):
            services.append({
                "route": route, "service": service,
                "stops": [stops[board]["stop_name"], stops[alight]["stop_name"]],
                "walk": [walk_seconds(stops[stop], anchor, station_allowance)
                         for stop, anchor in zip((board, alight), ANCHORS)],
                "times": sorted(departures),
            })
        if not services or not services_in_use <= calendars.keys():
            raise ValueError(f"{operator}: missing trips or service calendars for the pilot")
        feed = next(rows(archive, "feed_info"))
        start, end = iso(feed["feed_start_date"]), iso(feed["feed_end_date"])
        return {
            "source": f"https://github.com/Vonter/{operator}-gtfs/tree/{REVISIONS[operator]}",
            "inputSha256": checksum,
            "attributions": list(rows(archive, "attributions")),
            "start": start, "end": end, "calendars": calendars, "patterns": services,
        }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("bus", type=Path)
    cli.add_argument("metro", type=Path)
    cli.add_argument("output", type=Path)
    args = cli.parse_args()

    bus = extract(args.bus, "bmtc", {"2OAdgcEa"}, {"meI4lbGW"}, {"304-K", "304-VB"})
    metro = extract(args.metro, "bmrcl", {"KRAM_PF1", "KRAM_PF2"}, {"ITPL_PF1", "ITPL_PF2"}, {"Purple"}, 120)
    data = {
        "start": max(bus["start"], metro["start"]), "end": min(bus["end"], metro["end"]),
        "bus": bus, "metro": metro,
    }
    if data["start"] > data["end"]:
        raise ValueError("The feed validity dates do not overlap.")
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")

"""Prepare an ODbL routing extract, or rebuild it from the included minimized snapshot."""
import argparse
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import xml.etree.ElementTree as ET

AREAS = {"hoodi": [77.702, 12.981, 77.722, 13.001], "marathahalli": [77.688, 12.948, 77.705, 12.963]}
SPEED = {"motorway":60,"trunk":45,"primary":40,"secondary":35,"tertiary":30,"unclassified":25,
         "residential":20,"living_street":10,"service":15,"motorway_link":30,"trunk_link":25,
         "primary_link":25,"secondary_link":20,"tertiary_link":20}
PATHS = {"path","footway","pedestrian","steps","cycleway","track"}
ACCESS = {"yes","designated","permissive","official"}
KEYS = {"highway","name","name:en","ref","junction","service","access","vehicle","motor_vehicle",
        "motorcar","foot","bicycle","oneway","oneway:motorcar","oneway:motor_vehicle","oneway:bicycle","oneway:foot","area","motorroad","barrier","cycleway"}
MODES = {"drive":["motorcar","motor_vehicle","vehicle","access"],"walk":["foot","access"],"cycle":["bicycle","vehicle","access"]}

def tags(e):
    return {t.get("k"):t.get("v") for t in e.findall("tag") if t.get("k") in KEYS or t.get("k","").endswith(":conditional")}

def snapshot(raw, bounds, date):
    root = ET.fromstring(raw)
    west,south,east,north = bounds
    nodes, ways = {}, []
    for n in root.findall("node"):
        lat,lon = float(n.get("lat")),float(n.get("lon"))
        if south <= lat <= north and west <= lon <= east:
            nodes[n.get("id")] = ([lat,lon], tags(n))
    used = set()
    for w in root.findall("way"):
        t = tags(w)
        if t.get("highway") not in SPEED.keys() | PATHS or t.get("area")=="yes": continue
        parts = []
        for inside, refs in itertools.groupby((n.get("ref") for n in w.findall("nd")), key=nodes.__contains__):
            refs = list(refs)
            if inside and len(refs)>1:
                parts.append(refs)
                used.update(refs)
        if parts: ways.append([int(w.get("id")),t,parts])
    return {"bounds":bounds,"retrievedOn":date,"inputSha256":hashlib.sha256(raw).hexdigest(),
            "nodes":{i:nodes[i] for i in sorted(used,key=int)},"ways":ways}

def allowed(t,mode,default):
    keys = MODES[mode]
    if any(k+":conditional" in t for k in keys): return False
    return next((t[k] in ACCESS for k in keys if k in t),default)

def profile(t,mode):
    kind = t["highway"]
    default = kind in SPEED
    if mode != "drive":
        default = kind not in {"motorway","motorway_link","trunk","trunk_link"} and t.get("motorroad")!="yes"
        if mode=="walk" and kind=="cycleway": default=False
        if mode=="cycle" and kind in {"steps","footway","pedestrian","path"}: default=False
    if not allowed(t,mode,default) or t.get("service") in {"driveway","parking_aisle"}: return None
    if mode=="drive" and kind not in SPEED: return None
    direction_keys = {"drive":["oneway:motorcar","oneway:motor_vehicle","oneway"],"cycle":["oneway:bicycle","oneway"],"walk":["oneway:foot"]}[mode]
    if any(k+":conditional" in t for k in direction_keys): return None
    direction = next((t[k] for k in direction_keys if k in t),None)
    if mode=="cycle" and "oneway:bicycle" not in t and t.get("cycleway","").startswith("opposite"): direction="no"
    if direction is None and mode!="walk" and (kind=="motorway" or t.get("junction") in {"roundabout","circular"}): direction="yes"
    if direction not in {None,"yes","true","1","-1","no","false","0"}: return None
    speed = SPEED.get(kind) if mode=="drive" else (3 if kind=="steps" else 4.8) if mode=="walk" else 15
    return [speed, -1 if direction=="-1" else int(direction in {"yes","true","1"})]

def build(s):
    points=list(s["nodes"])
    index={ref:i for i,ref in enumerate(points)}
    ways=[]
    for wid,t,parts in s["ways"]:
        for mode in MODES:
            p=profile(t,mode)
            if not p: continue
            kept=[]
            for part in parts:
                def traversable(ref):
                    nt=s["nodes"][ref][1]
                    return allowed(nt,mode,nt.get("barrier") in {None,"no"})
                for ok,refs in itertools.groupby(part,key=traversable):
                    ids=[index[ref] for ref in refs]
                    if ok and len(ids)>1: kept.append(ids)
            if kept: ways.append([wid,t.get("name:en") or t.get("name") or t.get("ref") or t["highway"],*p,kept,mode])
    return {**{k:s[k] for k in ["bounds","retrievedOn","inputSha256"]},"points":[s["nodes"][r][0] for r in points],"ways":ways}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("area",choices=AREAS)
    parser.add_argument("--osm",type=Path)
    parser.add_argument("--date")
    args=parser.parse_args()
    pinned=Path("data-sources")/(args.area+".json.gz")
    if args.osm:
        if not args.date: parser.error("--date is required for new downloads")
        s=snapshot(args.osm.read_bytes(),AREAS[args.area],args.date)
        pinned.parent.mkdir(exist_ok=True)
        pinned.write_bytes(gzip.compress(json.dumps(s,separators=(",",":")).encode(),mtime=0))
    s=json.loads(gzip.decompress(pinned.read_bytes()))
    Path("src/data",args.area+"-modes.json").write_text(json.dumps(build(s),separators=(",",":"))+"\n",encoding="utf8",newline="\n")

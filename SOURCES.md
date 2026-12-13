# Data and provenance

## Bundled reference layers

| Layer | Source and processing |
| --- | --- |
| Street map, lakes, locality points | OpenStreetMap contributors, data licensed under [ODbL 1.0](https://www.openstreetmap.org/copyright). The extract is derived from OpenFreeMap's 22 November 2026 OpenMapTiles snapshot `20261122_124456_pt`. Roads and water were clipped to East Bengaluru, simplified for browser use, and separated by map class. Short minor road and very small water features were omitted. |
| Mapped care | Named hospitals, clinics and doctors' offices from the same OpenStreetMap snapshot. The points represent mapped facilities with a mixture of operators and specialties. Capacity, care type, hours and present operating status require independent verification. |
| Population | WorldPop and the University of Southampton, 2020 India population counts adjusted to the UN population estimate. The app clips the approximately 1 km WGS84 grid by cell center and rounds counts for display. Attribution and data terms are on the [WorldPop release page](https://hub.worldpop.org/geodata/summary?id=36811). |

Road, water, locality and mapped care derivatives in `src/data/openstreetmap-east.json` are distributed under ODbL 1.0. WorldPop data remain in their own file under the source terms. The repository MIT license covers the application code.

## Multimodal street coverage, 9 December 2026

The two independently clipped OpenStreetMap API downloads contain Marathahalli and Hoodi. The December 9 graphs contain respectively 587 and 712 distinct routable way IDs. Separate rows for each permitted mode can reference the same way. Both minimized inputs in `data-sources/` and the derived `src/data/*-modes.json` databases are available under ODbL 1.0. Sources: [Marathahalli bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=77.688,12.948,77.705,12.963), [Hoodi bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=77.702,12.981,77.722,13.001), [OpenStreetMap attribution and license](https://www.openstreetmap.org/copyright).

The minimized inputs retain coordinates, shared node references, way IDs and selected routing tags. Raw download SHA-256 values are embedded in both the minimized and generated files. To rebuild from the checked-in snapshots, run:

```sh
python scripts/prepare_multimodal.py marathahalli
python scripts/prepare_multimodal.py hoodi
python scripts/test_multimodal.py
```

The importer clips at node boundaries and preserves intersections by OSM node identity. Mode-specific permissions take precedence over general access tags. Default motor-vehicle one-way rules apply to bicycles unless overridden and pedestrians follow explicit foot-direction rules. Applicable conditional access/direction rules are excluded conservatively. Barrier nodes without modeled permission split paths. Local permissions, turn restrictions, sidewalk continuity, gradients, direction-specific access tags and live hazards are outside this model. See [OSM access](https://wiki.openstreetmap.org/wiki/Key:access) and [OSM one-way tagging](https://wiki.openstreetmap.org/wiki/Key:oneway).

Each endpoint uses the nearest eligible street node within 120 m. Dotted endpoint links are straight-line walking estimates. Each run compares paths within one boundary. Hoodi offers three mapped bus stops and two mapped metro entrances as candidate destinations. It chooses the least estimated walking time under each closure. These approach estimates end at the stop or entrance. The dated KR Puram to Pattandur Agrahara timetable continues to model the separate scheduled ride. Sai Kripa Nursing Home is an OSM clinic point. The optional time-stamped availability observation is entered by the user for this browser session. An observed service change affects only the facility note.

## Marathahalli street routing pilot

The [OpenStreetMap API map extract](https://api.openstreetmap.org/api/0.6/map?bbox=77.688,12.948,77.705,12.963) was retrieved on 2 December 2026. The resulting graph contains 500 mapped ways and 1,600 coordinates under [ODbL 1.0](https://www.openstreetmap.org/copyright). The snapshot checksum is stored in `src/data/marathahalli-streets.json`. Source versions change over time.

Run the following with the downloaded OSM XML to reproduce the extract. The script retains public driving links inside the box, preserves shared node connectivity and one-way directions, and assigns an assumed speed for each road class.

~~~sh
python scripts/prepare_street_graph.py marathahalli.osm src/data/marathahalli-streets.json --retrieved-on 2026-12-02
~~~

The pilot compares trips between three selectable street anchors against one simulated closure at a time. It estimates free-flow travel times using geometric length. Local turn restrictions, time-based access, barriers, current traffic and flood depth are outside this pilot. A detour may exist beyond the extract even when the pilot shows no route.

The optional Google map is an [online geographic reference](https://support.google.com/maps/answer/7101463?hl=en-GB) loaded when selected. The street graph, exercise layers and offline release use bundled data.

## Scheduled transit pilot

The bundled [BMTC GTFS snapshot](https://github.com/Vonter/bmtc-gtfs/tree/a4702664d65bfbb37290a5f75effaa24ead1d9dd) is dated 9 November 2026. It is an unofficial export derived from the Namma BMTC app, with some intermediate stop times interpolated. The [Namma Metro GTFS snapshot](https://github.com/Vonter/bmrcl-gtfs/tree/f402c4c69a5d314320024f84620fa83e909c4188) is dated 17 August 2026. It estimates station-level times from BMRCL published timetables and OpenStreetMap geography. The sources and extract use [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). BMTC retains copyright in some upstream content. Operator and producer attribution and both archive checksums are in `src/data/east-timetables.json`.

The comparison runs eastbound from the KR Puram Metro entrance to the Pattandur Agrahara Metro entrance. It includes direct BMTC 304-K and 304-VB trips between the selected KR Pura Railway Station and ITPL bus stops, and direct Purple Line trips between Krishnarajapura and Pattandur Agrahara. Walking estimates use straight-line distances multiplied by 1.25 at 4 km/h and rounded up. Metro also adds two minutes each for station entry and exit. The boarding switch models a local bus stop suspension for this pilot. It has no effect on the wider corridor model, and the pilot contains no live service updates, bus detour inference, or transfers.

Use the two pinned archives and Python 3.11 or newer to reproduce the extract. The importer checks both archive checksums and retains boardable direct trips, arrival and departure pairs, weekly service and date exceptions. The app accepts dates in the feeds' overlap, 9 November 2026 through 17 August 2027, and treats entered times as IST.

~~~sh
python scripts/prepare_transit_pilot.py bmtc.zip bmrcl.zip src/data/east-timetables.json
~~~

## Build the extracts

The public app and offline release bundle preprocessed data for their default maps. The optional detailed city explorer requests online map tiles only after the user selects it.

For dataset preparation, [OpenFreeMap](https://openfreemap.org/) provides dated tiles and published download limits. The project used 42 z14 tiles from the service, within its one-download size and concurrency limits. Use the dataset's dated vector endpoints and the [WorldPop GeoTIFF](https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/2020/IND/ind_ppp_2020_1km_Aggregated_UNadj.tif). The bounding box is west 77.648, south 12.908, east 77.776, north 13.022. Input tile filenames follow `z-x-y.pbf`. The map JSON includes the snapshot and source tile digest.

With Python and `Pillow==12.3.0`, `mapbox-vector-tile==2.2.0` and its dependencies installed:

~~~sh
python scripts/prepare_layers.py --tiles ./tiles --snapshot 20261122_124456_pt --population ./ind_ppp_2020_1km_Aggregated_UNadj.tif --output ./src/data
~~~

## Exercise model

The exercise retains a small illustrative topology. Most endpoints use mapped locality coordinates, with approximate anchors for a few endpoints. The road and transit lines between them are model connections. Road closures, traffic, care-site outages, schedules, capacities, resident totals, and relief sites are assumptions. The app keeps modeled residents in its coverage calculations and displays historical WorldPop estimates separately.

Walking uses the exercise network's assumed per-link walking times and treats each selected closure as impassable on foot. The road option uses one drive-time estimate for motor vehicles and covers in-vehicle travel time. Ride pickup delays, fares, availability, pedestrian conditions and flood safety require separate data.

## Optional context in v0.8

Open-Meteo supplies modeled current temperature, humidity and wind at the fixed pilot coordinate 12.97, 77.72. Hourly temperature, precipitation and precipitation probability share a timestamped series. The chart and table use the same next 24 hourly periods. Current conditions show the provider's valid time in IST, and the fetch time is displayed separately. After opt-in, the app checks every 15 minutes while visible and on manual refresh. Failed updates label any saved values. Snapshots older than six hours are marked stale. [Open-Meteo forecast documentation](https://open-meteo.com/en/docs). The [free endpoint's terms](https://open-meteo.com/en/terms) allow non-commercial use with limits; data uses CC BY 4.0. The optional service must be reassessed before a commercial launch. No forecast is redistributed as a static observation or interpreted as a road-level flood prediction.

The city explorer uses [MapLibre GL JS](https://maplibre.org/) and the [OpenFreeMap public instance](https://openfreemap.org/quick_start/) for optional street and building detail. Live tiles vary over time and are distinct from the pinned bundled extract. Building extrusions use the tile's render_height and render_min_height properties, which depend on the available mapping and derivation. They are not flood heights or validated engineering measurements. Attribution remains visible on the map; package and transitive runtime licenses are included in both release formats.

[NDMA SACHET](https://sachet.ndma.gov.in/) and [IMD](https://mausam.imd.gov.in/) are outbound official-information links. The app does not ingest, reproduce, or send official alerts. User-entered reports are local inputs; example reports are explicitly labeled exercises. Local review does not establish the truth of an incident or an organization's authorization.

The OpenCity clinic and flooding API requests returned HTTP 403, and the first public Overpass endpoints rejected or timed out on the extract. The dated OpenFreeMap tiles supplied the bundled geographic layers. WRI India describes the city's urban flooding risks and its work with BBMP on the [Bengaluru Climate Action and Resilience Plan](https://wri-india.org/initiatives/bengaluru-climate-action-and-resilience-plan-bcap). Expanding sourced routing beyond the street pilot requires verifying connected streets, facility classifications, and transit data.

## Response capacity assumptions

The 10 December 2026 exercise uses the existing synthetic corridor populations and modeled road times. The defaults are illustrative inputs chosen to demonstrate trade-offs. Each community generates 10 requests per 1,000 modeled residents, rounded up separately. Each clinic has 150 slots and each available team has 100. Outreach teams draw from 150 shared kits, one per request. Scenarios are alternatives, each starting with the same stock. No facility roster, medical record, live supply feed or external API is used.

A closed clinic supplies no slots and cannot count as a reachable service option. An open site with zero slots is geographically in reach but has no capacity. A team must have a path from the depot in that scenario to provide service. Only teams with assigned requests appear in the simulated dispatch list. The separate geographic view shows potential proximity to selected reachable sites without imposing slot limits. These calculations do not establish clinical suitability, staff availability or actual deployment feasibility.

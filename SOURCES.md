# Data and provenance

## Bundled reference layers

| Layer | Source and processing |
| --- | --- |
| Street map, lakes, locality points | OpenStreetMap contributors, data licensed under [ODbL 1.0](https://www.openstreetmap.org/copyright). The extract is derived from OpenFreeMap's 22 November 2026 OpenMapTiles snapshot `20261122_124456_pt`. Roads and water were clipped to East Bengaluru, simplified for browser use, and separated by map class. Short minor road and very small water features were omitted. |
| Mapped care | Named hospitals, clinics and doctors' offices from the same OpenStreetMap snapshot. The points represent mapped facilities with a mixture of operators and specialties. Capacity, care type, hours and present operating status require independent verification. |
| Population | WorldPop and the University of Southampton, 2020 India population counts adjusted to the UN population estimate. The app clips the approximately 1 km WGS84 grid by cell center and rounds counts for display. Attribution and data terms are on the [WorldPop release page](https://hub.worldpop.org/geodata/summary?id=36811). |

Road, water, locality and mapped care derivatives in `src/data/openstreetmap-east.json` are distributed under ODbL 1.0. WorldPop data remain in their own file under the source terms. The repository MIT license covers the application code.

## Build the extracts

The public app and offline release bundle preprocessed data. They make no tile or raster requests at runtime.

For dataset preparation, [OpenFreeMap](https://openfreemap.org/) provides dated tiles and published download limits. The project used 42 z14 tiles from the service, within its one-download size and concurrency limits. Use the dataset's dated vector endpoints and the [WorldPop GeoTIFF](https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/2020/IND/ind_ppp_2020_1km_Aggregated_UNadj.tif). The bounding box is west 77.648, south 12.908, east 77.776, north 13.022. Input tile filenames follow `z-x-y.pbf`. The map JSON includes the snapshot and source tile digest.

With Python and `Pillow==12.3.0`, `mapbox-vector-tile==2.2.0` and its dependencies installed:

~~~sh
python scripts/prepare_layers.py --tiles ./tiles --snapshot 20261122_124456_pt --population ./ind_ppp_2020_1km_Aggregated_UNadj.tif --output ./src/data
~~~

## Exercise model

The exercise retains a small illustrative topology. Most endpoints use mapped locality coordinates, with approximate anchors for a few endpoints. The road and transit lines between them are model connections. Road closures, traffic, care-site outages, schedules, capacities, resident totals, and relief sites are assumptions. The app keeps modeled residents in its coverage calculations and displays historical WorldPop estimates separately.

The OpenCity clinic and flooding API requests returned HTTP 403, and the first public Overpass endpoints rejected or timed out on the extract. The dated OpenFreeMap tiles supplied the bundled geographic layers. The [Bengaluru Climate Action Plan](https://apps.bbmpgov.in/bcap/PDF/BCAP%20Summary%20Doc_13thJune.pdf#page=23) provides flood susceptibility context. Future sourced routing requires a routable graph and verification of connected streets, public facility classifications, and transit data.

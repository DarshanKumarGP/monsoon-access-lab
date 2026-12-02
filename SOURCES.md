# Data and provenance

## Included exercise

The first version embeds a manually authored demonstration fixture. It uses Bengaluru locality names and an illustrative corridor. The build reproduces the fixture without fetching data and does not embed public dataset files.

## Sources for the sourced case study

| Layer | Candidate source and status |
| --- | --- |
| Roads | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL. A small East Bengaluru extract request succeeded. Graph extraction, date pinning, and attribution for the bundled extract are pending. |
| Flood susceptibility | [Bengaluru Climate Action Plan](https://apps.bbmpgov.in/bcap/PDF/BCAP%20Summary%20Doc_13thJune.pdf#page=23) and [OpenCity flood locations](https://data.opencity.in/dataset/flooding-locations-in-bengaluru-urban). Flood susceptibility is background for designing exercise scenarios. The OpenCity API request returned HTTP 403 during first-pass validation. |
| Primary care | [OpenCity Bengaluru health data listings](https://data.opencity.in/dataset/?_organization_limit=0&groups=bengaluru&license_id=other-pd&tags=Health). The listing identifies a public-health-centre map. The OpenCity API request returned HTTP 403 during first-pass validation. Verify mapped points independently before bundling. |
| Population | [European Commission GHS-POP](https://human-settlement.emergency.copernicus.eu/download.php?ds=pop). Choose one published snapshot, record the epoch and grid resolution, and check the study-area transformation. |
| Transit | [Mobility Database BMTC feed listing](https://mobilitydatabase.org/feeds/gtfs/mdb-2013) and [Vonter BMTC static data](https://github.com/Vonter/bmtc-gtfs). Assess age, licensing, and corridor coverage before redistribution. Availability in the exercise is separate from current service status. |

The data and model should be reviewed together before interpreting a sourced result. Date the road graph and population extract, label hypothetical closures and candidate sites, and keep actual route status, care site capacity, and field permissions as separate questions for an exercise lead.

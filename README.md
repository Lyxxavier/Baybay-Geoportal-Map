# Baybay Geoportal: Manila Bay Reclamation Projects

An interactive web map showing coastal reclamation projects around Manila Bay. Anyone can open it in a browser to see where projects are, what stage they are at, and how large they are. No login or install is needed.

> **Status:** The Projects and Findings views load supplied inventory metadata from `data/Official-GeoPortal.geojson` and unique shapefile-derived boundaries from `data/SHAPEFILESON.geojson`, excluding Batangas. Records are matched by `fid`, normalized to project statuses and reported areas, and drawn on the map.

## Project purpose

Baybay Geoportal presents Manila Bay reclamation information in a public-facing, map-based interface. It combines project inventory metadata with shapefile-derived boundaries so that users can browse, search, filter, and inspect reclamation records without requiring an account or database.

The portal is designed for three audiences: affected coastal communities, students and researchers, and advocates who need to understand the scale and status of reclamation proposals in accessible terms.

## Key features

- Three-tab interface: Projects, Findings, and Advocacy.
- Interactive Leaflet map with 12 unique project boundary features after grouping duplicate records.
- Project pagination with five records per page and Previous/Next controls.
- Search and Planned/Ongoing/Completed status filters.
- Dynamic project, reported-area, and mapped-boundary statistics.
- English and Filipino labels with browser-persisted language preference.
- Desktop and 390px mobile layouts with a compact single-row phone header.
- Manila Bay coastal, ecology, livelihood, population, and environmental-risk findings.
- Advocacy photographs and supplied source links.

## What you can do on the map

- Review the supplied official GeoJSON project records; verify source coverage and geometry before treating the inventory as complete.
- Filter by **Planned**, **Ongoing**, or **Completed**; search by project name, status, or proponent.
- Browse all matching records in batches of five using **Previous** and **Next** controls. Search and status filters reset the list to page 1.
- See source-record totals, normalized project counts, PRA-reported area, and the number of records with mapped boundaries.
- Switch between English and Filipino labels with a language control that remembers the selection in the browser.
- Review Manila Bay coastal geography, ecology, livelihoods, population, and environmental-risk findings.

## Site tabs

- **Projects** contains the Manila Bay map, searchable and filterable project records, and five-record pagination.
- **Findings** summarizes project inventory data alongside Manila Bay coastal, ecological, livelihood, population, and environmental-risk information.
- **Advocacy** presents Manila Bay para sa Tao advocacy information, photographs, and supplied reading/video links.
- Status filters and Reset update the project list, pagination, and summary.

## Project structure

```
Baybay-Geoportal-Map/
├── index.html          Page layout and tab content
├── style.css           Site styling and responsive layouts
├── map.js              Map, filters, project list, statistics and tab switching
├── images/
│   └── advocacy/       Advocacy photographs
├── data/
│   ├── Official-GeoPortal.geojson  Official project inventory metadata
│   └── SHAPEFILESON.geojson        Shapefile-derived project boundaries
└── README.md           This file
```

The site is plain HTML, CSS and JavaScript. It uses [Leaflet](https://leafletjs.com/) for the map and OpenStreetMap for the background tiles, both loaded from the internet. There is nothing to build. The interface also uses a responsive layout and an English/Filipino translation dictionary.

## Run it locally

Browsers block a page from reading data files when it is opened directly from a folder, so use a small local server:

```bash
cd Baybay-Geoportal-Map
python -m http.server 8000
```

Then open <http://localhost:8000>. The app loads `data/Official-GeoPortal.geojson` for inventory metadata and `data/SHAPEFILESON.geojson` for mapped boundaries.

## Publish it (Vercel)

The portal is a static site, so it needs no build step.

1. Put the folder in a Git repository (GitHub, GitLab or Bitbucket).
2. In [Vercel](https://vercel.com), choose **Add New → Project** and import the repository.
3. Set **Framework Preset** to **Other**. Leave **Build Command** and **Output Directory** empty.
4. Select **Deploy**.

Or from the command line: `npx vercel` inside the project folder, then `npx vercel --prod` to publish.

Every later push to the main branch redeploys automatically. GitHub Pages or any ordinary web server will also work, because the site is only static files.

## Data architecture

The application loads two read-only GeoJSON files:

- `data/Official-GeoPortal.geojson` supplies project metadata such as names, LGUs, proponents, purposes, statuses, dates, and reported areas.
- `data/SHAPEFILESON.geojson` supplies polygon and multipolygon boundaries.

The loader matches a shape feature to an inventory record by its `fid` value and attaches the geometry to the corresponding project. It sums distinct `area_ha_reported` values within each unique project, so repeated island records do not add the same area twice. It excludes Batangas records, keeps the remaining 25 source records, groups them into 12 unique projects, combines island polygons, and paginates five projects at a time.

A database is unnecessary for this static read-only inventory unless the data requires multi-user editing, frequent updates, access control, or change history.

## Updating the data

Replace `data/Official-GeoPortal.geojson` or `data/SHAPEFILESON.geojson` when verified source data is updated. Keep `fid` values consistent between the two files so each project retains the correct boundary.

For inventory-only updates, the `status`, `area_ha_reported`, `name`, `lgu`, `proponents`, `purpose`, and `description` fields provide the primary project information. For geometry updates, preserve valid WGS 84 polygon or multipolygon coordinates.

### Required format

- File type: **GeoJSON**, a `FeatureCollection` of `Polygon` or `MultiPolygon` features when verified boundaries are available. A feature may have `geometry: null` if it is an unlocated source record; the site lists it but does not draw it.
- Coordinate system: **WGS 84 (EPSG:4326)**, longitude first, then latitude.
- One feature per project, with these properties:

| Property   | Type   | Description                                              | Example                  |
|------------|--------|----------------------------------------------------------|--------------------------|
| `project_id` | text | Optional stable project identifier                       | `"MB-001"`               |
| `name`     | text   | Project name                                             | `"Pasay Offshore Area"`  |
| `status`   | text   | Must be `Planned`, `Ongoing`, or `Completed`               | `"Ongoing"`              |
| `area_ha`  | number | Reported project area in hectares; not necessarily reclaimed area | `65.0`       |
| `agency`   | text   | Responsible agency or proponent                          | `"Agency name"`          |
| `year`     | number | Year of approval, start or completion (pick one and keep it consistent) | `2024`     |

Example feature:

```json
{
  "type": "Feature",
  "properties": {
    "project_id": "EXAMPLE-001",
    "name": "Example Reclamation Area",
    "status": "Planned",
    "area_ha": 30.0,
    "agency": "Example Agency",
    "year": 2028
  },
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[120.905, 14.490], [120.920, 14.490], [120.920, 14.478], [120.905, 14.478], [120.905, 14.490]]]
  }
}
```

The first and last coordinate of every polygon ring must be the same point.
For each project, include a `Polygon` or `MultiPolygon` only when the boundary is verified; do not make approximate shapes from project area figures or place the project at a guessed map coordinate. Cite and date all non-spatial records, and distinguish reported project area from area reclaimed or remaining.

### Exporting from QGIS

1. Open the project layer. Check the attribute table has the five fields above, with exactly those names.
2. Right-click the layer, then **Export → Save Features As…**
3. Format: **GeoJSON**. CRS: **EPSG:4326 – WGS 84**.
4. Under Layer Options, set **COORDINATE_PRECISION** to `6`.
5. Save, then copy the file into `data/`.

### Exporting from ArcGIS Pro

1. Make sure the feature class has the five fields above.
2. Run the **Features To JSON** tool (Conversion Toolbox). Tick **Output to GeoJSON** and **Project to WGS 1984**.
3. Save the output and copy it into `data/`.

### Check before publishing

- Confirm inventory and shape files contain matching `fid` values.
- Paste the shape file into <https://geojson.io> to confirm it displays in the correct location.
- Confirm every `status` value is one of `Planned`, `Ongoing`, or `Completed`.
- Verify reported areas are identified as inventory figures, not independently surveyed reclaimed areas.

## Defense validation summary

The final implementation has been checked for:

- 25 scoped source records grouped into 12 unique projects.
- 3293.0 ha from summed distinct reported-area values, including Planned projects.
- 12 combined project boundary features; only Batangas excluded.
- Five-project pagination across two pages.
- Planned, Ongoing, and Completed filtering.
- English and Filipino translation behavior.
- Desktop and 390px mobile layouts.
- No horizontal overflow in Projects, Findings, or Advocacy at 390px.
- JavaScript syntax and HTML/CSS editor diagnostics.

The GeoJSON, Findings, and advocacy figures should still be reviewed and dated before public or academic publication. This README documents the software and data integration, while [`DATA_NOTICE.md`](./DATA_NOTICE.md) records the current source and geometry caveats.

## Data source and licensing

The Projects view loads supplied metadata from `data/Official-GeoPortal.geojson` and mapped boundaries from `data/SHAPEFILESON.geojson`. It matches records by fid and does not infer unverified boundaries. See [`DATA_NOTICE.md`](./DATA_NOTICE.md) for source and geometry status.

| Item                         | Details                         |
|------------------------------|---------------------------------|
| Data notice                  | [`DATA_NOTICE.md`](./DATA_NOTICE.md) |
| Intended agency / provider   | Philippine Reclamation Authority (intended source; not verified) |
| Dataset name and version | `Baybay-GeoPortal` / supplied GeoJSON |
| Date obtained / last update | Not supplied in the repository |
| Data licence / terms of use  | Not supplied or verified; no reuse permission asserted |
| Official pages referenced   | PRA project pages for the 360-ha Pasay project and 265-ha Pasay Harbor City project |
| Contact for corrections      | _to be added_                   |

Background map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL.
The website's original source code is licensed under the [MIT License](./LICENSE); this does not cover datasets or third-party materials.

## Limitations

- The 25 scoped inventory records are grouped into 12 unique projects and linked to shapefile-derived polygons by fid. Geometry and source coverage still need independent verification.
- The map reflects the supplied data, not live conditions.
- Status values are simplified to three categories.

## Contact

_Add the name and email of the team or office responsible for this portal._

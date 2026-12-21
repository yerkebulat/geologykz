# kzgeology

A free interactive atlas of geological maps of Kazakhstan.

[![The 1967 geological map of Kazakhstan, shown on kzgeology](cloudflare-atlas/public/og.png)](https://kzgeology.com)

Live site: [kzgeology.com](https://kzgeology.com) (English, русский, қазақша)

## What it is

kzgeology is a public geological map of Kazakhstan. It gathers published maps and official subsoil data in one viewer, with no login. Printed sheets and figures are georeferenced, then cut into tiles so only the area in view is loaded. Vector layers are traced from those sources and drawn over the map.

The map includes the 1967 Geological map of the Kazakh SSR at 1:1,500,000, 502 Gosgeolkarta sheets at 1:200,000 with a decoded VSEGEI legend, faults, mineral deposits, earthquakes, geophysical rasters, and official subsoil-use data.

## Features

- 502 geological sheets at 1:200,000, as georeferenced scans, with a searchable VSEGEI-style legend for stratigraphy, intrusives, and conventional signs
- The 1:1,500,000 geological map, with its fault and mineral-deposit layers
- Earthquakes, active and regional faults, magnetic anomaly, seismic hazard, and other geophysical layers
- USGS mineral assessments and related maps
- Official subsoil-use layers, including active licenses, land open to apply, auctions, and PUGFN (oil, gas, uranium)
- Tools to measure distance and area, draw an elevation profile, log GPS points, compare two layer stacks with a slider, tilt the map in 3D, and print a map to PDF
- The interface is in English, Russian, and Kazakh

A list of every public layer and sheet is at [kzgeology.com/maps](https://kzgeology.com/maps).

## Data sources

A full, citable list is on the [Sources](https://kzgeology.com/sources) page. The main ones are:

- All-Union Aerogeological Trust, 1967. *Geological map of the Kazakh Soviet Socialist Republic and adjacent territories of the union republics*. Scale 1:1,500,000. Editor: V. F. Bespalov. Detailed faults and mineral deposits on the site were digitized from this map.
- Gosgeolkarta. Geological map of the USSR, scale 1:200,000. 502 sheets covering Kazakhstan. Scans from Mail.ru and [Geokniga](https://geokniga.org).
- U.S. Geological Survey mineral resource assessments and maps, including copper, potash, coal, and mineral facilities, plus basin maps of Chu-Sarysu and Teniz, and the ANSS Comprehensive Earthquake Catalog.
- Daukeev, S. Zh., Uzhkenov, B. S., et al. (eds.). *Atlas of the Lithology-Paleogeographical, Structural, Palinspastic and Geoenvironmental Maps of Central Eurasia*. Used here for main tectonic structures, sedimentary cover structure, historic-geological sections, and the geoenvironmental maps.
- Active fault databases (Tien Shan Active Fault Database, GEM Global Active Faults, and the Quaternary fault database for central Asia), World Bank seismic hazard, NOAA EMAG2 magnetic anomaly, the World Stress Map, and the Global Heat Flow Database.
- GLiM surface lithology, GLHYMPS 2.0 permeability, glacial landforms, and Randolph Glacier Inventory outlines.
- Research figures and datasets from published papers, including Windley et al. 2007, Li et al. 2018, Safonova and Perfilova 2023, Safonova et al. 2024, and Wu et al. 2023.
- Official subsoil-use data from the [Unified Subsoil Use Platform](https://minerals.e-qazyna.kz).
- Terrain from Mapzen/Tilezen via AWS Open Data, with elevation data courtesy of the U.S. Geological Survey and NOAA.

Each layer keeps the terms of its original source. The Active faults layer includes GEM traces and is therefore also offered under CC BY-SA 4.0.

## Contribute

If you have the right to share a map, submit it with the [Donate maps](https://kzgeology.com/contribute) form. Mining companies, geological surveys, and other institutions are welcome; work that is included will be credited. Name the institution in the note. Each submission is reviewed before it is added.

If you hold rights in a map or dataset on this site and believe it should not be shown, write through the same form. It will be removed on request.

## Authors

- Aknur Zhakanova
- Yerkebulan Tazabek

Many thanks to contributors:

- Dr. Milovan Fustic
- Almaz Nyshanbay
- Dr. Jovid Aminov
- Marat Khakimzhanov
- Dr. Bas den Brok
- Azamat Zhumagali
- Iliyas Mukhtar
- Dr. Mahmoud Leila
- Bekzhan Smagambetov
- Gulsayanurailym Khabiyeva
- Yerkebulan Yermekov
- and others.

## Code

The map is built with [MapLibre GL JS](https://maplibre.org/) and [PMTiles](https://github.com/protomaps/PMTiles). The site runs on Cloudflare Workers. Tiles and layer catalogs are stored on Cloudflare R2 and are not in this repository.

The live app is in `cloudflare-atlas/`. A push to `main` deploys the public site at [kzgeology.com](https://kzgeology.com). The old GitHub Pages tree has been removed from this repository, and Pages is disabled.

The code that runs the site is public in this repository. The code is open and the maps are free to view and print in the browser, but bulk downloading of the map archives is not permitted. The map data are hosted separately. The code is © Yerkebulan Tazabek and Aknur Zhakanova, all rights reserved; see LICENSE. Map layers follow the terms of their original sources, listed at [kzgeology.com/sources](https://kzgeology.com/sources).

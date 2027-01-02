# Data & image credits · 数据与图片来源

## Location and weather

- James’s California Dive Guide V0.2A provided the original index reference for 105 locations. KelpDive has its own interface and trip calculations. See the individual source URLs in [catalog.js](public/catalog.js) and site descriptions in [spotTips.js](public/spotTips.js). Omitted coordinates indicate an unresolved location. An approximate user report is not a navigation waypoint.
- [California Coastal Commission coastal access](https://www.coastal.ca.gov/access/), municipalities, county parks, operators and [State Parks](https://www.parks.ca.gov/) provide entrance, parking and access information. The source URL, scope and verification date for each access record are in [guideData.js](public/guideData.js). [Dive shop sources](docs/shops.md) include addresses and service restrictions.
- [NWS](https://www.weather.gov/documentation/services-web-api), [NOAA NDBC](https://www.ndbc.noaa.gov/), [NOAA CO-OPS](https://tidesandcurrents.noaa.gov/), [Aviation Weather Center](https://aviationweather.gov/), [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api) and its model providers supply observations and forecasts. Credit model providers and follow [Open-Meteo terms](https://open-meteo.com/en/terms) and the [CC BY 4.0 attribution terms](https://creativecommons.org/licenses/by/4.0/) for their data. A surface cell may be many kilometers offshore. The model is not an underwater current meter.
- [CDFW ocean fishing map](https://wildlife.ca.gov/OceanSportfishMap), [Southern California regulations](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/Southern) and [in-season notices](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Inseason). The app displays dated summaries and links. Always check current rules.
- The dive checklist and gas worksheet support discussion with trained buddies. Review [DAN safety resources](https://dan.org/safety-prevention/). No decompression model or individualized clearance is provided.
- [Water mask](public/assets/water-rows22.json) — water intervals derived from the same Mapzen relief below. Run `node scripts/flow-mask22.cjs` with Chrome and Playwright to regenerate after replacing `bight.png`. The intervals do not contain measurements or navigational boundaries. 海陆显示掩膜来自下列地形图，仅用于限制流线绘制范围。
- Relief based on [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) and [regional contributors](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) · ETOPO1 — NOAA · 3DEP, GMTED2010 & SRTM — USGS · Mexico — INEGI, Continental relief, 2016. Interactive location tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

## Assets

- [135 location, vessel, type and reference photographs](public/PHOTOS.md) with original source links, individual licenses, authors and transformations. The README preview uses the Shaw’s Cove image by Vanessa Kay, Crystal Cove and Salt Creek images. See their respective entries in the credits for authors, modifications and licenses.
- [149 field guide photographs](public/PHOTOS.md) include iNaturalist observations, Wikimedia Commons files, NOAA plates and BOLD research specimens. Group entries show a named example. Each profile links to CDFW. Six webcams use the original publisher players and five open on the host site. External media stay with their rights holders.
- [Leaflet](public/assets/leaflet-LICENSE.txt), [Lucide](public/assets/lucide-static-LICENSE.txt), [Manrope](public/assets/manrope-LICENSE.txt).

## Corrections · 纠错

请通过 Issues 提供地点名称、核对时间、公开出处与修改建议。外链内容和第三方数据归各自发布者所有。访客发帖、照片与个人行程未作为开发样例提供。


## Planner and coverage · 行程数据

[Forecast sampling](public/sampling.json) is keyed by guide ID. 16 entries use shore locations and 94 use area references, including 86 boat destinations. Multiple spots share a model cell. Distances refer to sampling points. A [NOAA tide station](https://tidesandcurrents.noaa.gov/) is linked to 108 spots, and 105 spots have a designated [NDBC](https://www.ndbc.noaa.gov/) buoy. The planner suppresses missing, older than two hours or distant wave readings. Sources can be temporarily unavailable. The air, sea and surface flow models come from [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api). Alerts are filtered by effective time, with [NWS](https://www.weather.gov/documentation/services-web-api) regional briefings shown separately. [OC Beachinfo](https://ocbeachinfo.com/) covers rain and water quality.

[图像和入口数据](public/guideData.js)分别标注地点实景、历史资料、岸线和参考登船港。每个出发港可以服务多个目的地，须向船方确认。图集和视频属于各自的发布者。Lazy Days 的 [历史舰照](https://www.navsource.net/archives/10/15/150359.htm) 依据 [Marissa 的船史](https://marissacharters.com/sites/lazy-days) 关联。

The calendar compares the selected arrival hour plus two subsequent hourly samples. The filter flags significant wave height ≥ 1 m, wind ≥ 6 m/s or gusts ≥ 9 m/s, and requests review at modeled surface current ≥ 0.5 kn. These preferences favor calmer forecasts. They do not establish safe diving limits. The comparison button ranks lower forecast wave height and wind at the same arrival time, excluding blocked and incomplete wind, wave, flow or tide windows. Confirm posted closures, local water quality, depth, exits, buddies and actual conditions.

### Opening film · 首页影片

Footage courtesy of NOAA Fisheries. This silent Pacific montage includes sea lions off Santa Barbara Island and dolphins, reef fish and a turtle in the Northwestern Hawaiian Islands. [Sources, excerpt timings, license notices and edits](public/PHOTOS.md). The source B-roll packages are marked public domain in the US. Preserve the agency credit. No endorsement is implied.

[NOAA Ocean Service](https://oceanservice.noaa.gov/facts/oceanwater.html) documents ocean coverage of Earth's surface.

### Visibility outlook · 实验性水下能见度预期

Generated using E.U. Copernicus Marine Service Information · [Global biogeochemistry forecast](https://doi.org/10.48670/moi-00015) · [Ocean Colour L4](https://doi.org/10.48670/moi-00279). Point samples use the [public WMTS](https://help.marine.copernicus.eu/en/articles/6478168-how-to-use-the-copernicus-marine-web-map-tile-service-wmts) and fixed site coordinates. Daily surface light attenuation (Kd, 0.25°, up to 33 km away) and interpolated satellite Secchi depth (ZSD, ~4 km, within 7 km and at most three UTC calendar days old) are **not horizontal underwater visibility in metres**. Adjacent coves can share cells. Only the selected day on the ranking page gets the optical screen.

KelpDive's experimental algorithm is an uncalibrated planning preference. Scale Kd from 0.15 to 0.04 m⁻¹ and ZSD from 4 to 20 m to [0,1], weighting them 45% and 55% when both are available. Subtract up to 0.45 for modeled significant wave height (0.45–1.5 m, maximum from −6 h to +2 h) and up to 0.35 for modeled precipitation (0–10 mm over 26 hourly samples ending at +2 h) using [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api). Cut points 0.34 and 0.67 divide the three relative bands. No optical input, incomplete weather inputs or area-only coverage means no estimate. No private feeds are scraped.

The latest same-site community report within 24 h of arrival receives 80% of the visibility component if both inputs exist, 100% when it is the only input. Model alone earns up to 50%, capped at 30% with one proxy or beyond 48 h. Reports and the outlook are compared qualitatively only within an hour and the same UTC product day. This is not a retrospective forecast accuracy score. Reports are unverified. An outlook cannot override an advisory. Surf rankings exclude this component.

海况和透明度的分档未经当地实测校准，不代表入水许可。横向能见度以同点潜友实报为参考，不将卫星垂直透明度换算为水下水平视距。冲浪指南的表层流与 NWS 离岸流风险分别显示。

## Regional comparison and request limits · 区域对照与限流

[Windfinder](https://www.windfinder.com/about/windfinder-for-businesses) opens on the corresponding regional forecast page for each OC profile. KelpDive does not download, embed or score their data. See the [widget conditions](https://www.windfinder.com/help/other/widgets) before changing this integration. Arrival links are listed per site in public/arrival.js. Walking destinations are public landmarks, not underwater waypoints. Rates and restrictions can change.

The browser coalesces equal model queries and reuses parsed, validated public forecasts within their original freshness limits. A 429 response pauses requests for the affected host using Retry-After when available, with a one-minute fallback. If HF radar lacks local coverage, the browser requests the native SMOC grid for the selected coastal region. The OC fallback uses 138 coordinates in two batches, compared with 286 coordinates in four for the full grid. These counts measure requests and coordinates, not provider billing. [Open-Meteo usage limits](https://open-meteo.com/en/pricing) still apply.

Windfinder 链接只用于区域对照，未把它的数据写入排名。橙县备用洋流模型在浏览器按海区取数，保留原始格距与时间。相同请求合并，缓存沿用上游获取时间。收到限流响应后按服务端要求暂停请求，无法取得等待时间时暂停一分钟。

## Forecast history

`oc-vis-1` uses the same Copernicus, wave and precipitation inputs as the experimental clarity outlook above. It does not use community reports to predict a band. An uncached server planning request for a pilot site can save the first valid run in each three-hour UTC cycle. The forecast stores input provenance and targets one to 36 hours out. Failed or missing runs are not reconstructed. Runs older than 180 days are pruned on successful writes.

A six-hour GitHub Actions job runs the same public-data model from main for all six sites. It publishes only forecast inputs, grades and provenance to [oc-outlook](https://github.com/Drjackxiaoyuchen/KelpDive/tree/oc-outlook). It cannot see the reports database. A read of the public summary triggers background import from this fixed project URL. Imports require a valid model version, forecast structure and timestamps within one hour. The server uses its own receipt time for validation, never a backdated issue time from the file. First valid run wins in each cycle. Both paths can miss cycles if APIs or GitHub are unavailable. Only forecasts that reached the server in advance are eligible.

The workflow runs on main in this repository only. Its write step targets the oc-outlook branch. Disable **OC visibility outlook** in Actions to stop these scheduled updates. Run manually after a prolonged pause and check for fresh timestamps on `/api/visibility`.

The dashboard checks the latest 2,000 eligible public reports in the preceding 90 days. Only explicit horizontal visibility from signed-in underwater activities at exact pilot sites qualifies. Guests, county-only posts, hidden or deleted reports and private logs do not qualify. The nearest hour must fall on the same Pacific date within 30 minutes. One first reading per account per site-hour contributes to the median. The latest matching forecast must predate both the target hour and the earliest observation by at least one hour.

Bands are below 3 m, 3 to under 8 m and at least 8 m. One matched site-hour is one sample. The dashboard shows agreement after ten samples. Higher and lower forecast bands count separately. Afternoon (12–18 PT) and wet-window (26 h modeled precipitation ≥ 1 mm) counts also require ten samples each. These are descriptive results affected by depth, reporting and site selection. A band is neither a distance estimate nor permission to enter the water.

The local contributor label requires public posts on three distinct UTC dates at the same site. Depth and photo labels describe individual contributions. Optional server-only `KELP_ROLES` maps manually reviewed account IDs to `shop` or `guide`. Leave it unset without documented verification and consent. Never commit identifiers. No role is proof of safety or measurement quality.

The LA/OC size reference uses the [2026 CDFW Southern Region summary](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/Southern) and [2026 ocean rules](https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=239985&inline=). Each original image and license is listed in [PHOTOS.md](public/PHOTOS.md). The table gives total or fork lengths only. Its dates are not clearance for another year.

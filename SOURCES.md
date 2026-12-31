# Data & image credits · 数据与图片来源

## Location and weather

- James’s California Dive Guide V0.2A provided the original index reference for 105 locations. KelpDive has its own interface and trip calculations. See the individual source URLs in [catalog.js](public/catalog.js) and site descriptions in [spotTips.js](public/spotTips.js). Omitted coordinates indicate an unresolved location. An approximate user report is not a navigation waypoint.
- [California Coastal Commission coastal access](https://www.coastal.ca.gov/access/), municipalities, county parks, operators and [State Parks](https://www.parks.ca.gov/) provide entrance, parking and access information. The source URL, scope and verification date for each access record are in [guideData.js](public/guideData.js). [Dive shop sources](docs/shops.md) include addresses and service restrictions.
- [NWS](https://www.weather.gov/documentation/services-web-api), [NOAA NDBC](https://www.ndbc.noaa.gov/), [NOAA CO-OPS](https://tidesandcurrents.noaa.gov/), [Aviation Weather Center](https://aviationweather.gov/), [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api) and its model providers supply observations and forecasts. Credit model providers and follow [Open-Meteo terms](https://open-meteo.com/en/terms) and the [CC BY 4.0 attribution terms](https://creativecommons.org/licenses/by/4.0/) for their data. A surface cell may be many kilometers offshore. The model is not an underwater current meter.
- [CDFW ocean fishing map](https://wildlife.ca.gov/OceanSportfishMap), [Southern California regulations](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/Southern) and [in-season notices](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Inseason). The app displays dated summaries and links. Always check current rules.
- The dive checklist and gas worksheet support discussion with trained buddies. Review [DAN safety resources](https://dan.org/safety-prevention/). No decompression model or individualized clearance is provided.
- Relief based on [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) and their contributing elevation providers. Interactive location tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

## Assets

- [136 location, vessel, type and reference photographs](public/PHOTOS.md) with original source links, individual licenses, authors and transformations. The README preview uses the Shaw’s Cove image by Vanessa Kay, Crystal Cove and Salt Creek images. See their respective entries in the credits for authors, modifications and licenses.
- Fish images and attributions are linked by the field guide under `#fish`, including NOAA and Wikimedia Commons materials. See the `photo` and `credit` entries in [app.js](public/app.js). Source files may be resized. Preserve each source license and attribution.
- [Leaflet](public/assets/leaflet-LICENSE.txt), [Lucide](public/assets/lucide-static-LICENSE.txt), [Manrope](public/assets/manrope-LICENSE.txt).

## Corrections · 纠错

请通过 Issues 提供地点名称、核对时间、公开出处与修改建议。外链内容和第三方数据归各自发布者所有。访客发帖、照片与个人行程未作为开发样例提供。


## Planner and coverage · 行程数据

[Forecast sampling](public/sampling.json) is keyed by guide ID. 16 entries use shore locations and 94 use area references, including 86 boat destinations. Multiple spots share a model cell. Distances refer to sampling points. A [NOAA tide station](https://tidesandcurrents.noaa.gov/) is linked to 108 spots, and 105 spots have a designated [NDBC](https://www.ndbc.noaa.gov/) buoy. The planner suppresses missing, older than two hours or distant wave readings. Sources can be temporarily unavailable. The air, sea and surface flow models come from [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api). Alerts are filtered by effective time, with [NWS](https://www.weather.gov/documentation/services-web-api) regional briefings shown separately. [OC Beachinfo](https://ocbeachinfo.com/) covers rain and water quality.

[图像和入口数据](public/guideData.js)分别标注地点实景、历史资料、岸线和参考登船港。每个出发港可以服务多个目的地，须向船方确认。图集和视频属于各自的发布者。Lazy Days 的 [历史舰照](https://www.navsource.net/archives/10/15/150359.htm) 依据 [Marissa 的船史](https://marissacharters.com/sites/lazy-days) 关联。

The calendar compares the selected arrival hour plus two subsequent hourly samples. The filter flags significant wave height ≥ 1 m, wind ≥ 6 m/s or gusts ≥ 9 m/s, and requests review at modeled surface current ≥ 0.5 kn. These preferences favor calmer forecasts. They do not establish safe diving limits. The comparison button ranks lower forecast wave height and wind at the same arrival time, excluding blocked and incomplete wind, wave, flow or tide windows. Confirm posted closures, local water quality, depth, exits, buddies and actual conditions.

### Opening film · 首页影片

[Virtual dive with sea lions in Channel Islands National Marine Sanctuary](https://sanctuaries.noaa.gov/vr/channel-islands/sea-lion-encouter/) · Robert Schwemmer / NOAA, cinematography. Directed, stitched and edited by Nick Zachar / NOAA. Produced by Kate Thompson / NOAA. [NOAA media guidance](https://sanctuaries.noaa.gov/news/media/). The Channel Islands sea lion, kelp, reef fish and scuba sequences use the video track only. Excerpts were reframed from 360° for mobile and desktop, retimed, color graded, crossfaded and compressed. Posters are frames of this edit. No endorsement is implied. Credit the original creators and check the original terms before reuse.

[NOAA Ocean Service](https://oceanservice.noaa.gov/facts/oceanwater.html) documents ocean coverage of Earth's surface.

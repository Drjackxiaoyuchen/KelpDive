# KelpDive · 南加潜水与海岸指南

[Open KelpDive · 打开网站](https://kelpdive-socal.jackchen38652.chatgpt.site/)  ·  [Explore spots · 潜点](https://kelpdive-socal.jackchen38652.chatgpt.site/#map)  ·  [Community · 实报](https://kelpdive-socal.jackchen38652.chatgpt.site/#community)  ·  [Contribute · 参与](CONTRIBUTING.md)

KelpDive helps divers, surfers and anglers around Southern California compare coastal forecasts, plan access and share observations. Switch between English and 中文, or between metric and US units, in the header.

以南加州海岸为中心的双语工具，可查风浪、潮汐、表层洋流、出入口、停车、潜店和采捕限制。目录也收录部分加州中部与墨西哥水域。欢迎一起补充实地资料与程序。

## V22 · [Laguna Beach & Orange County / 拉古纳海滩与橙县](https://kelpdive-socal.jackchen38652.chatgpt.site/#home)

- **Surface currents / 表层洋流** — Today and [Surf](https://kelpdive-socal.jackchen38652.chatgpt.site/#surf) can start drawing before the terrain finishes loading. A failed relief download retries up to twice. A transient feed error gets one retry. The water overlay no longer resets the animation. Both views prefer the newest frame within four hours containing a sample within 18 km of the site, then look within 40 km. These distances are display criteria. Check the source, time and grid distance. Blank areas have no mapped reading. Surface vectors cannot resolve surf-zone rips.
- 首页与冲浪页使用独立的海陆边界。洋流可在地形图加载前显示，水质开关不会重置动画。优先显示近四小时内距所选地点 18 公里以内有数据的最近一帧，其次查找 40 公里内的区域数据。距离是显示筛选条件。请查看来源、时刻与网格距离。空白区域不能当作静水，表层洋流不能用来判断近岸离岸流。
- **[Compare / 岸潜点对比](https://kelpdive-socal.jackchen38652.chatgpt.site/#compare)** — Wind speed and wave height show changes since the previous distinct download on this browser. Both downloads must match the same site, grid and target hour. Up to 96 comparisons are kept locally, with a 48-hour lookback. The first download establishes the baseline. A change does not measure forecast accuracy.
- 风速和浪高与本浏览器 48 小时内上一次获取的同地点、同网格、同一到达时刻的预报对比。首次获取只记基准。同一份缓存不会当成新预报。变化值不代表预报误差。
- **[Appearance / 外观](https://kelpdive-socal.jackchen38652.chatgpt.site/#me)** — Choose Light, Dark or System. Outdoor mode temporarily takes priority. 支持浅色、深色和跟随系统，开启户外模式时以户外模式为准。
- Run `npm test` and use Chrome with Playwright to run `node tests/check-flow22.cjs <site-url>` and `node tests/check-theme22.cjs <site-url>`. The fault checks inject synthetic responses in isolated browsers. Also run `check-21.cjs`, `check-coast.cjs` and `check-live.cjs` with unmodified network responses.

## V21 · [OC water notices / 橙县水质公告](https://kelpdive-socal.jackchen38652.chatgpt.site/#home)

- **Today → Water** overlays [OC Beachinfo](https://ocbeachinfo.com/) notices at 13 Orange County locations. Tap a cluster or the legend for the source, station and Pacific check time. Nearby stations are labeled. Notices are independent of the flow timeline. After 10 minutes without a fresh check, the map shows unknown. A missing notice does not establish safe conditions.
- **今日 → 水质** 覆盖橙县 13 个地点。点标记或图例可看公告来源、站点与核对时间。邻站单独标明，洋流时间轴不会改变公告。超过 10 分钟未成功核对时显示未知。没有匹配公告也不能据此判断安全。
- **Mobile site details / 手机潜点详情** — Tap the selected marker to expand details and jump to conditions, parking or trip planning. 点选中潜点的图钉，可展开详情、查看海况和停车信息，或加入行程。
- **[Me / 我的](https://kelpdive-socal.jackchen38652.chatgpt.site/#me)** — Reorder four Today panels in this browser or find home-screen setup instructions. The map and alerts stay above the movable panels. The web app opens Today and still needs a connection for live data. 可在当前浏览器调整四个板块顺序，地图与提醒固定在前。主屏幕入口直达「今日」，实时数据仍需联网。
- With Playwright and Chrome, run `node tests/check-21.cjs <site-url>` and `node tests/check-sheet21.cjs <site-url>` for the new flows. Continue to run `check-coast.cjs` and `check-live.cjs` for both flow maps and six camera feeds.

## V20 · [Compare shore sites / 岸潜点对比](https://kelpdive-socal.jackchen38652.chatgpt.site/#compare)

- **Compare two or three shore sites** at one Pacific hour over the next seven calendar days. Saved sites appear first. Compare wind, wave height, surface currents, experimental visibility, recent reports, access and parking, then carry the selected site and time into Planner. 对比同一时刻的风浪、表层流速与能见度预期。当前通告和近 24 小时实报另列。仅有区域预报的地点会单独标注，缺测不等于海况良好。
- **[Outdoor mode / 户外模式](https://kelpdive-socal.jackchen38652.chatgpt.site/#me)** increases contrast for text and controls. The setting stays in this browser. 在「我的」中开启，直播画面与洋流地图保留原色。
- **[Laguna Beach live / 拉古纳直播](https://kelpdive-socal.jackchen38652.chatgpt.site/#live)** reconnects after a network outage and retries slow player page loads twice at 15-second intervals. The publisher does not report video progress to the page. If the player loads but the picture freezes, choose **Stuck? Auto-retry**, then stop once it plays. 断网恢复后自动重连。只有画面卡住时，点「卡住了？自动重试」立即重连，之后每隔 15 秒最多再试两次。画面恢复后点「停止重试」。[备用视角](https://www.skylinewebcams.com/en/webcam/united-states/california/laguna-beach/laguna-beach.html)拍摄位置不同。
- Run `node tests/check-20.cjs <site-url>` with Playwright and Chrome. The recovery checks use a controlled test frame. `node tests/check-live.cjs <site-url>` checks actual publisher video playback separately.

## V19 · [My coast / 我的海岸](https://kelpdive-socal.jackchen38652.chatgpt.site/#me)

- **[Marine life calendar / 生物日历](https://kelpdive-socal.jackchen38652.chatgpt.site/#calendar/shaws)** — Compare monthly counts for 10 species near Shaw’s Cove, Diver’s Cove, Crescent Bay, Woods Cove, Crystal Cove and Salt Creek. The six-year [iNaturalist](https://www.inaturalist.org/) snapshot covers 2021–2026 research-grade observations with open locations within 200 m of each pin. Nearby circles may overlap. Observer effort varies. Counts cannot predict the chance of an encounter. Run `node scripts/calendar19.mjs` to reproduce the query. 可切换六个地点和月份，另列同点最近 100 条社区实报中的同月鱼讯。历史记录、季节介绍和实报请分开看，采捕限制仍需另查。
- **[Buddy trips / 潜伴同行](https://kelpdive-socal.jackchen38652.chatgpt.site/#buddy)** — Open a shared trip for access notes, parking and hourly model data for the meetup. Check the retrieval time and grid offset. 缺失、过期和已过集合时间的预报不会作为当前海况显示。链接持有人均可查看，请只填写公共集合点。
- **[Gear locker / 装备库](https://kelpdive-socal.jackchen38652.chatgpt.site/#locker)** — Track maintenance history and set your own due dates. Me and Planner show due and upcoming items within 30 days, Pacific time. 装备数据仅留在当前浏览器，清除站点数据会丢失。站内提醒以自填日期为准，不发送推送，也不判断装备是否适用。
- **Mobile / 手机导航** — Today includes currents, surf and live cameras. Explore includes the site guide, species and dive shops. 在「我的」可管理收藏、偏好、日志、订阅和装备。用 `node tests/check-19.cjs` 可在已启动的本地服务器上复测中英文与四种屏宽，需 Playwright 和 Chrome。

## V18 · [Field tools / 行前工具](https://kelpdive-socal.jackchen38652.chatgpt.site/#plan)

- **Offline / 离线行程** — Open the planner, choose a site and time, then download a standalone HTML file or print to PDF. The snapshot includes available access aerials, parking and emergency information. Check the briefing timestamp, reopen the file before departure and verify conditions online. 在行程页先选潜点和时间，等简报加载后下载。可离线查看入口航拍、停车和紧急资料。文件不自动刷新，不含实时地图、直播或私人联系人。
- **Emergency / 紧急信息** — Coordinates are requested only on tap, with time and accuracy. Contacts stay in this browser. A planned landmark is not a verified rescue entrance. 在美国遇险先拨 911，再联系 [DAN](https://dan.org/alert-diver/article/dan-emergency-hotline/)。[Laguna Beach Marine Safety](https://www.lagunabeachcity.net/government/departments/marine-safety/marine-safety-staff-directory)、[Crystal Cove](https://www.parks.ca.gov/?page_id=644) 和 [Salt Creek](https://www.ocparks.com/beaches/salt-creek-beach) 的咨询电话仅供非紧急用途。
- **Buddy trip / 潜伴同行** — Signed-in owners create or revise a same-day outing. Anyone with the link can read it for seven days. The open page polls every minute. Cancellation clears meeting details. Expired records are purged on subsequent creation. 集合地点只填公共地标。收到链接的人可查看行程，取消后仅保留状态。变更请直接通知潜伴，无自动报警或推送。
- **Boat trips / 船潜计划** — Compare near-port forecasts at departure and return for Dana Point and Newport. Check linked schedules and [NWS PZZ655](https://marine.weather.gov/MapClick.php?zoneid=PZZ655) directly. 船期与余位向船方核实。近岸模型不代表航道、离岛或潜点实况。
- **Import / 电脑表导入** — Preview uncompressed Subsurface XML or KelpDive CSV in the journal, up to 250 dives or 3 MB per file. Review time zone, duplicates and site before saving locally. 只导入摘要，原始曲线请保留在原软件里。橙县六个试点可另行手动对照历史预报。

[Fish ID / 识鱼与尺寸速查](https://kelpdive-socal.jackchen38652.chatgpt.site/#fish) uses the [Jan 1, 2027 amendments](https://fgc.ca.gov/Regulations/2026-New-and-Proposed) for [three bass species](https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=247915&inline=#page=81) and [white seabass](https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=247915&inline=#page=83). 三种鲈鱼和白海鲈的整鱼量法已更新。南区摘要仍含 2026 年资料，出发前复核 [CDFW 南区通告](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/Southern) 和 [保护区边界](https://wildlife.ca.gov/OceanSportfishMap)。

For local QA, run `node tests/check-buddy.cjs` after database migration and dev startup. This creates and cancels one loopback-only trip. With Chrome and Playwright installed, `node tests/check-field.cjs` exercises the mobile and desktop flows. Passing a hosted URL only tests guest reads and browser-local actions.


## V17 · [Visibility history / 预报复盘](https://kelpdive-socal.jackchen38652.chatgpt.site/#community)

Choose **Vis history** in Community. Six OC sites compare archived KelpDive outlooks with public diver observations over 90 days. Coverage starts with V17. Scheduled updates run every six hours alongside on-demand plans. A blank archive means no qualifying outlook was saved. Agreement appears after 10 matched site-hours and measures bands, not accuracy in meters. See [the matching method](SOURCES.md#forecast-history).

在社区选择「预报复盘」。首批覆盖 Shaw’s Cove、Diver’s Cove、Crescent Bay、Woods Cove、Salt Creek 和 Crystal Cove。每 6 小时定时采集，查询行程也会触发。只用观察前已存档的预报，满 10 个匹配时段才显示同档率。深度、涌动、入水状况、生境和水色可选填。选择仅公开县名可隐藏潜点，照片和文字仍可能暴露位置。

The journal summarizes each Pacific calendar year locally. Including saved account reports and comparing an individual record with a forecast are separate opt-in actions. A comparison sends only the public site ID and observation time as query parameters. Private logs never count in community statistics.

个人年报默认只读本机日志。可以单独加入账号中保存的实报，或按条对照当时预报。对照请求的参数只含潜点及时间。私人日志不计入公开统计。

[Fish ID / 识鱼与尺寸速查](https://kelpdive-socal.jackchen38652.chatgpt.site/#fish) includes nine credited, zoomable photos, two no-take examples and the LA/OC season and limit reference. Check the applicable year, local boundaries and current CDFW notices before any take.

![KelpDive field guide preview · 页面示例](docs/preview.jpg)

Preview photos · Cropped for display · [Shaw’s Cove](public/PHOTOS.md) by Vanessa Kay (CC BY 3.0), Crystal Cove by Norbert Nagel (CC BY-SA 4.0), Salt Creek by Don Graham (CC BY-SA 2.0), via Wikimedia Commons. [Original titles, licenses and film credits · 影像来源与许可](public/PHOTOS.md).

## [Weekend radar · 周末雷达](https://kelpdive-socal.jackchen38652.chatgpt.site/#home)

Compare seven Pacific dates at 07:00, 09:00, 11:00 or 14:00. The home screen checks up to four nearby sites plus two followed sites within 50 km of your location or the selected coast point. It starts with the weekend. The selected dive window adds the experimental visibility outlook. Plan B checks up to six sites and screens surfing independently. A review or hold is not a recommendation.

Follow up to 12 sites on this device. Opening Alerts checks notices and recent reports. Radar and ranking refresh forecast alerts for the sites, sports and times they actually compare. Parking directions distinguish driving from walking. Leave the site open for parking reminders and set a separate phone alarm. The site cannot pay a meter, send background notifications or confirm occupancy.

按太平洋时间比较七天内的四个出发时段。首页优先筛选周末，默认以所选海岸点为中心，定位后从当前位置计算。选中潜水时段后再核对能见度。Plan B 可换停车区域、改时间或单独筛选冲浪。分享链接只带公开地点、活动和时间，打开时会重新比较。

本机可订阅 12 个地点。打开订阅中心会查公告和近期实报。只有雷达或排名实际比较到的活动、地点和时段才会更新预报提醒。停车提醒仅在页面打开时生效，不会自动续费，余位需现场核实。

## [Nearby picks · 按时间找点](https://kelpdive-socal.jackchen38652.chatgpt.site/#rank)

Choose a Pacific date and arrival time, then compare shore dives, freedives, spearfishing and surf breaks separately. The week strip shows the candidate count for that time each day. Search uses optional browser location or a selected city, starting with Laguna Hills. Forecast requests use public spot IDs. The map uses OpenStreetMap tiles.

最多核对半径内最近的 10 个适用地点，列表和地图展示前 5 个。数字为候选，字母只供比较。只纳入有明确鱼叉例外的渔猎岸点。实际捕捞前仍须核对保护区边界、鱼种、许可和当地规定。范围不包括船潜。

The model compares three hourly samples beginning with the arrival hour. Overlapping warnings and known closures take precedence. Dive visibility observations must match the site and be no older than 24 hours at arrival to affect order. Buoy reports within two hours of now affect trips starting within three hours. Without reports, verify locally. See public/rank.js for preference weights, public/brief.js for shared planning checks and tests/rank.test.mjs for controlled cases. No score certifies safety.

## Orange County shore guide · 橙县岸潜与冲浪

Expand a summary on the home, surf, picks or planning screen for local terrain and access notes. The 13 OC profiles include five sites with direct [OC Beachinfo](https://ocbeachinfo.com/) station mappings. An exact match requires both code and name. Neighbor notices call for a boundary check. A missing notice cannot confirm safe water. Current notices do not forecast future water quality.

The comparison pairs hourly significant wave heights from ECMWF WAM and NOAA GFS Wave via [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api). A difference of at least 0.5 m or either forecast reaching the activity filter prompts review. These are screening rules, not safety thresholds or breaking wave heights.

橙县 13 处地点可展开查看地形、入口与当地风险。5 处可按站号和站名直接匹配县公告，其余仅参考邻站。公告仅反映当前状态，缺测或没有公告均不能证明水质安全。逐时浪高差用于提示复核，无法预测岸边碎浪。岸潜难度与楼梯偏好只保存在当前设备，不匹配的地点仍可查看。

## [Visibility · 水下能见度](https://kelpdive-socal.jackchen38652.chatgpt.site/#home)

Compare the experimental clarity outlook with the latest site report. Only the selected day includes optical forecasts in the ranking. Check the [inputs and limitations](SOURCES.md) before use. See [Surf guide](https://kelpdive-socal.jackchen38652.chatgpt.site/#surf) for the animated surface flow and hourly model.

地图、推荐和行前简报分开显示水体清晰度预期与潜友实报。KelpDive 的实验性分档无法换算成水下水平视距，冲浪地图的表层流不能用于判断离岸流。

## Explore · 功能

- **Ocean / 海况** — Animated HF radar surface currents with a labeled model fallback. Buoys, wind, waves, tides, surf forecasts and regional notices carry separate times and units.
- **[Live / 直播](https://kelpdive-socal.jackchen38652.chatgpt.site/#live)** — Six publisher players plus five external cameras. Select play for the two Newport Beach views.
- **[Field guide / 图鉴](https://kelpdive-socal.jackchen38652.chatgpt.site/#species)** — 149 illustrated entries with photo credits. Multi-species groups show a representative example.
- **Spots / 地点** — 110 guide entries, including offshore wrecks and historical search areas. Photographs are marked as site, reference or archival images. A map without a pin shows an area only.
- **Community / 社区** — Guests can submit visibility and surf without signing in. Signed-in members can review guest entries, add up to three photos to their own reports and manage their posts. Approved guest observations appear on the map but do not affect rankings. Save a private text snapshot of your own report under My reports. Your separate device logbook and plans stay local.

游客可免登录提交能见度和浪况。登录用户可审核游客实报、上传照片、管理自己的帖子，并从「我的实报」单独保存私人记录。游客实报通过审核后才上图，不计入排名。私人记录不复制照片，删除原帖后仍可在账号内查看或单独删除。原有本机日志不会自动上传。
- **Planner / 行程** — Select a date and time to compare seven days of hourly wind, waves, currents, tides and alerts. 选择日期与时段，自动更新简报和装备清单。 Check the date and area of each notice. 气量试算只供受训者复核输入。请勿用它决定实际折返、减压、紧急供气或是否入水。
- **Local services / 周边服务** — 13 shops with service details and direct links. Hours are scheduled hours. Parking notes and historical demand are separate from live availability.

## Run locally · 本地开发

Use Node.js 22.13+ and npm. No cloud account is needed for the local preview. Run these from the project directory.

```sh
npm ci
npm run db:init
npm test
npm run dev
```

Open [the local guide](http://127.0.0.1:8796/#map). Weather, map tiles, external services and cameras require network access. If you are offline, you can still inspect the catalog and edit the guide.

本仓库使用本地 Worker、SQLite 和对象存储模拟环境。本地开发默认使用模拟发布者，测试照片和帖子只会写进本机的 `.wrangler/`。**不要对外暴露本地服务。** 线上版使用单独的身份验证与托管绑定，仓库不含生产密钥、账号数据、社区帖子或照片。修改本地文件或提交 PR 不会更新线上网站。

The public development adapter in `local.ts` is loopback-only and uses a simulated author by default. For local testing only, the kdLocal cookie selects guest or buddy. It is unsuitable for deployment. Before hosting an independent instance, implement trusted authentication, access controls and storage bindings. The hosted edition uses a separate sign-in adapter. Never copy real community data into a fixture.

## Contribute · 贡献

Good first contributions include a licensed photo for a site using a reference image, an official parking fee update, a better bilingual name, or a test for stale marine data. [Report a correction](https://github.com/Drjackxiaoyuchen/KelpDive/issues/new/choose) or submit a pull request. See [the guide](CONTRIBUTING.md) and [data credits](SOURCES.md).

**Safety / 安全** · Observations can be stale and forecasts can miss local conditions. The guide cannot clear a dive, certify an entry, provide navigation or authorize fishing. Check [local weather alerts](https://www.weather.gov/), posted closures, lifeguards, qualified operators and [CDFW](https://wildlife.ca.gov/OceanSportfishMap). 预警缺失不表示安全。出行前核对水质、关闭范围、潜伴、训练和应急安排。

## Permissions · 使用范围

Each third-party asset keeps its own terms. See [photo credits](public/PHOTOS.md) and [sources](SOURCES.md). This repository does not grant a blanket license over the contents. Please contact the maintainer before redistribution or use beyond existing permissions.


## Playback checks · 直播回归检查

`npm test` checks the six official embed URLs, the five publisher-only links, default selection, photo ledger and marine-data behavior on push and pull request. To verify actual playback before and after a release, use Chrome and an optional local Playwright installation (`npm install --no-save --package-lock=false playwright`). Run `node tests/check-live.cjs` on the local server or pass the deployed site URL as an argument. The browser checks that video time advances. A failed check can also indicate an unavailable publisher or a network issue. Check the publisher link before changing a feed.

发布前后分别运行浏览器测试，确认六个站内镜头实际播放。若上游停播或网络异常，先核对原站，保留其他可用的播放器和全部原站入口。


Run `node tests/check-coast.cjs <site-url>` with the same browser setup to verify the home and surf current animations, bilingual shore details, saved preferences, map markers and planning handoff.

同样可用 `node tests/check-coast.cjs <网站地址>` 检查首页和冲浪页洋流动画、双语详情、偏好保存、地图标记及行程跳转。

Use `node tests/check-weekend.cjs <site-url>` to check the bilingual dashboard, alerts, parking timer, Plan B and map handoff in a temporary browser profile. Run suites sequentially on production to limit third-party traffic.

可用 `node tests/check-weekend.cjs <网站地址>` 在独立浏览器环境测试周末雷达、订阅、停车计时、备选方案和地图跳转。线上各套测试宜依次运行。

Run `node tests/check-history.cjs <site-url>` with Playwright and Chrome for read-only bilingual checks of the six-site archive, composer, images and credits. Use the loopback adapter only for write tests.

## Community review · 社区审核

Guest reports accept only a nickname, catalog site (coarse pin where needed), observation time, horizontal visibility, surf category and optional structured observations. A rotating network identifier limits submissions to one per minute and five per hour, with duplicate nickname/site and queue checks. Networks may share a limit. The application does not store raw IP addresses in the reports database.

All signed-in members can screen submissions for abuse. One approval publishes a report. Review does not validate conditions or verify a guest’s identity. Pending submissions expire after 24 hours. Rejected and expired guest submissions are cleaned up on subsequent guest writes. Third-party login options remain future work pending platform support.

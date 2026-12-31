# Contributing · 如何参与

1. Search existing issues. For a location change, give its name, ID, observation date and a public source. 请注明地点、原始链接、核对日期和适用范围。
2. Fork the repository and work on a small branch. Follow [the local setup](README.md). Keep generated state and secrets out of Git.
3. Run `npm test` and exercise your change in English and Chinese at mobile and desktop widths. For UI changes attach a screenshot with fictional data. 请同时测试手机、桌面和中英界面。
4. Open a pull request with a short description, tests, limitations and source links. Do not add a blanket license or relicense images.

| Area / 模块 | Start here / 入口 |
| --- | --- |
| Dive sites, conservation & tips | `public/catalog.js`, `public/spotTips.js`, `public/captain.js` |
| Access, photos, maps | `public/guideData.js`, `public/guide.js`, `public/guide.css`, `public/media/` |
| Shops & gear | `public/shops.js`, `public/gear.js`, [verification notes](docs/shops.md) |
| Planner | `public/tools.js`, `public/brief.js`, `public/gas.js` |
| Weather | `marine/`, `public/weather4.mjs` |
| Reports | `public/reports.js`, `api/`, `migrations/`, `marine/places.json` and `marine/extra.json` |
| Language | `public/en-*.js`, `public/language.js` and `bi(Chinese, English)` |

## Location & safety checklist · 内容检查

- Keep IDs stable. Arrays of site tips correspond to catalog order. Place a new ID in either the verified location list or the approximate list. A harbor is never a wreck coordinate. 不能将停车场、码头或观景台当作下水点。
- Record rates, hours, capacity and demand separately. Add a dated public source for each claim. Use null for unknowns. 没有余位接口时不要标成实时空位。
- Confirm closure notices with managing agencies. Species sightings never imply permission to take. Preserve missing data states, units and Pacific time.
- Only contribute your own or appropriately licensed photographs. Strip metadata, remove visible personal details, and include a credit, license, original link and modifications in `public/PHOTOS.md` and the photo record. Reserve `ids` for directly associated material. Use `referenceIds` for nearby or comparable scenes, and mark archival material.
- Do not include precise sensitive wildlife coordinates, private homes, personal contacts, login details, or real reports in issues or commits. 请勿上传私人住址、敏感生态坐标、账号凭证或他人照片。

## Reporting issues

Use a public issue for reproducible, non-sensitive defects. Never publish credentials or private user information. The running website and GitHub project are separate. Maintainers review changes before publishing.


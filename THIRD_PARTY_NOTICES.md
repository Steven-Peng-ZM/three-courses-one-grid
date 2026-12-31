# 第三方素材与版权说明（Third-Party Notices）

本仓库原创代码与脚本以根目录 `LICENSE`（MIT-NC / LicenseRef-MIT-NC，基于 MIT 附加非商业限制）授权；以下第三方素材遵循各自许可与规定：

## 1. 配乐《We Never》（未随仓库分发音频文件）
- 原曲：**Hi Noise**（2020 年发行；词曲 Rafael Díaz Duarte）；成片使用网络 Remix / Vibe知识大赏 版本，实测 BPM 112.91，全长 159.895 s。
- 本仓库**不包含**该歌曲的 MP3、解码 WAV 或混入歌曲的成品音轨，仅包含逐拍时间数据 `refs/we-never-beats.csv` 与 `refs/we-never-segments.json`。
- 音频素材与节拍分段最初参考开源仓库 [`JularDepick/Agent-Video-Driver.SKILL`](https://github.com/JularDepick/Agent-Video-Driver.SKILL) 的内置模板说明。原曲音乐版权归原曲作者及唱片公司所有。
- 如需复现带配乐混音，请自行通过合法渠道取得音频并放置为 `assets/bgm/we-never.mp3`（该路径已被 `.gitignore` 忽略，请勿提交到 GitHub）。本仓库公开 Release 分发的即为纯音效版成片；如需带配乐版本，请自行在本地对齐重拍锚点（16.8873 s / 93.4100 s）。

## 2. 地图与标准地图合规
- **中国地图**：底图来源于**自然资源部标准地图服务系统**（https://bzdt.ch.mnr.gov.cn/ ）1∶740 万界线版标准地图，审图号 **GS(2023)2767号**。预生成场景数据 `engine/data/j25_standard_map.js` 已内置于仓库；使用过程中**未修改国界线与南海诸岛附图边界**，正片及衍生使用请持续标注审图号并遵守《地图管理条例》及标准地图使用规范。如需源 SVG 重新制图，请从上述官方站点自行下载标准地图（审图号须保留）。
- **海外轮廓与邻区水系**：Natural Earth（公有领域，https://www.naturalearthdata.com/ ）。`engine/data/japan_raw.geojson` 与预生成的 `mapdata.js` 已包含在仓库中；如需重新运行 `engine/prep_maps.py` 生成 `mapdata.js`，可运行 `python tools/fetch_large_assets.py --with-ne` 拉取 `ne_10m.geojson`（Natural Earth 10m admin-0 国家数据）与 `ne_10m_lakes.geojson`。
- 片中输电走廊走向为教学示意，不代表精确工程地理坐标。

## 3. 字体（SIL Open Font License 1.1）
- Noto Serif SC / Noto Sans SC（思源宋体、思源黑体，Google / Adobe）
- Noto Sans JP（本仓库含基于其构建的子集字体 `NotoSansJP-Local-*.ttf`）
- EB Garamond（Octavio Pardo / Georg Duffner）
- JetBrains Mono（JetBrains）
- 字体许可文本见 `LICENSES/OFL-1.1.txt`，字体原始项目页：https://github.com/google/fonts 与 https://github.com/JetBrains/JetBrainsMono 。

## 4. 文献与课程信息
- 片中涉及的国标、IEEE/CIGRE 稳定分类、特高压工程数据、国家级一流本科课程名单均来自公开文献与官方公开网页，出处整理见 `REFERENCES.md` 与 `references/reference_links_full.json`。公开课程与高校负责人信息属于公开教学成果公示信息。

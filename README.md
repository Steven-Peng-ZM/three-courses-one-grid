# 三门课，一张网（Three Courses, One Grid）

> 电力系统分析 × 电力电子技术 × 特高压技术 —— 一部 **2 分 40 秒、4,797 帧全部由代码逐帧绘制**（非文生视频像素）的知识科普短片工程。

本仓库包含该片的 **SVG 场景引擎、40 镜头分镜脚本与 JSON、渲染与编码脚本、音效合成代码、地图数据与标准地图源文件、完整三语参考来源库**。成片规格：`1920×1080 / 30 fps / H.264 High (CRF 15, BT.709) / AAC 48 kHz`，时长 `159.895 s`。

## 成片下载与完整离线包（GitHub Releases）

**[→ 前往 Release v7.0 下载页面](https://github.com/Steven-Peng-ZM/three-courses-one-grid/releases/tag/v7.0)**

| 附件 | 说明 |
|---|---|
| `final_sfx_only_v7.mp4` | **V7 成片（纯音效版）**：完整 2 分 40 秒原片画面 + 本工程代码合成的音效轨（不含第三方配乐） |
| `runtime-assets.zip` | **完整离线运行资源包**（两款大体积中文字体 + 原始地图 GeoJSON + 标准地图源 SVG，解压到仓库根目录即可离线渲染） |
| `SHA256SUMS.txt` | 上述文件的 SHA-256 完整性校验值 |

> 为什么公开版提供纯音效成片：原片使用的《We Never》（Remix 版）属于第三方版权音乐，为尊重原曲作者及唱片公司版权，公开下载渠道仅分发纯音效版。如果你想自己配上正版音乐：用任意支持双音轨的播放器或剪辑软件叠入你合法持有的音频即可，原片两个重拍锚点为 **片名冲击 16.8873 s**、**中国地图点亮 93.4100 s**（音乐实测 BPM 112.91）。
> 仓库本体保持轻量（约 7.6 MB），视频与资源包放在 Release 附件里。也可以直接运行 `python tools/fetch_large_assets.py` 拉取大字体而不解压 zip。

## 画面预览（直接抽自最终 V7 母版帧）

| | |
|---|---|
| ![J06 片名卡](docs/preview/01_title_j06.jpg) | ![J10 晶闸管](docs/preview/02_thyristor_j10.jpg) |
| ![J23 日本特高压](docs/preview/03_japan_uhv_j23.jpg) | ![J25 中国特高压](docs/preview/04_china_uhv_j25.jpg) |
| ![J27 昌吉—古泉](docs/preview/05_changji_guquan_j27.jpg) | ![J29 锦苏闭锁](docs/preview/06_jinsu_trip_j29.jpg) |

## 叙事主线

从 1893 年斯坦梅茨复数相量、1918 年 Fortescue 对称分量出发，经晶闸管、PWM、换流阀厅、功角极限与 1954 年哥特兰 HVDC，走到北美 735/765 kV、苏联 1150 kV、日本 1000 kV（设计 1000 kV、运行 500 kV）的线路对比；随后回答「为什么只有中国把特高压建成了骨干大网」，落到昌吉—古泉 ±1100 kV、锦苏直流双极闭锁（49.97 → 49.56 Hz）、GB 38755—2019 替代 DL 755—2001、MMC 柔直与「双高」电网稳定分类。

完整 40 个镜头（J01–J40，每镜 8 拍 / 4.2515 s）的时间点、字幕、动作与事实口径见 [`storyboard/分镜脚本_三门课一张网.md`](storyboard/分镜脚本_三门课一张网.md) 与 [`storyboard/storyboard.json`](storyboard/storyboard.json)。

## 架构原理

- **确定性纯函数 `render(t)`**：`engine/index.html` 加载 `scenes.js`、`shots_a.js`、`shots_b.js`，所有图形都是 SVG DOM，任意时刻 `t` 的画面不依赖上一帧状态（支持乱序并行渲染、任意时刻抽帧、两次渲染逐字节一致）。
- **逐帧无头浏览器渲染**：`engine/render.py` 用 Playwright 驱动本机 Chrome，多进程并行把 `t = frame_index / 30` 渲染成 PNG 序列。
- **编码封装**：`tools/encode_video.py` 用 FFmpeg `libx264 -preset slow -crf 15 -profile:v high` 编码并强制 BT.709 色彩矩阵与标签，`+faststart` 便于网页播放。
- **程序化音效**：`tools/build_audio.py` / `build_audio_v2.py` / `build_audio_v5.py` 用 NumPy/SciPy 合成低频冲击、机械咔哒、电流嗡鸣、滚奏与频率表音效，并用 FFmpeg `alimiter` / `ebur128` 做响度标准化。

## 目录结构

```text
engine/                 核心渲染引擎（scenes.js / shots_a.js / shots_b.js / index.html）
  data/                 预生成 mapdata.js、j25_standard_map.js 及源 GeoJSON（开箱可用）
  fonts/                开源字体文件（SIL OFL 1.1；两款大体积中文字体由脚本一键拉取）
  render.py             Playwright 多进程逐帧渲染与版面安全区审计
  prep_maps.py          由原始 GeoJSON 重新生成 mapdata.js 的脚本
storyboard/             40 镜头分镜脚本（Markdown + JSON）
assets/maps/            中国标准地图底图说明（审图号 GS(2023)2767号，预生成 JS 已内置）
refs/                   BGM 逐拍时间数据（不含音频文件）
tools/                  音效合成、字体子集化、通用编码封装脚本
docs/preview/           README 预览图（取自 V7 母版帧）
references/             109 条去重参考 URL 结构化数据
```

## 快速开始

环境：Python 3.10+、本机 Chrome、FFmpeg（加入 `PATH`）。

```bash
pip install -r requirements.txt
playwright install chromium   # 可选；默认直接调用本机 Chrome，可用 CHROME_PATH 指定路径

# 1) 拉取两款大体积开源中文字体（思源宋体/思源黑体，已含在 .gitignore 之外的必要运行字体）
python tools/fetch_large_assets.py

# 2) 渲染代表性静帧与联系表（推荐先跑这条验证字体与浏览器）
python engine/render.py --sheet

# 3) 渲染任意时间点静帧（单位：秒）
python engine/render.py --stills 18.8,37.3,96.5 --stills-out build/my_stills

# 4) 渲染全部 4,797 帧（耗时取决于 CPU 核数与 --jobs；--clip 10 20 可只渲染 10~20 秒片段）
python engine/render.py --video --jobs 8 --frames build/frames

# 5) 编码为 MP4（纯音效轨需先用 tools/build_audio_v5.py 生成；不带 --audio 则输出无声视频）
python tools/encode_video.py --frames build/frames --num-frames 4797 --out build/master.mp4
```

Windows 下若 Chrome 不在默认安装路径，设置环境变量 `CHROME_PATH` 指向 `chrome.exe`。首次渲染若提示找不到本地第三方包目录 `tools/pylibs`，不影响运行——脚本会回退到系统 Python 环境里的 `playwright`。

## 关于配乐与版权边界

- 成片配乐《We Never》（原曲 Hi Noise）涉及第三方音乐版权，**本仓库不分发音频文件**。复现时可通过合法渠道自行准备音频放到 `assets/bgm/we-never.mp3` 后运行 `tools/build_audio_v5.py`，或使用纯音效轨。
- 原片保留两处「真空黑场 → 重拍」结构：片名冲击 **16.8873 s**、中国地图点亮 **93.4100 s**，配任何音乐都可以按这两个锚点对齐重拍。
- 中国地图使用规范、字体许可以及 AI 辅助制作说明，详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

## 制作与 AI 辅助说明

本片由人主导选题与史实核查，Kimi Work / Kimi Code / Gemini 辅助完成资料检索（中/日/英三语）、分镜设计、SVG 代码编写与逐帧渲染质检。全部参考链接与开源方法论致谢见 [`REFERENCES.md`](REFERENCES.md)。

## 许可

- **原创代码与脚本：MIT Non-Commercial License（MIT-NC，见 `LICENSE`）**——基于 MIT 文本附加**仅限非商业用途**条款（个人学习、非商业学术研究、课堂教学、非营利科普均可自由使用；商业产品、收费外包、盈利部署或收费课程需事先取得书面授权）。注意：附加非商业限制后属于「源码可见的非商业许可」，不属于 OSI 定义的开源许可，因此 GitHub 页面会自动将许可证显示为 `Other`/`NOASSERTION`，这是正常现象。
- 成片画面（纯音效版）允许在非商业科普与学习交流中转载分享，请保留出处与片名《三门课，一张网》。
- 字体：SIL OFL 1.1；Natural Earth：公有领域；标准地图遵循自然资源部标准地图使用规定；配乐版权归原曲作者及唱片公司所有。

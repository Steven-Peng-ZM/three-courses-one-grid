import json
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(r'C:\Windows\Fonts\NotoSansJP-VF.ttf')
OUT = ROOT / 'engine' / 'fonts' / 'NotoSansJP-Local-v4.ttf'
QC_DIR = ROOT / 'qc_v4'
QC_DIR.mkdir(exist_ok=True)

JP_REQUIRED = [
    '日本 · 東京電力 (TEPCO)｜1,000 kV 設計送電線',
    '設計電圧 1,000 kV（複導体・2回線設計）',
    '運転電圧 500 kV（当初から 500 kV 運転）',
    '新潟県', '群馬県', '福島県', '関東・首都圏',
    '電力需要の伸び鈍化と投資効率',
    '負荷増加推移（模式図）',
    '東京電力エリア',
    '旧通商産業省',
]

EN_REQUIRED = [
    'AC Phasor Method', 'Adams Power Plant · Niagara Falls, NY',
    'Symmetrical Components · AIEE Trans., Vol. 37', 'Positive', 'Negative', 'Zero',
    'Admittance Matrix', 'Sparse Newton-Raphson', 'Fast Decoupled (FDLF)',
    'Silicon Controlled Rectifier (SCR)', 'Firing Angle α',
    'Gate Turn-Off (GTO) · 1962', 'Power MOSFET · 1979', 'IGBT · 1980s',
    'Northeast Blackout (Nov 9, 1965)', 'Ontario / NY / New England', 'Led to NPCC / NERC',
    'Manicouagan–Montréal Corridor', '765 kV AC Backbone', 'Big Eddy Test Site · Oregon',
    'Fragmented Interstate Planning', 'U.S. DOE · Bonneville Power Administration',
    'Universität der Bundeswehr München', 'Lesnicar & Marquardt (IEEE Power Tech 2003)',
    'Rotor Angle Stability', 'Frequency Stability', 'Voltage Stability',
]

MIXED_REQUIRED = [
    '中国电力科学研究院（周孝信院士）', '国家市场监督管理总局 · 国家标准化管理委员会',
    '国家能源局（归口）', '株洲时代电气 · 2008年10月通过样品验收', '来源：湖南省科技厅官网',
    '建设期主管省厅：旧通商産業省（MITI）',
    '四川白鹤滩（LCC 整流）→ 江苏（LCC+MMC 混合级联）', '四端 ±500 kV 柔直环网',
    '原苏联地区 · 俄/哈跨国', 'PLL 被动同步', '跟随外部波动', '逆变侧易发',
    '第1道 · 继电保护切除故障', '第2道 · 安控措施平衡功率', '第3道 · 解列与紧急控制防崩溃',
    '西安交通大学《电力电子技术》', '刘进军 · 首批国家级一流本科课程',
    '北京交通大学《电力系统分析》', '郝亮亮 · 首批国家级一流本科课程',
    '东南大学 · 第二批国家级一流本科课程', '《新能源并网的电力系统调度虚拟仿真实验》',
    '国家能源局 / 中国电机工程学会（CSEE）',
]

# Collect all chars appearing in engine JS/HTML and subs.js so any .jp string on screen is covered by JP font where supported
all_text_chars = set()
for p in list((ROOT / 'engine').glob('*.js')) + [ROOT / 'engine' / 'index.html', ROOT / 'engine' / 'data' / 'subs.js']:
    all_text_chars.update(p.read_text(encoding='utf-8'))

unicodes = {ord(c) for c in all_text_chars if ord(c) >= 32}
for s in JP_REQUIRED + EN_REQUIRED + MIXED_REQUIRED:
    unicodes.update(ord(c) for c in s if ord(c) >= 32)

ranges = [
    (0x0020, 0x007E),
    (0x00A0, 0x00FF),
    (0x0100, 0x017F),
    (0x0370, 0x03FF),
    (0x0400, 0x04FF),
    (0x2000, 0x206F),
    (0x2080, 0x209F),
    (0x2190, 0x21FF),
    (0x2460, 0x24FF),
    (0x3000, 0x303F),
    (0x3040, 0x30FF),
    (0xFF00, 0xFFEF),
]
for a, b in ranges:
    unicodes.update(range(a, b + 1))

font = TTFont(str(SRC))
opts = subset.Options()
opts.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'palt', 'halt', 'vhal']
opts.name_IDs = ['*']
opts.name_languages = ['*']
opts.notdef_outline = True
opts.recalc_bounds = True
sub = subset.Subsetter(options=opts)
sub.populate(unicodes=unicodes)
sub.subset(font)
font.save(str(OUT))

chk = TTFont(str(OUT))
cm = chk.getBestCmap()
sc_cm = TTFont(str(ROOT / 'engine/fonts/NotoSansSC.ttf'), lazy=True).getBestCmap()
mono_cm = TTFont(str(ROOT / 'engine/fonts/JetBrainsMono.ttf'), lazy=True).getBestCmap()

missing_jp_only = {}
for s in JP_REQUIRED:
    miss = [c for c in s if ord(c) not in cm]
    if miss:
        missing_jp_only[s] = miss

local_union = set(cm) | set(sc_cm) | set(mono_cm)
missing_union = {}
for s in JP_REQUIRED + EN_REQUIRED + MIXED_REQUIRED:
    miss = [c for c in s if c != ' ' and ord(c) not in local_union]
    if miss:
        missing_union[s] = [f'{c}(U+{ord(c):04X})' for c in miss]

assert not missing_jp_only, f'JP font subset missing JP chars: {missing_jp_only}'
assert not missing_union, f'Local font stack missing chars: {missing_union}'

# Check specific fullwidth bar & special chars in JP cmap directly
special_check = {ch: (ord(ch) in cm, ord(ch) in sc_cm) for ch in ['｜', 'é', 'ü', '–', '—', 'α', '₁', '₂', '→', '·']}

report = {
    'source_font': str(SRC),
    'output_font': str(OUT),
    'output_bytes': OUT.stat().st_size,
    'jp_required_count': len(JP_REQUIRED),
    'en_required_count': len(EN_REQUIRED),
    'missing_jp_only_in_jp_subset': missing_jp_only,
    'missing_in_local_font_union': missing_union,
    'special_chars_coverage_jp_and_sc': special_check,
    'mono_covers_key_latin_chars': {ch: (ord(ch) in mono_cm) for ch in 'éü–—α→·'},
}
(QC_DIR / 'font_subset_v4_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))

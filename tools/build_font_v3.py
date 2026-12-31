import json
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(r'C:\Windows\Fonts\NotoSansJP-VF.ttf')
OUT = ROOT / 'engine' / 'fonts' / 'NotoSansJP-Local-v3.ttf'

LABEL_STRINGS = [
    # J07
    '1893 · 斯坦梅茨相量', 'C. P. Steinmetz · USA',
    '1895 · 美国 尼亚加拉瀑布水电工程', 'Niagara Falls, USA',
    '1895 · 美国 尼亚加拉瀑布水电工程 / Niagara Falls, USA',
    # J08
    '1918 · 福蒂斯丘对称分量法', '(C. L. Fortescue, USA)', '1918 · 福蒂斯丘对称分量法 (C. L. Fortescue, USA)',
    # J10
    '美国通用电气 · General Electric',
    # J14
    '瑞典 · Sverige', '瑞典大陆', 'Svenska fastlandet', '哥特兰岛', 'Gotland', '波罗的海', 'Östersjön',
    # J19
    '加拿大', 'Canada', '美国', 'United States', '尼亚加拉 · 安大略', 'Niagara, ON',
    # J21
    '魁北克水电', '魁北克水电 · 1965', 'Hydro-Québec (Québec)',
    '美国电力公司', '1969 首投 · 美国电力公司', 'American Electric Power (AEP)',
    'BPA 高压试验', '邦纳维尔电力局', 'Bonneville Power (BPA)',
    # J22
    '苏联 · СССР', '俄罗斯', 'Россия', '哈萨克斯坦', 'Казахстан',
    '库斯塔奈（今科斯塔奈）', 'Костанай', '科克舍套', 'Кокшетау',
    '埃基巴斯图兹', 'Экибастуз', '车里雅宾斯克方向', 'Челябинск',
    # J23
    '日本 · Japan', '東京電力 · TEPCO', '日本列岛全图定位',
    '柏崎刈羽核电站', '柏崎刈羽原子力発電所',
    '南新潟干线', '南新潟幹線', '西群马干线', '西群馬幹線', '东群马干线', '東群馬幹線',
    '南磐城干线', '南いわき幹線', '东京圈', '東京圏',
    # J24
    '日本 · Japan',
    # J33
    '德国 · R. Marquardt · 2003 (Deutschland)', '德国 · 马夸特', '德国 · R. Marquardt · 2003',
    # J38
    '国际联合修订（IEEE / CIGRE）', '马夸特', 'R. Marquardt',
]

unicodes = set()
for s in LABEL_STRINGS:
    for ch in s:
        unicodes.add(ord(ch))

ranges = [
    (0x0020, 0x007E),  # ASCII
    (0x00A0, 0x00FF),  # Latin-1 supplement (é, Ö, ö, ·, ±)
    (0x0100, 0x017F),  # Latin Extended-A
    (0x0370, 0x03FF),  # Greek
    (0x0400, 0x04FF),  # Cyrillic
    (0x2000, 0x206F),  # General punctuation (— – ·)
    (0x2190, 0x21FF),  # Arrows
    (0x3000, 0x303F),  # CJK symbols
    (0x3040, 0x30FF),  # Kana
    (0xFF00, 0xFFEF),  # Half/full width forms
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

# Verify saved font: JP strings 100% inside JP subset; all labels 100% inside union of SC + JP-subset local stack
chk = TTFont(str(OUT))
cm = chk.getBestCmap()
sc_cm = TTFont(str(ROOT / 'engine/fonts/NotoSansSC.ttf'), lazy=True).getBestCmap()
fvar_axes = [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in chk['fvar'].axes] if 'fvar' in chk else None

JP_ONLY = [
    '柏崎刈羽原子力発電所', '南新潟幹線', '西群馬幹線', '東群馬幹線', '南いわき幹線', '東京圏', '東京電力 · TEPCO',
]
missing_jp_only = {}
for s in JP_ONLY:
    miss = [c for c in s if c != ' ' and ord(c) not in cm]
    if miss:
        missing_jp_only[s] = miss
assert not missing_jp_only, f'JP subset missing JP chars: {missing_jp_only}'

missing_label = {}
for s in LABEL_STRINGS:
    miss = [c for c in s if c != ' ' and ord(c) not in cm and ord(c) not in sc_cm]
    if miss:
        missing_label[s] = miss
assert not missing_label, f'Missing codepoints in SC+JP local stack: {missing_label}'

report = {
    'source_font': str(SRC),
    'output_font': str(OUT),
    'output_bytes': OUT.stat().st_size,
    'fvar_axes': fvar_axes,
    'label_strings_count': len(LABEL_STRINGS),
    'missing_jp_only_in_jp_subset': missing_jp_only,
    'missing_codepoints_in_SC_plus_JP_union': missing_label,
}
(ROOT / 'build').mkdir(exist_ok=True)
(ROOT / 'build' / 'font_subset_v3_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))

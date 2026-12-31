/* 三门课，一张网 — SVG Scene Engine (render(t) pure deterministic) */
(function () {
  const C = {
    bg: '#070A14', bg2: '#05070E', grid: '#11182B',
    text: '#ECEAF2', dim: '#9AA4B8',
    ps: '#D9AE62', pe: '#3EC6F3', uhv: '#F26649',
    fault: '#FF3B5C', neutral: '#9AA7BD', fusion: '#FFF6E5'
  };

  const SUBS = [
    { id: 'S04', t0: 16.8873, t1: 21.1385, zh: '这三门课，原本各管各的。', en: 'Three courses that began in separate worlds.' },
    { id: 'S08', t0: 33.8923, t1: 38.1436, zh: '1957年晶闸管诞生：小信号开关大电流。', en: 'The 1957 thyristor: small signals switching huge currents.' },
    { id: 'S19', t0: 84.9075, t1: 89.1587, zh: '日本1000kV铁塔为何只跑500kV？', en: "Why do Japan's 1,000 kV towers run at only 500 kV?" },
    { id: 'S21', t0: 93.4100, t1: 97.6613, zh: '为什么只有中国，把特高压建成了骨干大网？', en: 'Why did only China build UHV into a national backbone?' }
  ];

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = t => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  const easeOut = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };

  function albers(lon, lat) {
    const lon0 = 105, p1 = 25 * Math.PI / 180, p2 = 47 * Math.PI / 180, p = lat * Math.PI / 180;
    const l0 = lon0 * Math.PI / 180, l = lon * Math.PI / 180;
    const n = 0.5 * (Math.sin(p1) + Math.sin(p2));
    const Cc = Math.cos(p1) * Math.cos(p1) + 2 * n * Math.sin(p1);
    const rho = Math.sqrt(Cc - 2 * n * Math.sin(p)) / n;
    const rho0 = Math.sqrt(Cc) / n;
    const theta = n * (l - l0);
    return [rho * Math.sin(theta) * 1000, -(rho0 - rho * Math.cos(theta)) * 1000];
  }

  function jpProj(lon, lat) {
    return [(lon - 136.5) * Math.cos(37 * Math.PI / 180) * 1000, -(lat - 37.2) * 1000];
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function text(x, y, str, opts = {}) {
    const size = opts.size || 28;
    const cls = opts.cls || 'sans';
    const fill = opts.fill || C.text;
    const weight = opts.weight || 700;
    const anchor = opts.anchor || 'middle';
    const ls = opts.ls !== undefined ? opts.ls : 0;
    const style = opts.style || '';
    const op = opts.opacity !== undefined ? ` opacity="${opts.opacity}"` : '';
    const extra = opts.extra || '';
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" class="${cls}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${ls}" style="${style}"${op} ${extra}>${esc(str)}</text>`;
  }

  function defs() {
    return `<defs>
      <radialGradient id="bgRad" cx="50%" cy="42%" r="75%">
        <stop offset="0%" stop-color="#101B30"/>
        <stop offset="55%" stop-color="#091120"/>
        <stop offset="100%" stop-color="#04060C"/>
      </radialGradient>
      <radialGradient id="goldBloom" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#D9AE62" stop-opacity="0.34"/>
        <stop offset="45%" stop-color="#D9AE62" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="#D9AE62" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="cyanBloom" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#3EC6F3" stop-opacity="0.38"/>
        <stop offset="50%" stop-color="#3EC6F3" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="#3EC6F3" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="uhvBloom" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#F26649" stop-opacity="0.32"/>
        <stop offset="55%" stop-color="#F26649" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#F26649" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="whiteCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFF6E5" stop-opacity="0.95"/>
        <stop offset="30%" stop-color="#FFF6E5" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#FFF6E5" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="metalBody" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#232D3E"/>
        <stop offset="18%" stop-color="#56657C"/>
        <stop offset="35%" stop-color="#AEB9C8"/>
        <stop offset="50%" stop-color="#3B4759"/>
        <stop offset="72%" stop-color="#748298"/>
        <stop offset="100%" stop-color="#1B2330"/>
      </linearGradient>
      <linearGradient id="copperTop" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#5A3A24"/>
        <stop offset="25%" stop-color="#D59A63"/>
        <stop offset="45%" stop-color="#F0C48C"/>
        <stop offset="70%" stop-color="#9E673D"/>
        <stop offset="100%" stop-color="#4A2D1B"/>
      </linearGradient>
      <linearGradient id="plaqueMetal" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#172236"/>
        <stop offset="50%" stop-color="#0E1728"/>
        <stop offset="100%" stop-color="#0A111E"/>
      </linearGradient>
      <linearGradient id="goldCard" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#231E17" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#111827" stop-opacity="0.96"/>
      </linearGradient>
      <linearGradient id="cyanFlow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#B9F0FF"/>
        <stop offset="35%" stop-color="#3EC6F3"/>
        <stop offset="100%" stop-color="#1C8FC4"/>
      </linearGradient>
      <linearGradient id="waveFill" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#3EC6F3" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#3EC6F3" stop-opacity="0.06"/>
      </linearGradient>
      <linearGradient id="goldLine" gradientUnits="userSpaceOnUse" x1="440" x2="1480" y1="0" y2="0">
        <stop offset="0%" stop-color="#D9AE62" stop-opacity="0"/>
        <stop offset="20%" stop-color="#D9AE62" stop-opacity="0.95"/>
        <stop offset="50%" stop-color="#FFF6E5" stop-opacity="1"/>
        <stop offset="80%" stop-color="#D9AE62" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#D9AE62" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="mapGoldGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#D9AE62" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#D9AE62" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#D9AE62" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mapWhiteGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFF6E5" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#FFF6E5" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#FFF6E5" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mapRedGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FF3B5C" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#FF3B5C" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#FF3B5C" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mapCyanGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#3EC6F3" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#3EC6F3" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#3EC6F3" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mapSilverGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#D4DCE8" stop-opacity="0.85"/>
        <stop offset="55%" stop-color="#B8C4D6" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#B8C4D6" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mapDarkSoft" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#04070D" stop-opacity="0.94"/>
        <stop offset="48%" stop-color="#050912" stop-opacity="0.82"/>
        <stop offset="76%" stop-color="#070D18" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#070D18" stop-opacity="0"/>
      </radialGradient>
      <filter id="glowSoft" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="7" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="glowStrong" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="14" result="b1"/>
        <feGaussianBlur stdDeviation="4" result="b2"/>
        <feMerge><feMergeNode in="b1"/><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="textGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="10" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="grain" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.028 0"/>
      </filter>
      <pattern id="bpGrid" width="64" height="64" patternUnits="userSpaceOnUse">
        <path d="M64,0 L0,0 0,64" fill="none" stroke="#11182B" stroke-width="1"/>
      </pattern>
      <pattern id="bpGridBig" width="256" height="256" patternUnits="userSpaceOnUse">
        <rect width="256" height="256" fill="url(#bpGrid)"/>
        <path d="M256,0 L0,0 0,256" fill="none" stroke="#17233C" stroke-width="1.2"/>
      </pattern>
    </defs>`;
  }

  function baseBg(withGrid = true) {
    return `<rect width="1920" height="1080" fill="url(#bgRad)"/>` +
      (withGrid ? `<rect width="1920" height="1080" fill="url(#bpGridBig)" opacity="0.55"/>` : '');
  }

  function finishOverlay() {
    // Vignette + subtle film grain
    return `<radialGradient id="vig" cx="50%" cy="50%" r="72%">
        <stop offset="60%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.42"/>
      </radialGradient>
      <rect width="1920" height="1080" fill="url(#vig)" pointer-events="none"/>
      <rect width="1920" height="1080" filter="url(#grain)" pointer-events="none"/>`;
  }

  function renderSubtitle(subId, t) {
    const s = SUBS.find(x => x.id === subId);
    if (!s || t < s.t0 - 0.001 || t > s.t1 + 0.001) return '';
    // Fade in 0.25s, out 0.25s
    const op = clamp((t - s.t0) / 0.25) * clamp((s.t1 - t) / 0.25);
    return `<g class="subtitle" opacity="${op.toFixed(3)}">
      <ellipse cx="960" cy="950" rx="740" ry="62" fill="#05080F" opacity="0.52"/>
      <line x1="${960 - 500}" y1="962" x2="${960 - 430}" y2="962" stroke="#D9AE62" stroke-width="3" opacity="0.85"/>
      <line x1="${960 + 430}" y1="962" x2="${960 + 500}" y2="962" stroke="#D9AE62" stroke-width="3" opacity="0.85"/>
      ${text(960, 950, s.zh, { size: 46, cls: 'sans', fill: C.text, weight: 700, ls: 2, extra: 'class="sans sub-zh" style="paint-order:stroke;stroke:#05080F;stroke-width:8px;stroke-linejoin:round;"' }).replace('class="sans"', '')}
      ${text(960, 1000, s.en, { size: 26, cls: 'en-it', fill: C.dim, weight: 500, ls: 0.5 }).replace('font-weight="700"', 'font-weight="500"')}
    </g>`;
  }

  // Helper for text with explicit class attr (avoid duplicate class attrs)
  function txt(x, y, str, cls, size, fill, extra = '') {
    const m = extra.match(/text-anchor="(start|middle|end)"/);
    const anchor = m ? m[1] : 'middle';
    const cleanExtra = extra.replace(/text-anchor="(start|middle|end)"/g, '').trim();
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" class="${cls}" fill="${fill}" text-anchor="${anchor}" ${cleanExtra}>${esc(str)}</text>`;
  }

  function cleanSub(subId, t) {
    const s = SUBS.find(x => x.id === subId);
    if (!s || t < s.t0 - 0.001 || t > s.t1 + 0.001) return '';
    const op = clamp((t - s.t0) / 0.25) * clamp((s.t1 - t) / 0.25);
    return `<g opacity="${op.toFixed(3)}">
      <ellipse cx="960" cy="952" rx="730" ry="66" fill="#05080F" opacity="0.58"/>
      <line x1="380" y1="948" x2="430" y2="948" stroke="#D9AE62" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      <line x1="1490" y1="948" x2="1540" y2="948" stroke="#D9AE62" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      ${txt(960, 950, s.zh, 'sans sub-zh', 46, C.text, 'font-weight="700" letter-spacing="2" style="paint-order:stroke;stroke:#05080F;stroke-width:7px;stroke-linejoin:round;"')}
      ${txt(960, 1000, s.en, 'en-it sub-en', 26, C.dim, 'font-weight="500" letter-spacing="0.6"')}
    </g>`;
  }

  /* ---------------- J06 Title Card ---------------- */
  function sceneJ06(t) {
    const u = t - 16.8873;
    const pCore = easeOut(u / 0.7);
    const pTitle = easeInOut((u - 0.12) / 0.65);
    const pLine = easeInOut((u - 0.45) / 0.6);
    const pBorder = easeInOut((t - 17.950) / 0.5);

    let out = baseBg(true);

    // Faint phasor halo ring outside the title text (r=355..690, never crossing letters)
    out += `<g transform="translate(960 478)" opacity="${(0.9 * pCore).toFixed(3)}">`;
    for (let r = 355; r <= 690; r += 55) {
      out += `<circle r="${r}" fill="none" stroke="#D9AE62" stroke-opacity="0.10" stroke-width="1.2"/>`;
    }
    for (let a = 0; a < 360; a += 15) {
      const rad = a * Math.PI / 180;
      out += `<line x1="${(355 * Math.cos(rad)).toFixed(1)}" y1="${(355 * Math.sin(rad)).toFixed(1)}" x2="${(690 * Math.cos(rad)).toFixed(1)}" y2="${(690 * Math.sin(rad)).toFixed(1)}" stroke="#D9AE62" stroke-opacity="0.09" stroke-width="1.2"/>`;
    }
    out += `</g>`;

    // Soft three-course ambient color blooms (no hard polygon edges)
    out += `<g opacity="${pCore.toFixed(3)}">
      <ellipse cx="540" cy="360" rx="480" ry="300" fill="url(#goldBloom)"/>
      <ellipse cx="1390" cy="360" rx="480" ry="300" fill="url(#cyanBloom)" opacity="0.85"/>
      <ellipse cx="780" cy="650" rx="420" ry="220" fill="url(#uhvBloom)" opacity="0.75"/>
    </g>`;

    // Central warm light bloom
    out += `<ellipse cx="960" cy="478" rx="560" ry="250" fill="url(#goldBloom)" opacity="${(0.85 * pCore).toFixed(3)}"/>`;

    // Expanding shockwave ring at drop
    if (u < 1.2) {
      const pr = easeOut(u / 1.1);
      out += `<circle cx="960" cy="478" r="${(pr * 900).toFixed(1)}" fill="none" stroke="#FFF6E5" stroke-width="${(4 * (1 - pr)).toFixed(2)}" opacity="${(0.55 * (1 - pr)).toFixed(3)}"/>`;
    }

    // Kicker ornament (lines kept clear of centered kicker text)
    if (pTitle > 0) {
      const oy = 332 + (1 - pTitle) * 18;
      out += `<g opacity="${pTitle.toFixed(3)}">
        <line x1="640" y1="${oy - 10}" x2="742" y2="${oy - 10}" stroke="#D9AE62" stroke-width="2"/>
        <polygon points="752,${oy - 10} 759,${oy - 17} 766,${oy - 10} 759,${oy - 3}" fill="#D9AE62"/>
        <line x1="1180" y1="${oy - 10}" x2="1282" y2="${oy - 10}" stroke="#D9AE62" stroke-width="2"/>
        <polygon points="1154,${oy - 10} 1161,${oy - 17} 1168,${oy - 10} 1161,${oy - 3}" fill="#D9AE62"/>
        ${txt(960, oy, '电力史 · 三课汇流', 'sans', 28, C.ps, 'font-weight="700" letter-spacing="8"')}
      </g>`;
    }

    // Main title 128px Noto Serif SC 900
    const ts = 0.94 + 0.06 * pTitle;
    out += `<g transform="translate(960 508) scale(${ts.toFixed(4)}) translate(-960 -508)" opacity="${pTitle.toFixed(3)}">
      ${txt(960, 508, '三门课，一张网', 'serif', 128, C.fusion, 'font-weight="900" letter-spacing="6" filter="url(#textGlow)" style="paint-order:stroke;stroke:#2A2010;stroke-width:3px;stroke-opacity:0.4;"')}
    </g>`;

    // Gold underline growing left to right
    const lw = 960 * pLine;
    if (lw > 2) {
      out += `<line x1="${960 - lw / 2}" y1="568" x2="${960 + lw / 2}" y2="568" stroke="url(#goldLine)" stroke-width="3.5"/>`;
      out += `<polygon points="960,561 968,568 960,575 952,568" fill="#FFF6E5" opacity="${pLine.toFixed(3)}"/>`;
    }

    // Three metallic course plaques
    const plaques = [
      { name: '电力系统分析', en: 'POWER SYSTEM', col: C.ps, cx: 484 },
      { name: '电力电子技术', en: 'POWER ELECTRONICS', col: C.pe, cx: 960 },
      { name: '特高压技术', en: 'UHV TECHNOLOGY', col: C.uhv, cx: 1436 }
    ];
    plaques.forEach((p, i) => {
      const rise = easeInOut(clamp((t - 17.2 - i * 0.14) / 0.55));
      const yTop = 636 + (1 - rise) * 46;
      const h = 100, w = 430, x = p.cx - w / 2;
      out += `<g opacity="${rise.toFixed(3)}">`;
      out += `<rect x="${x}" y="${yTop + 6}" width="${w}" height="${h}" rx="10" fill="#000" opacity="0.45"/>`;
      out += `<rect x="${x}" y="${yTop}" width="${w}" height="${h}" rx="10" fill="url(#plaqueMetal)" stroke="${p.col}" stroke-width="${(2 + 1.6 * pBorder).toFixed(2)}" filter="url(#glowSoft)"/>`;
      out += `<rect x="${x + 10}" y="${yTop + 8}" width="${w - 20}" height="1.5" fill="#FFFFFF" opacity="0.12"/>`;
      [[x + 18, yTop + 18], [x + w - 18, yTop + 18], [x + 18, yTop + h - 18], [x + w - 18, yTop + h - 18]].forEach(([rx, ry]) => {
        out += `<circle cx="${rx}" cy="${ry}" r="3" fill="${p.col}" opacity="0.75"/>`;
      });
      out += txt(p.cx, yTop + 47, p.name, 'sans', 36, C.fusion, 'font-weight="700" letter-spacing="4"');
      out += txt(p.cx, yTop + 82, p.en, 'mono', 24, p.col, 'font-weight="500" letter-spacing="3"');
      out += `</g>`;
    });

    out += finishOverlay();
    return out;
  }

  /* ---------------- J10 Thyristor ---------------- */
  function sceneJ10(t) {
    const t0 = 33.8923;
    const pg = easeInOut((t - 34.955) / 0.4);
    const pm = easeOut((t - 36.018) / 0.3);

    let out = baseBg(true);
    out += `<ellipse cx="600" cy="480" rx="470" ry="420" fill="url(#cyanBloom)" opacity="${(0.30 + 0.40 * pm).toFixed(3)}"/>`;

    // Top single label bar (centered, clear accent bar on left)
    out += `<rect x="658" y="58" width="8" height="46" rx="2" fill="#3EC6F3"/>`;
    out += txt(956, 95, '1957 · 晶闸管（SCR，GE）', 'sans', 40, C.fusion, 'font-weight="700" letter-spacing="2"');
    out += txt(956, 140, '美国通用电气 · General Electric', 'sans', 24, C.dim, 'font-weight="500"');

    const camScale = 1.0 + 0.05 * easeInOut((t - t0) / 2.6);
    out += `<g transform="translate(600 480) scale(${camScale.toFixed(4)}) translate(-600 -480)">`;

    // Upper A current arrow
    const arrowOp = 0.25 + 0.75 * pm;
    out += `<g opacity="${arrowOp.toFixed(3)}" filter="url(#glowStrong)">
      <line x1="600" y1="140" x2="600" y2="214" stroke="#3EC6F3" stroke-width="32" stroke-linecap="round"/>
      <polygon points="600,234 572,202 628,202" fill="#3EC6F3"/>
    </g>`;
    out += txt(644, 178, 'A 阳极', 'sans', 28, C.pe, 'text-anchor="start" font-weight="700"');

    out += `<rect x="540" y="230" width="120" height="62" rx="6" fill="url(#copperTop)" stroke="#3B2517" stroke-width="2"/>`;
    out += `<ellipse cx="600" cy="230" rx="60" ry="8" fill="#F0C48C" opacity="0.65"/>`;
    out += `<rect x="465" y="286" width="270" height="42" rx="8" fill="url(#metalBody)" stroke="#141B26" stroke-width="2"/>`;
    out += `<rect x="478" y="291" width="244" height="3" fill="#FFFFFF" opacity="0.22"/>`;

    out += `<path d="M482,328 L718,328 L728,660 L472,660 Z" fill="url(#metalBody)" stroke="#161F2C" stroke-width="2.5"/>`;
    for (let y = 340; y < 650; y += 26) {
      out += `<line x1="482" y1="${y}" x2="718" y2="${y}" stroke="#0E1520" stroke-width="2.5" opacity="0.45"/>`;
    }

    const wx = 524, wy = 346, ww = 152, wh = 296;
    out += `<rect x="${wx - 8}" y="${wy - 8}" width="${ww + 16}" height="${wh + 16}" rx="12" fill="#0A1220" stroke="#AEB9C8" stroke-width="2.5"/>`;
    out += `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="#070D18"/>`;

    const layers = [
      { label: 'P', y0: 0, y1: 64, fill: '#173B52' },
      { label: 'N', y0: 64, y1: 118, fill: '#1B2740' },
      { label: 'P', y0: 118, y1: 196, fill: '#18465E' },
      { label: 'N', y0: 196, y1: 296, fill: '#162E44' }
    ];
    layers.forEach(l => {
      out += `<rect x="${wx + 4}" y="${wy + l.y0 + 2}" width="${ww - 8}" height="${l.y1 - l.y0 - 4}" fill="${l.fill}" stroke="#2B4763" stroke-width="1.2"/>`;
      out += txt(wx - 30, wy + (l.y0 + l.y1) / 2 + 9, l.label, 'mono', 26, '#9CCFE6', 'text-anchor="end" font-weight="500"');
    });
    [64, 118, 196].forEach((jy, i) => {
      out += `<line x1="${wx + ww}" y1="${wy + jy}" x2="${wx + ww + 14}" y2="${wy + jy}" stroke="#9AA7BD" stroke-width="1.5"/>`;
      out += txt(wx + ww + 20, wy + jy + 8, 'J' + (i + 1), 'mono', 24, '#9AA7BD', 'text-anchor="start" font-weight="500"');
    });

    if (pm > 0.001) {
      const chW = 18 + 44 * pm;
      out += `<rect x="${600 - chW / 2}" y="${wy}" width="${chW}" height="${wh}" fill="url(#cyanFlow)" opacity="${(0.85 * pm).toFixed(3)}" filter="url(#glowStrong)"/>`;
      out += `<g>`;
      for (let k = 0; k < 6; k++) {
        const yy = wy + ((t * 150 + k * 52) % wh);
        out += `<rect x="${600 - chW * 0.3}" y="${yy.toFixed(1)}" width="${chW * 0.6}" height="14" rx="7" fill="#E8FBFF" opacity="${(0.75 * pm).toFixed(3)}"/>`;
      }
      out += `</g>`;
      out += `<line x1="600" y1="292" x2="600" y2="${wy}" stroke="#3EC6F3" stroke-width="${(22 * pm).toFixed(1)}" opacity="${pm.toFixed(3)}" filter="url(#glowSoft)"/>`;
    }

    // Gate contact & lead: tap near top of P2 layer (wy+122=468) sits in clear band between N (ink ends 452) and P (ink starts 493); drop wire at x=456 left of labels
    const gateY = wy + 122;
    out += `<rect x="${wx}" y="${gateY - 7}" width="18" height="14" fill="#D9A45B"/>`;
    out += `<path d="M${wx},${gateY} L456,${gateY} L456,560 L420,560" fill="none" stroke="#D59A63" stroke-width="9" stroke-linejoin="round"/>`;
    out += `<circle cx="412" cy="560" r="11" fill="#D59A63" stroke="#FFF6E5" stroke-width="2"/>`;
    out += txt(412, 604, 'G 门极', 'sans', 26, C.fusion, 'font-weight="700"');

    if (pg > 0.001) {
      out += `<path d="M412,560 L456,560 L456,${gateY} L${wx + 8},${gateY}" fill="none" stroke="#FFF6E5" stroke-width="4" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="${(420 * (1 - pg)).toFixed(1)}" filter="url(#glowSoft)"/>`;
      out += `<rect x="176" y="524" width="160" height="72" rx="10" fill="#131D2E" stroke="#FFF6E5" stroke-width="2"/>`;
      out += `<path d="M192,572 L214,572 L214,546 L240,546 L240,572 L320,572" fill="none" stroke="#FFF6E5" stroke-width="3.5" stroke-linejoin="round"/>`;
      out += `<line x1="336" y1="560" x2="401" y2="560" stroke="#FFF6E5" stroke-width="2.5"/>`;
      out += txt(256, 498, '门极小脉冲', 'sans', 24, C.fusion, 'font-weight="700"');
      for (let k = 0; k < 3; k++) {
        const pr = ((t * 1.6 + k * 0.33) % 1);
        const px = lerp(456, wx + 8, clamp((pr - 0.5) / 0.5));
        const py = lerp(560, gateY, clamp(pr / 0.5));
        out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="#FFF6E5" opacity="${(0.8 * pg).toFixed(2)}"/>`;
      }
    }

    out += `<rect x="458" y="660" width="284" height="44" rx="8" fill="url(#metalBody)" stroke="#141B26" stroke-width="2"/>`;
    out += `<rect x="540" y="704" width="120" height="56" rx="6" fill="url(#copperTop)" stroke="#3B2517" stroke-width="2"/>`;
    out += txt(644, 742, 'K 阴极', 'sans', 28, C.pe, 'text-anchor="start" font-weight="700"');
    out += `<g opacity="${arrowOp.toFixed(3)}" filter="url(#glowStrong)">
      <line x1="600" y1="760" x2="600" y2="796" stroke="#3EC6F3" stroke-width="${(18 + 18 * pm).toFixed(1)}" stroke-linecap="round"/>
      <polygon points="600,820 572,788 628,788" fill="#3EC6F3"/>
    </g>`;
    out += txt(644, 808, '主电流', 'sans', 28, C.pe, 'text-anchor="start" font-weight="700" opacity="' + (0.4 + 0.6 * pm).toFixed(2) + '"');

    out += `</g>`;

    // Right oscilloscope panel
    const ox = 1060, oy = 182, ow = 776, oh = 596;
    out += `<rect x="${ox}" y="${oy}" width="${ow}" height="${oh}" rx="22" fill="#0B1322" stroke="#253954" stroke-width="2.5"/>`;
    out += `<rect x="${ox + 14}" y="${oy + 14}" width="${ow - 28}" height="${oh - 28}" rx="16" fill="#060D18" stroke="#16263C" stroke-width="1.5"/>`;
    out += txt(ox + 42, oy + 64, '相控输出波形', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    out += txt(ox + ow - 42, oy + 64, '相控电压', 'sans', 24, C.pe, 'text-anchor="end" font-weight="700"');
    out += txt(ox + 42, 292, 'Silicon Controlled Rectifier (SCR)', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');

    const gx0 = ox + 70, gx1 = ox + ow - 48, gyMid = oy + 330, amp = 138;
    for (let i = 0; i <= 8; i++) {
      const xx = lerp(gx0, gx1, i / 8);
      out += `<line x1="${xx}" y1="${gyMid - amp - 40}" x2="${xx}" y2="${gyMid + amp + 40}" stroke="#122036" stroke-width="1.5"/>`;
    }
    for (let j = -2; j <= 2; j++) {
      const yy = gyMid + j * (amp / 2);
      out += `<line x1="${gx0}" y1="${yy}" x2="${gx1}" y2="${yy}" stroke="${j === 0 ? '#2B405C' : '#122036'}" stroke-width="${j === 0 ? 2 : 1.5}"/>`;
    }

    const alpha = 1.08;
    const xSpan = 2.15 * Math.PI;
    const X = a => gx0 + (a / xSpan) * (gx1 - gx0);
    const Y = a => gyMid - Math.sin(a) * amp;

    let refD = '';
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * xSpan;
      refD += (i === 0 ? 'M' : 'L') + X(a).toFixed(1) + ',' + Y(a).toFixed(1);
    }
    out += `<path d="${refD}" fill="none" stroke="#4C627E" stroke-width="2.5" stroke-dasharray="8 8" opacity="0.65" data-j10-ref-sine="1"/>`;
    out += `<rect x="${X(0)}" y="${gyMid - amp}" width="${X(alpha) - X(0)}" height="${2 * amp}" fill="#142B3D" opacity="0.88"/>`;

    const buildLobe = (aStart, aEnd) => {
      let d = `M${X(aStart).toFixed(1)},${gyMid}`;
      for (let i = 0; i <= 60; i++) {
        const a = aStart + (i / 60) * (aEnd - aStart);
        d += `L${X(a).toFixed(1)},${Y(a).toFixed(1)}`;
      }
      d += `L${X(aEnd).toFixed(1)},${gyMid}Z`;
      return d;
    };
    let posD = '', negD = '';
    for (let i = 0; i <= 90; i++) {
      const a1 = alpha + (i / 90) * (Math.PI - alpha);
      const a2 = Math.PI + alpha + (i / 90) * (Math.PI - alpha);
      posD += (i === 0 ? 'M' : 'L') + X(a1).toFixed(1) + ',' + Y(a1).toFixed(1);
      negD += (i === 0 ? 'M' : 'L') + X(a2).toFixed(1) + ',' + Y(a2).toFixed(1);
    }
    out += `<g opacity="${pm.toFixed(3)}">
      <path d="${buildLobe(alpha, Math.PI)}" fill="url(#waveFill)"/>
      <path d="${buildLobe(Math.PI + alpha, 2 * Math.PI)}" fill="url(#waveFill)"/>
      <path d="${posD}" fill="none" stroke="#3EC6F3" stroke-width="5" filter="url(#glowSoft)"/>
      <path d="${negD}" fill="none" stroke="#3EC6F3" stroke-width="5" filter="url(#glowSoft)"/>
    </g>`;

    const xAlpha0 = X(0), xAlpha1 = X(alpha), yArr = gyMid + 32;
    // Horizontal phase interval dimension annotation between ωt=0 boundary and firing dashed line
    out += `<line x1="${xAlpha1.toFixed(1)}" y1="${gyMid - amp - 26}" x2="${xAlpha1.toFixed(1)}" y2="${(yArr + 10).toFixed(1)}" stroke="#FFF6E5" stroke-width="2.5" stroke-dasharray="6 6" opacity="${(0.5 + 0.5 * pm).toFixed(2)}" data-j10-fire-line="1"/>`;
    out += `<g data-qc-alpha="1">`;
    out += `<line x1="${xAlpha0.toFixed(1)}" y1="${gyMid - amp}" x2="${xAlpha0.toFixed(1)}" y2="${(yArr + 10).toFixed(1)}" stroke="#5D6E88" stroke-width="1.8" opacity="0.85"/>`;
    out += `<line x1="${xAlpha0.toFixed(1)}" y1="${gyMid + 4}" x2="${xAlpha0.toFixed(1)}" y2="${(yArr + 10).toFixed(1)}" stroke="${C.fusion}" stroke-width="2" opacity="0.8"/>`;
    out += `<line x1="${xAlpha1.toFixed(1)}" y1="${gyMid + 4}" x2="${xAlpha1.toFixed(1)}" y2="${(yArr + 10).toFixed(1)}" stroke="${C.fusion}" stroke-width="2" opacity="0.8"/>`;
    out += `<line x1="${(xAlpha0 + 2).toFixed(1)}" y1="${yArr}" x2="${(xAlpha1 - 2).toFixed(1)}" y2="${yArr}" stroke="${C.fusion}" stroke-width="2.6" data-qc-alpha-line="1"/>`;
    out += `<polygon points="${xAlpha0.toFixed(1)},${yArr} ${(xAlpha0 + 13).toFixed(1)},${yArr - 6} ${(xAlpha0 + 13).toFixed(1)},${yArr + 6}" fill="${C.fusion}"/>`;
    out += `<polygon points="${xAlpha1.toFixed(1)},${yArr} ${(xAlpha1 - 13).toFixed(1)},${yArr - 6} ${(xAlpha1 - 13).toFixed(1)},${yArr + 6}" fill="${C.fusion}"/>`;
    const aMidX = (xAlpha0 + xAlpha1) / 2;
    const alphaP = placeTxt('α', 'en-it', 32, C.fusion, 'font-weight="700" data-j10-alpha-sym="1"', { cx: aMidX, cy: yArr });
    out += `<rect x="${(alphaP.m.x0 - 6).toFixed(1)}" y="${(alphaP.m.y0 - 5).toFixed(1)}" width="${(alphaP.m.w + 12).toFixed(1)}" height="${(alphaP.m.h + 10).toFixed(1)}" rx="4" fill="#060D18" data-j10-alpha-mask="1"/>`;
    out += `<circle cx="${xAlpha0.toFixed(1)}" cy="${gyMid}" r="4" fill="#FFF6E5"/>`;
    out += alphaP.svg;
    out += `</g>`;
    const faRuns = [{ t: 'Firing Angle ', italic: false, role: 'label', weight: 500 }, { t: 'α', italic: true, role: 'var', weight: 500 }];
    const faM0 = measureRuns(faRuns, 24, 'sans', C.fusion, 'text-anchor="middle"');
    const faPillW = Math.ceil(faM0.w + 2 * 18), faPillH = Math.ceil(faM0.h + 2 * 10);
    const faPillX = aMidX - faPillW / 2, faPillY = yArr + 22;
    out += rr(faPillX, faPillY, faPillW, faPillH, '#060D18', 'none', 0, 6, 'opacity="0.96" data-j10-fa-pill="1"');
    out += placeRuns(faRuns, 24, 'sans', C.fusion, 'text-anchor="middle" data-j10-fa-lbl="1"', { cx: aMidX, cy: faPillY + faPillH / 2 }).svg;

    out += placeTxt('未导通', 'sans', 24, '#7A93AD', 'font-weight="700" text-anchor="middle" data-j10-cutoff-lbl="1"', { cx: aMidX - 5, bottom: gyMid - amp - 4 }).svg;
    out += txt(X((alpha + Math.PI) / 2), gyMid - amp * 0.56 + 10, '导通', 'sans', 26, '#07131E', 'font-weight="700"');
    const wtRuns = [{ t: 'ω', italic: true, role: 'var' }, { t: 't', italic: true, role: 'var' }];
    out += placeRuns(wtRuns, 26, 'en-it', C.dim, 'text-anchor="end" data-j10-wt-lbl="1"', { right: gx1, cy: gyMid + 40 }).svg;

    // Bottom strip inside scope panel
    const sy = oy + oh - 58, sx = ox + 64;
    out += scrSymbol(sx + 50, sy, C.pe, 0.95, { minPx: 2.5 });
    out += txt(sx + 124, sy + 9, 'SCR 电路符号', 'sans', 24, C.pe, 'text-anchor="start" font-weight="700"');
    out += txt(ox + ow - 44, sy + 9, '门极开通 · 半控', 'sans', 24, C.dim, 'text-anchor="end" font-weight="700"');

    out += txt(72, 838, '早期半控开关器件——「门极管开通」', 'sans', 24, C.dim, 'text-anchor="start" font-weight="700" letter-spacing="1"');

    out += finishOverlay();
    return out;
  }

  /* ---------------- J23 Japan UHV Map ---------------- */
  function sceneJ23(t) {
    const W = { lonMin: 135.2, lonMax: 144.6, latMin: 35.3, latMax: 39.05 };
    const areaX = 290, areaW = 1340, areaY = 204, areaH = 630;
    const k = areaH / ((W.latMax - W.latMin) * 1000);
    const cxP = jpProj((W.lonMin + W.lonMax) / 2, (W.latMin + W.latMax) / 2);
    const cxS = areaX + areaW / 2, cyS = areaY + areaH / 2;
    const toS = (lon, lat) => {
      const [x, y] = jpProj(lon, lat);
      return [cxS + (x - cxP[0]) * k, cyS + (y - cxP[1]) * k];
    };

    let out = baseBg(true);
    out += `<rect x="0" y="196" width="1920" height="656" fill="#081221" opacity="0.85"/>`;
    for (let lon = 136; lon <= 144; lon += 2) {
      const [x] = toS(lon, 37);
      out += `<line x1="${x.toFixed(1)}" y1="200" x2="${x.toFixed(1)}" y2="850" stroke="#122038" stroke-width="1.2" opacity="0.6"/>`;
    }
    for (let lat = 36; lat <= 39; lat += 1) {
      const [, y] = toS(139, lat);
      out += `<line x1="0" y1="${y.toFixed(1)}" x2="1920" y2="${y.toFixed(1)}" stroke="#122038" stroke-width="1.2" opacity="0.6"/>`;
    }

    const mapG = (paths, fill, stroke, sw, extra = '') =>
      paths.map(d => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" class="ns" stroke-linejoin="round" ${extra}/>`).join('');

    out += `<clipPath id="j23MainClip"><rect x="0" y="196" width="1920" height="656"/></clipPath>`;
    out += `<g clip-path="url(#j23MainClip)"><g data-j23-main-map="1" transform="translate(${cxS} ${cyS}) scale(${k.toFixed(5)}) translate(${-cxP[0]} ${-cxP[1]})">`;
    out += mapG(window.MAPDATA.jp_neighbors, '#0D1524', '#1B2A44', 1.2);
    out += mapG(window.MAPDATA.jp_land, '#162236', '#4B607C', 1.6);
    out += `</g></g>`;

    const glowLL = (lon, lat, rx, ry, grad, op) => {
      const [gx, gy] = toS(lon, lat);
      return `<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#${grad})" opacity="${op.toFixed(3)}"/>`;
    };
    const areaGlowP = easeInOut((t - 85.0) / 1.0);
    out += `<g data-j23-area-glow="1">`;
    out += glowLL(138.60, 37.43, 86, 96, 'mapGoldGlow', 0.26 * areaGlowP);
    out += glowLL(138.85, 36.65, 96, 88, 'mapGoldGlow', 0.22 * areaGlowP);
    out += glowLL(139.75, 35.85, 138, 88, 'mapWhiteGlow', 0.26 * areaGlowP);
    out += glowLL(140.25, 36.75, 92, 118, 'mapGoldGlow', 0.16 * areaGlowP);
    out += `</g>`;

    out += txt(505, 310, '日 本 海', 'sans', 28, '#6E86A6', 'font-weight="700" letter-spacing="10" opacity="0.75"');
    out += txt(1460, 310, '太 平 洋', 'sans', 28, '#6E86A6', 'font-weight="700" letter-spacing="10" opacity="0.75"');

    const n = {
      kk: [138.60, 37.43],
      mng: [139.08, 37.88],
      wg: [138.62, 36.50],
      eg: [139.18, 36.42],
      mi: [140.89, 37.05]
    };
    const lines = [
      { a: n.kk, b: n.mng, bend: [139.00, 37.55], reveal: 84.908 },
      { a: n.mng, b: n.wg, bend: [138.92, 37.16], reveal: 85.30 },
      { a: n.wg, b: n.eg, bend: [138.90, 36.35], reveal: 85.65 },
      { a: n.eg, b: n.mi, bend: [140.15, 36.62], reveal: 85.97 }
    ];
    const quadPt = (a, c, b, u) => [
      (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
      (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]
    ];
    const lineScreen = l => ({ A: toS(l.a[0], l.a[1]), C: toS(l.bend[0], l.bend[1]), B: toS(l.b[0], l.b[1]) });
    const curvePt = (idx, u) => {
      const L = lineScreen(lines[idx]);
      const [x, y] = quadPt(L.A, L.C, L.B, u);
      return [x, y];
    };
    const innerP = easeInOut((t - 87.033) / 0.65);

    out += `<g data-j23-lines="1">`;
    lines.forEach((l, li) => {
      const pr = easeOut((t - l.reveal) / 0.5);
      if (pr <= 0.001) return;
      const { A, C: Cc, B } = lineScreen(l);
      let L = 0, px = A[0], py = A[1];
      for (let sI = 1; sI <= 40; sI++) {
        const u = sI / 40;
        const qx = (1-u)*(1-u)*A[0] + 2*(1-u)*u*Cc[0] + u*u*B[0];
        const qy = (1-u)*(1-u)*A[1] + 2*(1-u)*u*Cc[1] + u*u*B[1];
        L += Math.hypot(qx - px, qy - py); px = qx; py = qy;
      }
      const d = `M${A[0].toFixed(2)},${A[1].toFixed(2)} Q${Cc[0].toFixed(2)},${Cc[1].toFixed(2)} ${B[0].toFixed(2)},${B[1].toFixed(2)}`;
      const drawOff = (L * (1 - pr)).toFixed(1);
      out += `<g data-j23-line-idx="${li}">`;
      if (pr >= 0.999) {
        const dOff = (-t * 10).toFixed(1);
        out += `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="20" opacity="0.20" stroke-dasharray="22 14" stroke-dashoffset="${dOff}" stroke-linecap="butt"/>`;
        out += `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="12" stroke-dasharray="22 14" stroke-dashoffset="${dOff}" stroke-linecap="butt" data-j23-outer-1000="1" data-j23-corridor-path="${li}"/>`;
      } else {
        out += `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="12" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${drawOff}" stroke-linecap="butt" data-j23-outer-1000="1" data-j23-corridor-path="${li}"/>`;
      }
      if (innerP > 0.001) {
        if (innerP >= 0.999) {
          out += `<path d="${d}" fill="none" stroke="#0B1220" stroke-width="8.5" stroke-linecap="round" data-j23-inner-casing="1"/>`;
          out += `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="4" stroke-linecap="round" data-j23-inner-500="1"/>`;
        } else {
          out += `<path d="${d}" fill="none" stroke="#0B1220" stroke-width="8.5" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L * (1 - innerP)).toFixed(1)}" stroke-linecap="round" data-j23-inner-casing="1"/>`;
          out += `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="4" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L * (1 - innerP)).toFixed(1)}" stroke-linecap="round" data-j23-inner-500="1"/>`;
        }
      }
      out += `</g>`;
    });
    out += `</g>`;

    const a1 = curvePt(0, 0.32);
    const a2 = [803.83, 586.95];
    const a3 = curvePt(3, 0.60);
    const a4 = curvePt(2, 0.50);
    const kkXY = toS(n.kk[0], n.kk[1]);

    const cardW = 310;
    const cardSpecs = [
      { name: '南新潟干线', jp: '南新潟幹線', cx: 195, cy: 418 },
      { name: '西群马干线', jp: '西群馬幹線', cx: 195, cy: 676 },
      { name: '南磐城干线', jp: '南いわき幹線', cx: 1690, cy: 424 },
      { name: '东群马干线', jp: '東群馬幹線', cx: 1690, cy: 740 }
    ];
    const mainExtra = 'font-weight="700" text-anchor="start" data-j23-main-lbl="1"';
    const jpExtra = 'font-weight="500" text-anchor="start" opacity="0.78" data-jp-sub="1"';
    const mMain0 = measureTxt(cardSpecs[0].name, 'sans', 25, C.fusion, mainExtra);
    const mSub0 = measureTxt(cardSpecs[0].jp, 'jp', 24, C.dim, jpExtra);
    const blockH = mMain0.h + 10 + mSub0.h;
    const cardH = Math.ceil(blockH + 24);

    const kkMainTxtM = measureTxt('柏崎刈羽核电站', 'sans', 25, C.fusion, mainExtra);
    const kkJpTxtM = measureTxt('柏崎刈羽原子力発電所', 'jp', 24, C.dim, jpExtra);
    const kkBlockH = kkMainTxtM.h + 10 + kkJpTxtM.h;
    const kkBoxW = 290, kkBoxX = 442, kkBoxY = 478;
    const kkBoxH = Math.ceil(kkBlockH + 24);
    const fanP = easeOut((t - 85.6) / 0.7);

    const leaderDefs = [
      { id: 'c0', pts: [[350, 420], a1], anchor: a1, dot: true },
      { id: 'c1', pts: [[350, 632], a2], anchor: a2, dot: true },
      { id: 'c3', pts: [[1535, 452], [1160, 654], a3], anchor: a3, dot: true },
      { id: 'c4', pts: [[1535, 744], [900, 744], a4], anchor: a4, dot: true },
      { id: 'kk', pts: [[kkBoxX + kkBoxW, 512], kkXY], anchor: kkXY, dot: false }
    ];
    out += `<g data-j23-leaders="1">`;
    leaderDefs.forEach(ld => {
      const pts = ld.pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      const lop = ld.id === 'kk' ? 1 : (0.96 * fanP);
      const dotSvg = ld.dot ? `<circle cx="${ld.anchor[0].toFixed(1)}" cy="${ld.anchor[1].toFixed(1)}" r="4.5" fill="#FFF6E5" stroke="#0B1220" stroke-width="1.2" data-j23-leader-dot="${ld.id}"/>` : '';
      out += `<g opacity="${lop.toFixed(3)}" data-j23-leader-group="${ld.id}"><polyline points="${pts}" fill="none" stroke="#D9AE62" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity="0.92" data-j23-leader="${ld.id}"/>${dotSvg}</g>`;
    });
    out += `</g>`;

    const node = (lon, lat, r = 9, key = '') => {
      const [x, y] = toS(lon, lat);
      return `<g data-j23-node="${key}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + 6}" fill="#D9AE62" opacity="0.18"/>
              <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#0B1220" stroke="#D9AE62" stroke-width="3.2"/></g>`;
    };
    const badge500 = (bx, by) => {
      const w = 134, h = 44;
      return `<g opacity="${innerP.toFixed(3)}" data-j23-badge-group="1"><rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="${h}" rx="6" fill="#0B1220" stroke="#9AA7BD" stroke-width="1.8" data-j23-badge500="1"/>
              ${txt(bx + w / 2, by + 30, '500 kV', 'mono', 24, C.text, 'font-weight="500" data-j23-badge500-txt="1"')}</g>`;
    };

    out += node(...n.kk, 11, 'kk');
    const [kx, ky] = kkXY;
    out += `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="5" fill="#FFF6E5"/>`;

    const kkMainP = placeTxt('柏崎刈羽核电站', 'sans', 25, C.fusion, mainExtra, { left: kkBoxX + 20, top: kkBoxY + (kkBoxH - kkBlockH) / 2 });
    const kkSubP = placeTxt('柏崎刈羽原子力発電所', 'jp', 24, C.dim, jpExtra, { left: kkBoxX + 20, top: kkBoxY + (kkBoxH - kkBlockH) / 2 + kkMainTxtM.h + 10 });
    out += `<g data-jp-bi-box="kakizaki">
      <rect x="${kkBoxX.toFixed(1)}" y="${kkBoxY.toFixed(1)}" width="${kkBoxW}" height="${kkBoxH.toFixed(1)}" rx="10" fill="#0B1220" stroke="#D9AE62" stroke-width="1.6"/>
      ${kkMainP.svg}
      ${kkSubP.svg}
    </g>`;

    const s1 = toS(n.mng[0], n.mng[1]);
    out += badge500(s1[0] + 22, s1[1] - 64);
    out += node(...n.mng, 9, 'mng');

    const sw = toS(n.wg[0], n.wg[1]);
    out += badge500(sw[0] - 176, sw[1] + 24);
    out += node(...n.wg, 9, 'wg');

    const se = toS(n.eg[0], n.eg[1]);
    out += badge500(se[0] + 56, se[1] + 8);
    out += node(...n.eg, 9, 'eg');
    out += node(...n.mi, 9, 'mi');

    cardSpecs.forEach((cs, i) => {
      const x = +(cs.cx - cardW / 2).toFixed(1), y = +(cs.cy - cardH / 2).toFixed(1);
      const mm = measureTxt(cs.name, 'sans', 25, C.fusion, mainExtra);
      const mj = measureTxt(cs.jp, 'jp', 24, C.dim, jpExtra);
      const bH = mm.h + 10 + mj.h;
      const mTop = y + (cardH - bH) / 2;
      const subTop = mTop + mm.h + 10;
      const mp = placeTxt(cs.name, 'sans', 25, C.fusion, mainExtra, { left: x + 24, top: mTop });
      const jpP = placeTxt(cs.jp, 'jp', 24, C.dim, jpExtra, { left: x + 24, top: subTop });
      out += `<g opacity="${(0.96 * fanP).toFixed(3)}" data-j23-line-card="${i}" data-card-key="${cs.name}">
        <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="10" fill="#0B1220" stroke="#D9AE62" stroke-width="2" filter="url(#glowSoft)" data-j23-card-rect="${i}"/>
        <rect x="${(x + 3).toFixed(1)}" y="${(y + 14).toFixed(1)}" width="5" height="${cardH - 28}" fill="#D9AE62"/>
        ${mp.svg}
        ${jpP.svg}
      </g>`;
    });

    // Unique simplified Tokyo label (duplicate JP label removed)
    const [tkx, tky] = toS(139.69, 35.69);
    out += `<circle cx="${tkx.toFixed(1)}" cy="${tky.toFixed(1)}" r="5" fill="#9AA7BD" opacity="0.85"/>`;
    out += txt(tkx, tky + 36, '东京圈', 'sans', 24, '#A6B4C8', 'font-weight="700" opacity="0.92" data-j23-tokyo-label="1"');

    const prefStyle = 'font-weight="500" style="paint-order:stroke;stroke:#081221;stroke-width:6px;stroke-linejoin:round;" data-j23-pref-lbl="1"';
    const prefAt = (str, lon, lat) => {
      const [px, py] = toS(lon, lat);
      return txt(px, py, str, 'sans', 24, '#B4C2D8', `opacity="0.88" ${prefStyle}`);
    };
    out += `<g data-j23-pref-labels="1">`;
    out += prefAt('新潟县', 137.85, 38.12);
    out += prefAt('群马县', 139.32, 36.86);
    out += prefAt('福岛县', 140.62, 38.10);
    out += txt(1650, 580, '关东 · 首都圈', 'sans', 24, '#B4C2D8', `opacity="0.88" ${prefStyle}`);
    out += `</g>`;

    // Top three measured boxes (left title, middle legend+date, right spec)
    const tLeftStr = '日本・東京電力（TEPCO）｜1,000 kV 設計送電線';
    const tLExtra = 'font-weight="700" text-anchor="start" data-j23-top-title="1" data-jp-title="1"';
    const mTL = measureTxt(tLeftStr, 'jp', 24, C.ps, tLExtra);
    const wL = Math.ceil(mTL.w + 2 * 20), xL = 40, yL = 40, hL = Math.max(64, Math.ceil(mTL.h + 2 * 14));
    const lBoxP = placeTxt(tLeftStr, 'jp', 24, C.ps, tLExtra, { left: xL + 20, cy: yL + hL / 2 });
    out += `<g data-j23-tepco-badge="1">${rr(xL, yL, wL, hL, '#0B1220', C.ps, 1.8, 10, 'opacity="0.97" data-j23-top-box="left"')}${lBoxP.svg}</g>`;

    const leg1Full = '1,000 kV 设计等级（粗虚线）', leg1Short = '1,000 kV 设计等级';
    const leg2Str = '实际交流运行：500 kV';
    const dateStr = '1992–1999 陆续建成';
    const spec1Str = '设计电压 1,000 kV（8 分裂导线 · 双回路设计）';
    const spec2Str = '运行电压 500 kV（投运即按 500 kV 运行）';
    const leg1Ex = 'font-weight="700" text-anchor="start" data-j23-leg="1"', leg2Ex = 'font-weight="700" text-anchor="start" data-j23-leg="2"';
    const dateEx = 'font-weight="700" text-anchor="start" data-j23-date="1"';
    const sp1Ex = 'font-weight="700" text-anchor="start" data-j23-spec="1"', sp2Ex = 'font-weight="700" text-anchor="start" data-j23-spec="2"';
    const mS1 = measureTxt(spec1Str, 'sans', 24, C.fusion, sp1Ex), mS2 = measureTxt(spec2Str, 'sans', 24, C.ps, sp2Ex);
    const rightW = Math.ceil(Math.max(mS1.w, mS2.w) + 2 * 20);
    const mDate = measureTxt(dateStr, 'sans', 24, C.ps, dateEx);

    let chosenTop = null;
    [leg1Full, leg1Short].forEach(lab1 => {
      [28, 24].forEach(gap => {
        if (chosenTop) return;
        const mL1 = measureTxt(lab1, 'sans', 24, C.fusion, leg1Ex);
        const mL2 = measureTxt(leg2Str, 'sans', 24, C.ps, leg2Ex);
        const legTextOff = 18 + 44 + 14;
        const legRightRel = legTextOff + Math.max(mL1.w, mL2.w);
        const dateLeftRel = legRightRel + 22;
        const midW = Math.ceil(dateLeftRel + mDate.w + 18);
        const midX = xL + wL + gap, rightX = midX + midW + gap;
        if (rightX + rightW <= 1880) chosenTop = { lab1, mL1, mL2, legTextOff, dateLeftRel, midW, midX, rightX, gap };
      });
    });
    if (!chosenTop) throw new Error('J23 top boxes exceed available width');

    const midY = 40, rightY = 40;
    const l1Top = midY + 14, l1Bot = l1Top + chosenTop.mL1.h, l2Top = l1Bot + 12, l2Bot = l2Top + chosenTop.mL2.h;
    const midH = Math.ceil(l2Bot - midY + 14);
    const s1Top = rightY + 14, s1Bot = s1Top + mS1.h, s2Top = s1Bot + 12, s2Bot = s2Top + mS2.h;
    const rightH = Math.ceil(s2Bot - rightY + 14);

    const l1P = placeTxt(chosenTop.lab1, 'sans', 24, C.fusion, leg1Ex, { left: chosenTop.midX + chosenTop.legTextOff, top: l1Top });
    const l2P = placeTxt(leg2Str, 'sans', 24, C.ps, leg2Ex, { left: chosenTop.midX + chosenTop.legTextOff, top: l2Top });
    const dCy = (l1Top + l2Bot) / 2;
    const dP = placeTxt(dateStr, 'sans', 24, C.ps, dateEx, { left: chosenTop.midX + chosenTop.dateLeftRel, cy: dCy });
    const swY1 = (l1P.m.y0 + l1P.m.y1) / 2, swY2 = (l2P.m.y0 + l2P.m.y1) / 2;
    const swX0 = chosenTop.midX + 18, swX1 = swX0 + 44;
    out += `<g data-j23-mid-box="1" data-j23-legend-banner="1">
      ${rr(chosenTop.midX, midY, chosenTop.midW, midH, '#0B1220', C.ps, 1.8, 12, 'opacity="0.97" data-j23-top-box="middle"')}
      <line x1="${swX0.toFixed(1)}" y1="${swY1.toFixed(1)}" x2="${swX1.toFixed(1)}" y2="${swY1.toFixed(1)}" stroke="#D9AE62" stroke-width="8" stroke-dasharray="14 9" data-j23-leg-sw1="1"/>
      <line x1="${swX0.toFixed(1)}" y1="${swY2.toFixed(1)}" x2="${swX1.toFixed(1)}" y2="${swY2.toFixed(1)}" stroke="#D9AE62" stroke-width="4" stroke-linecap="round" data-j23-leg-sw2="1"/>
      ${l1P.svg}
      ${l2P.svg}
      ${dP.svg}
    </g>`;

    const s1P = placeTxt(spec1Str, 'sans', 24, C.fusion, sp1Ex, { left: chosenTop.rightX + 20, top: s1Top });
    const s2P = placeTxt(spec2Str, 'sans', 24, C.ps, sp2Ex, { left: chosenTop.rightX + 20, top: s2Top });
    out += `<g data-j23-right-box="1">
      ${rr(chosenTop.rightX, rightY, rightW, rightH, '#0B1220', C.ps, 1.8, 12, 'opacity="0.97" data-j23-top-box="right"')}
      ${s1P.svg}
      ${s2P.svg}
    </g>`;

    // Full-Japan locator inset below left box: positive scale, north-up east-right, clipped to inner viewport
    const lx = 40, ly = 118, lw = 272, lh = 228;
    out += `<g data-j23-inset-box="1">${rr(lx, ly, lw, lh, '#0B1220', '#344A68', 1.8, 12, 'opacity="0.97" data-j23-inset-rect="1"')}`;
    const itP = placeTxt('日本 · Japan', 'sans', 26, C.ps, 'font-weight="700"', { cx: lx + lw / 2, top: ly + 10 });
    out += itP.svg;
    const innerX = lx + 12, innerY = ly + 58, innerW = lw - 24, innerH = ly + lh - innerY - 12;
    const jP0 = jpProj(129.4, 45.3), jP1 = jpProj(145.9, 30.7);
    const jw = jP1[0] - jP0[0], jh = jP1[1] - jP0[1];
    const jk = Math.min(innerW / jw, innerH / jh);
    const jcx = innerX + innerW / 2, jcy = innerY + innerH / 2;
    const jpcx = (jP0[0] + jP1[0]) / 2, jpcy = (jP0[1] + jP1[1]) / 2;
    out += `<clipPath id="j23InsetClip"><rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}"/></clipPath>`;
    out += `<g clip-path="url(#j23InsetClip)"><g data-j23-locator-map="1" transform="translate(${jcx} ${jcy}) scale(${jk.toFixed(6)}) translate(${-jpcx.toFixed(3)} ${-jpcy.toFixed(3)})">`;
    out += mapG(window.MAPDATA.jp_land, '#283A54', '#8FA5C2', 1.2);
    out += `</g></g>`;
    const wP0 = jpProj(W.lonMin, W.latMax), wP1 = jpProj(W.lonMax, W.latMin);
    const zx0 = jcx + (wP0[0] - jpcx) * jk, zy0 = jcy + (wP0[1] - jpcy) * jk;
    const zx1 = jcx + (wP1[0] - jpcx) * jk, zy1 = jcy + (wP1[1] - jpcy) * jk;
    out += rr(zx0, zy0, zx1 - zx0, zy1 - zy0, '#D9AE62', C.ps, 2, 2, 'fill-opacity="0.22" data-j23-zoom-rect="1"');
    out += `</g>`;

    // Bottom-left notes (simplified Chinese, measured backing widths)
    const mitiStr = '建设期主管省厅：旧通商产业省（MITI）';
    const mitiP = placeTxt(mitiStr, 'sans', 24, C.dim, 'font-weight="500" text-anchor="start"', { left: 66, bottom: 786 });
    const mitiRectW = Math.ceil(mitiP.m.w + 32);
    out += `<rect x="50" y="742" width="${mitiRectW}" height="52" rx="6" fill="#0B1220" opacity="0.92" data-j23-miti-bg="1"/>${mitiP.svg}`;
    const noteStr = '线路走向为示意';
    const noteP = placeTxt(noteStr, 'sans', 24, C.dim, 'font-weight="500" text-anchor="start"', { left: 66, cy: 829 });
    const noteRectW = Math.ceil(noteP.m.w + 32);
    out += `<rect x="50" y="806" width="${noteRectW}" height="44" rx="6" fill="#0B1220" opacity="0.88" data-j23-note-bg="1"/>${noteP.svg}`;

    out += finishOverlay();
    return out;
  }

  /* ---------------- J25 China Standard Map Drop 2 (GS(2023)2767 standard vector base map) ---------------- */
  function sceneJ25(t) {
    const M = window.J25_STD_MAP;
    const mp = M.fit_main;
    const geoAlbers = (lon, lat) => {
      const lon0 = mp.lon0, p1 = mp.lat1 * Math.PI / 180, p2 = mp.lat2 * Math.PI / 180, p = lat * Math.PI / 180;
      const l0 = lon0 * Math.PI / 180, l = lon * Math.PI / 180;
      const n = 0.5 * (Math.sin(p1) + Math.sin(p2));
      const Cc = Math.cos(p1) * Math.cos(p1) + 2 * n * Math.sin(p1);
      const rho = Math.sqrt(Cc - 2 * n * Math.sin(p)) / n;
      const theta = n * (l - l0);
      const rho0 = Math.sqrt(Cc) / n;
      return [rho * Math.sin(theta) * 1000, -(rho0 - rho * Math.cos(theta)) * 1000];
    };
    const toNewSvg = (lon, lat) => {
      const ab = geoAlbers(lon, lat);
      const th = mp.theta_deg * Math.PI / 180, cc = Math.cos(th), ss = Math.sin(th);
      return [mp.s * (cc * ab[0] - ss * ab[1]) + mp.tx, mp.s * (ss * ab[0] + cc * ab[1]) + mp.ty];
    };

    const mapH = 700;
    const cxMap = 930;
    const topY = 58;
    const mb = M.main_land_svg_bbox;
    const kM = mapH / (mb[3] - mb[1]);
    const txM = cxMap - (mb[0] + (mb[2] - mb[0]) / 2) * kM;
    const tyM = topY - mb[1] * kM;
    const toS = (lon, lat) => {
      const p = toNewSvg(lon, lat);
      return [p[0] * kM + txM, p[1] * kM + tyM];
    };
    const kMStr = kM.toFixed(6), txMStr = txM.toFixed(3), tyMStr = tyM.toFixed(3);

    const insetX = 1584, insetY = 514, insetW = 228, insetH = 314;

    const waveP = easeOut((t - 93.410) / 1.05);
    const lightP = easeInOut((t - 93.50) / 0.95);
    const cardP = easeInOut((t - 95.536) / 0.55);

    let out = baseBg(true);
    out += `<ellipse cx="${cxMap}" cy="${topY + mapH * 0.48}" rx="640" ry="500" fill="url(#goldBloom)" opacity="${(0.45 + 0.25 * lightP).toFixed(3)}"/>`;

    out += `<g opacity="0.28">`;
    for (let lon = 80; lon <= 130; lon += 10) {
      const [x] = toS(lon, 35);
      out += `<line x1="${x.toFixed(1)}" y1="52" x2="${x.toFixed(1)}" y2="790" stroke="#142038" stroke-width="1.2"/>`;
    }
    for (let lat = 20; lat <= 50; lat += 10) {
      const [, y] = toS(105, lat);
      out += `<line x1="450" y1="${y.toFixed(1)}" x2="1450" y2="${y.toFixed(1)}" stroke="#142038" stroke-width="1.2"/>`;
    }
    out += `</g>`;

    out += `<clipPath id="j25StdMainClip"><rect x="0" y="20" width="1500" height="820"/></clipPath>`;
    out += `<g clip-path="url(#j25StdMainClip)" data-j25-std-main-map="1">`;
    out += `<g transform="matrix(${kMStr} 0 0 ${kMStr} ${txMStr} ${tyMStr})">`;
    out += M.main_land_ds.map(d => `<path d="${d}" fill="#1A263B" stroke="none" class="ns" data-j25-land-fill="1"/>`).join('');
    out += `<path d="${M.tw_d}" fill="#1A263B" fill-opacity="1" stroke="#D9AE62" stroke-width="1.45" vector-effect="non-scaling-stroke" class="ns" stroke-linejoin="round" data-j25-tw-fill="1" data-j25-tw-gold-stroke="1"/>`;
    out += `<g data-j25-std-buffers="1">${M.layers.main_buf.join('')}</g>`;
    out += `<g data-j25-std-dash-bevel="1">${M.layers.main_dash_bevel.join('')}</g>`;
    out += `<g data-j25-std-coast="1">${M.layers.main_coast.join('')}</g>`;
    out += `<g data-j25-std-prov="1" opacity="${(0.35 + 0.65 * waveP).toFixed(3)}">${M.layers.main_prov.join('')}</g>`;
    out += `<g data-j25-std-undisputed="1">${M.layers.main_undisputed.join('')}</g>`;
    out += `<g data-j25-std-nat="1">${M.layers.main_nat.join('')}</g>`;
    out += `<g data-j25-std-dash-face="1" data-j25-main-dash-face="1">${M.layers.main_dash_face.join('')}</g>`;
    out += `</g>`;
    out += `</g>`;

    const dt = t - 93.410;
    if (dt >= 0 && dt < 1.4) {
      const pr = easeOut(dt / 1.3);
      out += `<circle cx="${cxMap}" cy="${topY + mapH * 0.48}" r="${(pr * 760).toFixed(1)}" fill="none" stroke="#FFF6E5" stroke-width="${(4 * (1 - pr)).toFixed(2)}" opacity="${(0.55 * (1 - pr)).toFixed(3)}"/>`;
    }

    const cities = [
      [116.4, 39.9], [117.2, 39.1], [114.5, 38.0], [112.5, 37.9], [113.6, 34.7], [115.8, 36.4],
      [117.0, 36.7], [120.4, 36.1], [119.3, 36.7], [118.8, 32.1], [120.3, 33.4], [121.5, 31.2],
      [120.6, 31.3], [120.2, 30.3], [121.6, 29.9], [117.4, 31.8], [118.8, 31.0], [115.9, 28.7],
      [114.3, 30.6], [112.9, 28.2], [113.0, 28.6], [114.9, 28.0], [113.3, 23.1],
      [114.1, 22.5], [113.1, 21.9], [113.3, 22.3], [112.5, 23.0], [116.7, 23.3], [118.1, 24.5],
      [119.3, 26.1], [114.3, 24.8], [104.1, 30.7], [106.5, 29.6], [104.7, 29.3], [106.3, 30.8],
      [103.8, 29.6], [108.9, 34.3], [111.3, 30.7], [112.2, 31.0], [110.0, 31.2], [109.0, 32.6],
      [123.4, 41.8], [121.6, 38.9], [122.2, 40.9], [125.3, 43.9], [126.6, 45.8], [126.5, 45.0],
      [119.6, 25.9], [110.3, 20.0], [108.3, 22.8], [110.4, 21.2], [102.8, 25.0], [106.7, 26.6],
      [105.3, 27.3], [109.6, 18.3], [103.8, 36.1], [101.8, 36.6], [106.3, 38.5], [111.7, 40.8],
      [87.6, 43.8], [94.0, 40.4], [95.4, 40.1], [98.5, 39.7], [100.5, 38.9], [109.0, 37.6],
      [121.5, 25.0], [121.6, 24.0], [120.2, 22.6], [120.7, 23.5], [116.1, 38.0], [118.0, 35.1],
      [116.3, 39.0], [119.0, 34.6], [121.0, 32.0], [118.3, 33.9], [117.8, 33.0], [119.4, 35.4]
    ];
    out += `<g data-cn-load-glow="1">`;
    [[116.5, 39.2, 118, 88], [120.7, 31.4, 126, 86], [113.3, 22.9, 108, 78]].forEach(([lo, la, rx, ry]) => {
      const [gx, gy] = toS(lo, la);
      out += `<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#mapWhiteGlow)" opacity="${(0.22 * lightP).toFixed(3)}"/>`;
    });
    out += `</g>`;

    let seed = 42;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const clusters = [[116.4, 39.5, 22, 2.0], [120.8, 31.5, 34, 1.6], [113.3, 23.2, 28, 1.3], [106.0, 30.2, 14, 1.5], [114.0, 30.6, 12, 1.6], [113.5, 34.4, 12, 1.5], [121.2, 24.8, 4, 0.5]];
    clusters.forEach(([clon, clat, cnt, spread]) => {
      for (let i = 0; i < cnt; i++) {
        cities.push([clon + (rnd() - 0.5) * spread * 2, clat + (rnd() - 0.5) * spread * 1.6]);
      }
    });

    out += `<g filter="url(#glowSoft)">`;
    cities.forEach(([lon, lat], idx) => {
      const thresh = idx / cities.length;
      if (lightP < thresh * 0.85) return;
      const [x, y] = toS(lon, lat);
      const r = (idx < 15 ? 3.8 : 2.8);
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.5).toFixed(1)}" fill="#FFF6E5" opacity="${(0.12 * lightP).toFixed(3)}"/>`;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#FFF6E5" opacity="${(0.9 * lightP).toFixed(3)}"/>`;
    });
    out += `</g>`;

    const [twx, twy] = toS(119.95, 23.60);
    out += placeTxt('台湾', 'sans', 24, C.ps, 'font-weight="700" opacity="0.96" data-j25-taiwan-label="1" style="paint-order:stroke;stroke:#0B1220;stroke-width:5px;stroke-linejoin:round;"', { cx: twx, cy: twy }).svg;

    const [dydx, dydy] = toS(123.47, 25.74);
    out += `<filter id="j25DiaoyuSoftGlow" x="-350%" y="-350%" width="800%" height="800%" filterUnits="objectBoundingBox"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    out += `<circle cx="${dydx.toFixed(1)}" cy="${dydy.toFixed(1)}" r="14" fill="url(#mapGoldGlow)" opacity="${(0.85 * lightP).toFixed(3)}"/>`;
    out += `<circle cx="${dydx.toFixed(1)}" cy="${dydy.toFixed(1)}" r="5" fill="#D9AE62" opacity="${(0.3 + 0.7 * lightP).toFixed(3)}" filter="url(#j25DiaoyuSoftGlow)" data-j25-diaoyu-dot="1"/>`;
    out += `<polyline points="${(dydx + 10).toFixed(1)},${(dydy - 8).toFixed(1)} ${(dydx + 64).toFixed(1)},${(dydy - 56).toFixed(1)} ${(dydx + 86).toFixed(1)},${(dydy - 56).toFixed(1)}" fill="none" stroke="#D9AE62" stroke-width="2" stroke-linejoin="round" opacity="0.92" data-j25-diaoyu-leader="1"/>`;
    out += `<rect x="${(dydx + 82).toFixed(1)}" y="${(dydy - 79).toFixed(1)}" width="96" height="42" rx="6" fill="#0B1220" opacity="0.92" data-j25-diaoyu-box="1"/>`;
    out += txt(dydx + 130, dydy - 50, '钓鱼岛', 'sans', 24, C.ps, 'font-weight="700" data-j25-diaoyu-label="1"');

    out += scsInset({ insetPos: [insetX, insetY], insetW, insetH, borderSw: 1.8, borderOp: 0.75, clipId: 'j25StdScsClip', landFill: '#1A263B', groupExtra: 'data-j25-std-scs="1"' });

    const plaqueRich = (x, y, w, h, numPart, unitPart, sub) => {
      const rise = easeInOut(cardP);
      const yy = y + (1 - rise) * 56;
      return `<g opacity="${rise.toFixed(3)}">
        <rect x="${x}" y="${yy + 10}" width="${w}" height="${h}" rx="16" fill="#000" opacity="0.45"/>
        <rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="16" fill="url(#goldCard)" stroke="#D9AE62" stroke-width="3" filter="url(#glowStrong)"/>
        <rect x="${x + 16}" y="${yy + 12}" width="${w - 32}" height="2" fill="#D9AE62" opacity="0.4"/>
        <text x="${x + w / 2}" y="${yy + 80}" text-anchor="middle" font-size="64" font-weight="700" fill="#D9AE62" class="sans" filter="url(#glowSoft)"><tspan class="mono" font-size="64" letter-spacing="-1">${esc(numPart)}</tspan><tspan dx="8" font-size="42" font-family="Noto Sans SC">${esc(unitPart)}</tspan></text>
        ${txt(x + w / 2, yy + 148, sub, 'sans', 28, C.text, 'font-weight="700" letter-spacing="1"')}
      </g>`;
    };
    out += plaqueRich(66, 478, 386, 176, '42', '项', '国网特高压工程');
    out += plaqueRich(1464, 98, 392, 176, '3.7', '亿千瓦', '跨区跨省输电能力');
    out += txt(960, 840, '截至2025年底 · 全国电网综合口径', 'sans', 24, C.dim, 'font-weight="500" letter-spacing="1"');
    out += placeTxt('审图号：GS(2023)2767号', 'sans', 24, C.ps, 'font-weight="500" text-anchor="start" data-j25-gs-label="1"', { left: 66, cy: 812 }).svg;

    out += finishOverlay();
    return out;
  }

  /* ---------------- V5 deterministic math measurement & layout (Scheme B + SVG metrics) ---------------- */
  let _mSvg = null, _mCtx = null;
  const _measCache = new Map();
  const _mathCache = new Map();
  const _txtPlaceCache = new Map();

  function _ensureMeasure() {
    if (!_mSvg) {
      _mSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      _mSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      _mSvg.setAttribute('width', '1920');
      _mSvg.setAttribute('height', '1080');
      _mSvg.setAttribute('style', 'position:fixed;left:-20000px;top:0;width:1920px;height:1080px;visibility:hidden;pointer-events:none;overflow:visible;');
      document.body.appendChild(_mSvg);
      const c = document.createElement('canvas');
      c.width = 1024; c.height = 256;
      _mCtx = c.getContext('2d');
    }
    if (!_mCtx) _mCtx = document.createElement('canvas').getContext('2d');
  }

  function clearMeasureCache() {
    _measCache.clear();
    _mathCache.clear();
    _txtPlaceCache.clear();
  }

  function measureMarkup(markup) {
    _ensureMeasure();
    let m = _measCache.get(markup);
    if (m) return m;
    _mSvg.innerHTML = markup;
    const el = _mSvg.firstElementChild;
    const b = el.getBBox();
    const r = el.getBoundingClientRect();
    m = { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height, w: b.width, h: b.height, rw: r.width, rh: r.height };
    _mSvg.innerHTML = '';
    _measCache.set(markup, m);
    return m;
  }

  function measureTxt(str, cls, size, fill, extra) {
    return measureMarkup(txt(0, 0, str, cls, size, fill || '#FFFFFF', extra || ''));
  }

  // Place plain txt by measured getBBox offsets so the placed DOM box hits requested edges/center exactly.
  // pos: {x, left, right, cx, top, bottom, cy} (x defaults to left/center per anchor if given, or 0)
  function placeTxt(str, cls, size, fill, extra, pos) {
    extra = extra || '';
    const m0 = measureTxt(str, cls, size, fill, extra);
    const mAnchor = extra.match(/text-anchor="(start|middle|end)"/);
    const anchor = mAnchor ? mAnchor[1] : 'middle';
    let x = pos.x !== undefined ? pos.x : (pos.cx !== undefined ? pos.cx : 0);
    if (pos.left !== undefined) {
      x = pos.left - m0.x0;
    } else if (pos.right !== undefined) {
      x = pos.right - m0.x1;
    } else if (pos.cx !== undefined) {
      x = pos.cx - (m0.x0 + m0.x1) / 2;
    } else if (pos.x !== undefined) {
      if (anchor === 'start') x = pos.x - m0.x0;
      else if (anchor === 'end') x = pos.x - m0.x1;
      else x = pos.x - (m0.x0 + m0.x1) / 2;
    }
    let y = pos.y !== undefined ? pos.y : 0;
    if (pos.top !== undefined) y = pos.top - m0.y0;
    else if (pos.bottom !== undefined) y = pos.bottom - m0.y1;
    else if (pos.cy !== undefined) y = pos.cy - (m0.y0 + m0.y1) / 2;
    const xr = +x.toFixed(1), yr = +y.toFixed(1);
    const svg = txt(xr, yr, str, cls, size, fill, extra);
    const m = measureMarkup(svg);
    return { svg, m, x: xr, y: yr };
  }

  const MATH_FONTS = {
    var: { fam: 'EB Garamond', style: 'italic', weight: 700 },
    mat: { fam: 'EB Garamond', style: 'italic', weight: 700 },
    label: { fam: 'Noto Sans SC', style: 'normal', weight: 700 },
    func: { fam: 'Noto Sans SC', style: 'normal', weight: 500 },
    op: { fam: 'Noto Sans SC', style: 'normal', weight: 600 },
    num: { fam: 'JetBrains Mono', style: 'normal', weight: 500 },
    sub: { fam: 'Noto Sans SC', style: 'normal', weight: 700 }
  };

  function _mathTokenSpec(tok, size, opts) {
    const role = tok.role || 'var';
    const base = MATH_FONTS[role] || MATH_FONTS.var;
    const isDigitSub = role === 'sub' && /^[0-9.,]+$/.test(tok.t);
    const fam = role === 'sub' ? (isDigitSub ? 'JetBrains Mono' : 'Noto Sans SC') : base.fam;
    const weight = tok.weight || (role === 'sub' ? (isDigitSub ? 500 : (opts.subWeight || 700)) : base.weight);
    const style = tok.style || base.style;
    const fs = role === 'sub'
      ? Math.max(opts.minSubSize || 20, +(size * (opts.subRatio || 0.72)).toFixed(1))
      : size;
    return { role, fam, style, weight, fs };
  }

  function _canvasFont(spec) {
    return (spec.style === 'italic' ? 'italic ' : '') + spec.weight + ' ' + spec.fs + 'px "' + spec.fam + '"';
  }

  function measureMath(tokens, opts = {}) {
    const size = opts.size || 28;
    if (size < 24) throw new Error('Math base font size must be >= 24, got ' + size);
    const fill = opts.fill || C.ps;
    const cacheObj = { tokens, size, fill, weight: opts.weight || 0, subRatio: opts.subRatio || 0.72, minSubSize: opts.minSubSize || 20, subDy: opts.subDy || 0, subLead: opts.subLead || 0, dotGap: opts.dotGap === undefined ? 7 : opts.dotGap, dotR: opts.dotR || 0, textExtra: opts.textExtra || '', dotExtraAttr: opts.dotExtraAttr || '' };
    const key = JSON.stringify(cacheObj);
    let hit = _mathCache.get(key);
    if (hit) return hit;

    _ensureMeasure();
    const subDy = opts.subDy !== undefined ? opts.subDy : +(size * 0.2).toFixed(2);
    const subLead = opts.subLead !== undefined ? opts.subLead : +(size * 0.03).toFixed(2);
    const dotR = opts.dotR || Math.max(2.8, +(size * 0.08).toFixed(2));
    const dotGap = opts.dotGap === undefined ? 7 : opts.dotGap;

    let xCur = 0;
    const spans = [];
    const dots = [];
    tokens.forEach(tok => {
      const spec = _mathTokenSpec(tok, size, opts);
      if (spec.role === 'sub') xCur += subLead;
      _mCtx.font = _canvasFont(spec);
      const mt = _mCtx.measureText(tok.t);
      const adv = mt.width;
      const yBase = spec.role === 'sub' ? subDy : 0;
      spans.push(`<tspan x="${xCur.toFixed(3)}" y="${yBase.toFixed(3)}" font-family="${spec.fam}" font-size="${spec.fs}" font-style="${spec.style}" font-weight="${spec.weight}" text-anchor="start" data-role="${spec.role}">${esc(tok.t)}</tspan>`);
      if (tok.dot) {
        const cx = xCur + (-mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight) / 2;
        const cy = yBase - (mt.actualBoundingBoxAscent || fs * 0.72) - dotGap - dotR;
        dots.push({ cx, cy, r: dotR });
      }
      xCur += adv;
    });

    const fam0 = 'Noto Sans SC';
    const tExtra = opts.textExtra || '';
    const textSvg = `<text x="0.0" y="0.0" font-family="${fam0}" font-size="${size}" fill="${fill}" text-anchor="start" ${tExtra}>${spans.join('')}</text>`;
    let dotsSvg = '';
    const dotAttr = opts.dotExtraAttr ? ' ' + opts.dotExtraAttr : '';
    dots.forEach(d => {
      dotsSvg += `<circle cx="${d.cx.toFixed(2)}" cy="${d.cy.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${fill}" data-math-dot="1"${dotAttr}/>`;
    });
    const innerMarkup = `<g>${textSvg}${dotsSvg}</g>`;
    const b = measureMarkup(innerMarkup);
    const relBox = { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, w: b.w, h: b.h };
    hit = {
      innerMarkup, relBox, width: xCur, advanceW: xCur,
      ascent: -relBox.y0, descent: relBox.y1, dotCount: dots.length
    };
    _mathCache.set(key, hit);
    return hit;
  }

  // drawMathExpr: measures first, then emits deterministic SVG <g data-math-formula="1">.
  // (x, y) is base-token origin (baseline); opts.anchor 'start'|'middle'|'end' positions group bbox horizontally around x.
  function drawMathExpr(tokens, x, y, opts = {}) {
    const tm = measureMath(tokens, opts);
    const anchor = opts.anchor || 'start';
    let gx = x;
    if (anchor === 'middle') gx = x - tm.relBox.w / 2 - tm.relBox.x0;
    else if (anchor === 'end') gx = x - tm.relBox.x1;
    const gyr = +y.toFixed(2), gxr = +gx.toFixed(2);
    const attrs = opts.attrs || '';
    const svg = `<g transform="translate(${gxr.toFixed(2)} ${gyr.toFixed(2)})" data-math-formula="1" ${attrs}>${tm.innerMarkup}</g>`;
    const bbox = { x0: gxr + tm.relBox.x0, y0: gyr + tm.relBox.y0, x1: gxr + tm.relBox.x1, y1: gyr + tm.relBox.y1, width: tm.relBox.w, height: tm.relBox.h };
    return { svg, width: tm.width, ascent: tm.ascent, descent: tm.descent, bbox, relBox: tm.relBox, origin: { x: gxr, y: gyr }, dotCount: tm.dotCount };
  }

  // mathAtBox: position formula group by desired screen/parent bbox edges or center (pos keys: left,right,top,bottom,cx,cy).
  function mathAtBox(tokens, pos, opts = {}) {
    const tm = measureMath(tokens, opts);
    let gx = pos.gx !== undefined ? pos.gx : 0, gy = pos.gy !== undefined ? pos.gy : 0;
    if (pos.left !== undefined) gx = pos.left - tm.relBox.x0;
    else if (pos.right !== undefined) gx = pos.right - tm.relBox.x1;
    else if (pos.cx !== undefined) gx = pos.cx - (tm.relBox.x0 + tm.relBox.w / 2);
    if (pos.top !== undefined) gy = pos.top - tm.relBox.y0;
    else if (pos.bottom !== undefined) gy = pos.bottom - tm.relBox.y1;
    else if (pos.cy !== undefined) gy = pos.cy - (tm.relBox.y0 + tm.relBox.h / 2);
    const o = Object.assign({}, opts, { anchor: 'start' });
    return drawMathExpr(tokens, gx, gy, o);
  }

  // Pure Canvas 2D math drawer (same token rules & measureText measurement), for Canvas consumers and QC cross-checks.
  function drawMathExprCanvas(ctx, tokens, x, y, opts = {}) {
    const size = opts.size || 28;
    if (size < 24) throw new Error('Math base font size must be >= 24');
    const fill = opts.fill || '#D9AE62';
    const subDy = opts.subDy !== undefined ? opts.subDy : +(size * 0.2).toFixed(2);
    const subLead = opts.subLead !== undefined ? opts.subLead : +(size * 0.03).toFixed(2);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = fill;
    let xCur = x;
    let maxAsc = 0, maxDesc = 0;
    const drawn = [];
    tokens.forEach(tok => {
      const spec = _mathTokenSpec(tok, size, opts);
      if (spec.role === 'sub') xCur += subLead;
      ctx.font = _canvasFont(spec);
      const mt = ctx.measureText(tok.t);
      const yb = y + (spec.role === 'sub' ? subDy : 0);
      ctx.fillText(tok.t, xCur, yb);
      const asc = (mt.actualBoundingBoxAscent || spec.fs * 0.8) + (spec.role === 'sub' ? subDy : 0);
      const desc = (mt.actualBoundingBoxDescent || spec.fs * 0.2) + (spec.role === 'sub' ? subDy : 0);
      maxAsc = Math.max(maxAsc, asc); maxDesc = Math.max(maxDesc, desc);
      if (tok.dot) {
        const dr = opts.dotR || Math.max(2.8, +(size * 0.08).toFixed(2));
        const dg = opts.dotGap === undefined ? 7 : opts.dotGap;
        const inkCx = (-mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight) / 2;
        ctx.beginPath();
        ctx.arc(xCur + inkCx, yb - (mt.actualBoundingBoxAscent || spec.fs * 0.72) - dg - dr, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      drawn.push({ x0: xCur, x1: xCur + mt.width });
      xCur += mt.width;
    });
    ctx.restore();
    const width = xCur - x, ascent = maxAsc, descent = maxDesc;
    return { width, ascent, descent, bbox: { x0: x, y0: y - ascent, x1: x + width, y1: y + descent, width, height: ascent + descent } };
  }

  // Mixed Chinese/Latin label with explicit upright/italic runs and role-tagged tspans.
  function measureRuns(runs, size, cls, fill, extra) {
    const mk = _runsText(0, 0, runs, size, cls, fill, extra);
    return measureMarkup(mk);
  }
  function _runsText(x, y, runs, size, cls, fill, extra) {
    extra = extra || '';
    const m = extra.match(/text-anchor="(start|middle|end)"/);
    const anchor = m ? m[1] : 'middle';
    const clean = extra.replace(/text-anchor="(start|middle|end)"/g, '').replace(/font-weight="[^"]*"/g, '').trim();
    const spans = runs.map(r => {
      const fam = r.fam || (r.italic ? 'EB Garamond' : (r.mono ? 'JetBrains Mono' : 'Noto Sans SC'));
      const style = r.italic ? 'italic' : 'normal';
      const w = r.weight || (r.italic ? 700 : 700);
      const clsT = r.cls || (r.italic ? 'en-it' : '');
      return `<tspan${clsT ? ` class="${clsT}"` : ''} font-family="${fam}" font-style="${style}" font-weight="${w}" font-size="${r.size || size}" data-role="${r.role || 'label'}">${esc(r.t)}</tspan>`;
    }).join('');
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" class="${cls}" fill="${fill}" text-anchor="${anchor}" font-weight="700" ${clean}>${spans}</text>`;
  }
  function placeRuns(runs, size, cls, fill, extra, pos) {
    const m0 = measureRuns(runs, size, cls, fill, extra);
    let x = pos.x !== undefined ? pos.x : (pos.cx !== undefined ? pos.cx : 0);
    if (pos.left !== undefined) x = pos.left - m0.x0;
    else if (pos.right !== undefined) x = pos.right - m0.x1;
    else if (pos.cx !== undefined) x = pos.cx - (m0.x0 + m0.x1) / 2;
    let y = pos.y !== undefined ? pos.y : 0;
    if (pos.top !== undefined) y = pos.top - m0.y0;
    else if (pos.bottom !== undefined) y = pos.bottom - m0.y1;
    else if (pos.cy !== undefined) y = pos.cy - (m0.y0 + m0.y1) / 2;
    const xr = +x.toFixed(1), yr = +y.toFixed(1);
    const svg = _runsText(xr, yr, runs, size, cls, fill, extra);
    return { svg, m: measureMarkup(svg), x: xr, y: yr };
  }

  /* ---------------- Shared components for all shot modules ---------------- */
  function rr(x, y, w, h, fill, stroke = 'none', sw = 0, rx = 12, extra = '') {
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
  }
  function ln(x1, y1, x2, y2, stroke, sw = 2, extra = '') {
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
  }
  function circ(cx, cy, r, fill, stroke = 'none', sw = 0, extra = '') {
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
  }
  function panel(x, y, w, h, accent = C.ps, extra = '') {
    return rr(x, y, w, h, '#0B1322', '#253954', 2, 18, `opacity="0.96" ${extra}`) +
      rr(x + 2, y + 2, w - 4, 6, accent, 'none', 0, 3, 'opacity="0.85"');
  }
  function pathsG(paths, fill, stroke, sw, extra = '') {
    return paths.map(d => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" class="ns" stroke-linejoin="round" ${extra}/>`).join('');
  }
  function scrSymbol(x, y, col, scale = 1, opts = {}) {
    // GB/T 4728.5 / IEC 60617 thyristor symbol. Local main axis = x: A left (-x) -> K right (+x).
    const angle = opts.angle || 0;
    const gto = !!opts.gto;
    const s = scale || 1;
    const minPx = opts.minPx || 2.2;
    const swLead = Math.max(3.8, minPx / s);
    const swTri = Math.max(3.8, minPx / s);
    const swBar = Math.max(4.4, (minPx + 0.35) / s);
    const swGate = Math.max(3.3, Math.max(1.9, minPx - 0.2) / s);
    const cap = 'stroke-linecap="butt"';
    let g = `<g class="scr-sym" data-sym="scr" data-angle="${angle}" data-gto="${gto ? 1 : 0}" transform="translate(${Number(x).toFixed(2)} ${Number(y).toFixed(2)}) rotate(${angle}) scale(${s})">`;
    g += `<line class="scr-a-lead" x1="-44" y1="0" x2="-14" y2="0" stroke="${col}" stroke-width="${swLead.toFixed(2)}" ${cap}/>`;
    g += `<polygon class="scr-tri" points="-14,-20 -14,20 14,0" fill="none" stroke="${col}" stroke-width="${swTri.toFixed(2)}" stroke-linejoin="round"/>`;
    g += `<line class="scr-k-bar" x1="14" y1="-23" x2="14" y2="23" stroke="${col}" stroke-width="${swBar.toFixed(2)}" ${cap}/>`;
    g += `<line class="scr-k-lead" x1="14" y1="0" x2="44" y2="0" stroke="${col}" stroke-width="${swLead.toFixed(2)}" ${cap}/>`;
    const gatePts = gto ? '14,6 25,22 48,22' : '14,6 25,22 41,22';
    g += `<polyline class="scr-gate" points="${gatePts}" fill="none" stroke="${col}" stroke-width="${swGate.toFixed(2)}" ${cap} stroke-linejoin="round"/>`;
    if (gto) {
      g += `<polygon class="scr-gto-ar1" points="22,22 31,16.4 31,27.6" fill="${col}"/>`;
      g += `<polygon class="scr-gto-ar2" points="49,22 40,16.4 40,27.6" fill="${col}"/>`;
    }
    g += `</g>`;
    return g;
  }

  function chip(cx, cy, w, h, str, col = C.text, border = C.ps, bg = '#0B1220', size = 26, cls = 'sans') {
    return rr(cx - w / 2, cy - h / 2, w, h, bg, border, 1.8, 8) +
      txt(cx, cy + size * 0.34, str, cls, size, col, 'font-weight="700"');
  }

  // Frequency dial helper: r_needle = const, readout & warning outside ring & sweep disk on a measured layout
  const _dialPlaceCache = new Map();
  function _rectsOverlap(a, b) {
    return Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0;
  }
  function _expandRect(r, p) {
    return { x0: r.x0 - p, y0: r.y0 - p, x1: r.x1 + p, y1: r.y1 + p };
  }
  function _minDistCenterToBox(cx, cy, b) {
    const dx = Math.max(b.x0 - cx, 0, cx - b.x1), dy = Math.max(b.y0 - cy, 0, cy - b.y1);
    return Math.hypot(dx, dy);
  }
  function _insideBounds(b, bd) {
    return b.x0 >= bd[0] && b.x1 <= bd[2] && b.y0 >= bd[1] && b.y1 <= bd[3];
  }

  function freqDial(cx, cy, r, freq, color, subLabel, opts = {}) {
    const vmin = 49.40, vmax = 50.20;
    const aOf = f => (-210 + clamp((f - vmin) / (vmax - vmin)) * 240) * Math.PI / 180 - Math.PI / 2;
    const arc = (a0, a1, rad) => {
      const x0 = cx + rad * Math.cos(a0), y0 = cy + rad * Math.sin(a0);
      const x1 = cx + rad * Math.cos(a1), y1 = cy + rad * Math.sin(a1);
      return `M${x0.toFixed(1)},${y0.toFixed(1)} A${rad},${rad} 0 ${(a1 - a0) > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
    };
    const mode = opts.readoutPos || 'outside';
    const showWarn = !!opts.warn;
    const readSize = opts.readSize || 56;
    const readStr = freq.toFixed(2) + ' Hz';
    const warnStr = '49.60 Hz 警戒';
    const readExtra = 'font-weight="700" filter="url(#glowSoft)" data-freq-readout="1" data-freq-lbl="read"';
    const warnExtra = 'font-weight="700" data-freq-warn-lbl="1" data-freq-lbl="warn"';
    const subExtra = 'font-weight="700" data-freq-sublbl="1" data-freq-lbl="sub"';

    let roPos = null, waPos = null, waDot = null, subPos = null;
    if (mode === 'inside') {
      let chosenY = cy + r * 0.62;
      for (const rratio of [0.40, 0.38, 0.42, 0.36, 0.44, 0.46, 0.34, 0.48, 0.52]) {
        const candBase = cy + r * rratio;
        const candSvg = txt(cx, candBase, readStr, 'mono', readSize, color, readExtra);
        const mm = measureMarkup(candSvg);
        const rbB = { x0: mm.x0, y0: mm.y0, x1: mm.x1, y1: mm.y1 };
        const dPB = (px, py) => Math.hypot(Math.max(rbB.x0 - px, 0, px - rbB.x1), Math.max(rbB.y0 - py, 0, py - rbB.y1));
        let dArc = 1e9;
        const a0 = aOf(49.6), a1 = aOf(50.1);
        for (let k = 0; k <= 120; k++) {
          const ak = a0 + (a1 - a0) * k / 120;
          dArc = Math.min(dArc, dPB(cx + (r - 20) * Math.cos(ak), cy + (r - 20) * Math.sin(ak)));
        }
        let dN = 1e9;
        const na0 = aOf(freq);
        for (let k = 0; k <= 40; k++) {
          const dd = (r - 58) * k / 40;
          dN = Math.min(dN, dPB(cx + dd * Math.cos(na0), cy + dd * Math.sin(na0)));
        }
        if (dArc >= 10 && dN >= 14) { chosenY = candBase; break; }
      }
      roPos = { x: cx, y: chosenY };
      if (subLabel) subPos = { x: cx, y: cy + r + 56 };
    } else {
      const pKey = JSON.stringify([cx, cy, r, readSize, readStr, subLabel || '', showWarn, opts.bounds || null, opts.forbidden || null, opts.forbidGap, opts.readoutAngles || null]);
      let pl = _dialPlaceCache.get(pKey);
      if (!pl) {
        const mRo = measureMarkup(txt(0, 0, readStr, 'mono', readSize, '#FFFFFF', readExtra));
        const mWa = measureMarkup(txt(0, 0, warnStr, 'sans', 24, '#FFFFFF', warnExtra));
        const mSub = subLabel ? measureMarkup(txt(0, 0, subLabel, 'sans', 26, '#FFFFFF', subExtra)) : null;
        const bounds = opts.bounds || [cx - 860, cy - 440, cx + 860, cy + 350];
        const forbidGap = opts.forbidGap !== undefined ? opts.forbidGap : 14;
        const forb = (opts.forbidden || []).map(fr => _expandRect(fr, forbidGap));
        const angles = opts.readoutAngles || [0, -6, 6, -12, 12, -20, 20];
        const rClearBase = r + 32;

        const okRead = box => _minDistCenterToBox(cx, cy, box) >= rClearBase && _insideBounds(box, bounds) && !forb.some(f => _rectsOverlap(box, f));
        let roBox = null, roA = null;
        outerRo:
        for (const angDeg of angles) {
          const ar = angDeg * Math.PI / 180, ca = Math.cos(ar), sa = Math.sin(ar);
          for (let d = r + 10; d <= r * 2.8; d += 1.5) {
            const px = cx + d * ca, py = cy + d * sa;
            const ax = +(px - (mRo.x0 + mRo.x1) / 2).toFixed(1), ay = +(py - (mRo.y0 + mRo.y1) / 2).toFixed(1);
            const b = { x0: ax + mRo.x0, x1: ax + mRo.x1, y0: ay + mRo.y0, y1: ay + mRo.y1 };
            if (okRead(b)) { roBox = b; roA = { x: ax, y: ay }; break outerRo; }
          }
        }
        if (!roBox) throw new Error('freqDial readout outside placement failed for r=' + r);

        let waA = null, waBox = null, waUnion = null, waDotP = null;
        if (showWarn) {
          const cands = [];
          const wHalf = (mWa.x1 - mWa.x0) / 2;
          const gx0 = Math.max(bounds[0] - mWa.x0 + 2, cx - r * 1.6), gx1 = Math.min(bounds[2] - mWa.x1 - 2, cx + r * 2.4);
          const gy0 = Math.max(bounds[1] - mWa.y0 + 2, cy - r * 1.6), gy1 = Math.min(bounds[3] - mWa.y1 - 2, cy + r * 2.4);
          const prefX = (roBox.x0 + roBox.x1) / 2, prefY = roBox.y1 + 26 + (mWa.y1 - mWa.y0) / 2;
          let idx = 0;
          for (let ax = gx0; ax <= gx1; ax += 8) {
            for (let ay = gy0; ay <= gy1; ay += 8) {
              const axr = +ax.toFixed(1), ayr = +ay.toFixed(1);
              const tb = { x0: axr + mWa.x0, x1: axr + mWa.x1, y0: ayr + mWa.y0, y1: ayr + mWa.y1 };
              const midY = (tb.y0 + tb.y1) / 2;
              const dcx = tb.x0 - 15, dcy = midY;
              const ub = { x0: Math.min(tb.x0, dcx - 7), x1: tb.x1, y0: Math.min(tb.y0, dcy - 7), y1: Math.max(tb.y1, dcy + 7) };
              if (!_insideBounds(ub, bounds)) { idx++; continue; }
              if (_minDistCenterToBox(cx, cy, ub) < rClearBase) { idx++; continue; }
              if (forb.some(f => _rectsOverlap(ub, f))) { idx++; continue; }
              if (_rectsOverlap(_expandRect(roBox, 18), ub)) { idx++; continue; }
              const bcx = (ub.x0 + ub.x1) / 2, bcy = (ub.y0 + ub.y1) / 2;
              const ang = Math.atan2(bcy - cy, bcx - cx) * 180 / Math.PI;
              const inUnswept = ang > -58 && ang < 58;
              const dist2 = (bcx - prefX) * (bcx - prefX) + (bcy - prefY) * (bcy - prefY);
              cands.push({ score: (inUnswept ? 0 : 1e8) + dist2, idx, ax: axr, ay: ayr, tb, ub, dcx, dcy });
              idx++;
            }
          }
          cands.sort((a, b) => a.score - b.score || a.idx - b.idx);
          if (!cands.length) throw new Error('freqDial warn outside placement failed for r=' + r);
          const best = cands[0];
          waA = { x: best.ax, y: best.ay }; waBox = best.tb; waUnion = best.ub; waDotP = { x: best.dcx, y: best.dcy };
        }

        if (mSub) {
          const sCands = [];
          const prefX = cx, prefTop = cy + rClearBase + 8;
          let idx = 0;
          for (let px = cx - 160; px <= cx + 160; px += 8) {
            for (let top = cy + rClearBase; top <= cy + r * 1.9; top += 4) {
              const ax = +(px - (mSub.x0 + mSub.x1) / 2).toFixed(1), ay = +(top - mSub.y0).toFixed(1);
              const sb = { x0: ax + mSub.x0, x1: ax + mSub.x1, y0: ay + mSub.y0, y1: ay + mSub.y1 };
              if (!_insideBounds(sb, bounds)) { idx++; continue; }
              if (_minDistCenterToBox(cx, cy, sb) < rClearBase) { idx++; continue; }
              if (forb.some(f => _rectsOverlap(sb, f))) { idx++; continue; }
              if (roBox && _rectsOverlap(_expandRect(roBox, 12), sb)) { idx++; continue; }
              if (waUnion && _rectsOverlap(_expandRect(waUnion, 12), sb)) { idx++; continue; }
              const d2 = (px - prefX) * (px - prefX) + (top - prefTop) * (top - prefTop);
              sCands.push({ score: d2, idx, ax, ay, sb });
              idx++;
            }
          }
          sCands.sort((a, b) => a.score - b.score || a.idx - b.idx);
          if (!sCands.length) throw new Error('freqDial subLabel placement failed for r=' + r);
          subPos = { x: sCands[0].ax, y: sCands[0].ay };
        }
        pl = { roPos: roA, waPos: waA, waDot: waDotP, subPos };
        _dialPlaceCache.set(pKey, pl);
      }
      roPos = pl.roPos; waPos = pl.waPos; waDot = pl.waDot; subPos = pl.subPos;
    }

    let g = `<g data-freq-dial="1" data-freq-value="${freq.toFixed(6)}" data-freq-r="${r}" data-readout-mode="${mode}">`;
    g += circ(cx, cy, r + 14, '#0A1220', C.ps, 3.5, 'data-freq-bezel="1"');
    g += circ(cx, cy, r - 2, 'none', '#263750', 1.5);
    g += `<path d="${arc(aOf(49.6), aOf(50.1), r - 20)}" fill="none" stroke="${C.ps}" stroke-width="6" opacity="0.75" stroke-linecap="round" data-freq-gold-arc="1"/>`;
    if (opts.dangerArc !== false) {
      g += `<path d="${arc(aOf(49.4), aOf(49.6), r - 20)}" fill="none" stroke="${C.fault}" stroke-width="6" opacity="${showWarn ? 1 : 0.85}" stroke-dasharray="${showWarn ? '6 6' : 'none'}" stroke-linecap="round" data-freq-danger-arc="1"/>`;
    }
    for (let i = 0; i <= 20; i++) {
      const f = vmin + (i / 20) * (vmax - vmin);
      const a = aOf(f);
      const r1 = r - 34, r2 = r - (i % 5 === 0 ? 50 : 42);
      g += ln(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), cx + r2 * Math.cos(a), cy + r2 * Math.sin(a), i % 5 === 0 ? C.ps : '#5D6E88', i % 5 === 0 ? 2.5 : 1.5);
    }
    // Constant-length needle: radius locked at r - 58, only angle theta(f) changes.
    const nLen = r - 58;
    const na = aOf(freq);
    const nx = cx + nLen * Math.cos(na), ny = cy + nLen * Math.sin(na);
    g += `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${nx.toFixed(2)}" y2="${ny.toFixed(2)}" stroke="${color}" stroke-width="7" stroke-linecap="round" filter="url(#glowSoft)" data-freq-needle="1" data-nlen="${nLen.toFixed(2)}"/>`;
    g += circ(cx, cy, 13, color, '#0A1220', 4);

    // Labels painted last on top z-order, all outside ring / arcs for outside mode.
    g += txt(roPos.x, roPos.y, readStr, 'mono', readSize, color, readExtra);
    if (showWarn && waPos && waDot) {
      g += circ(waDot.x, waDot.y, 6, C.fault, C.fusion, 1.8, 'data-freq-warn-dot="1"');
      g += txt(waPos.x, waPos.y, warnStr, 'sans', 24, C.fault, warnExtra);
    }
    if (subPos) {
      g += txt(subPos.x, subPos.y, subLabel, 'sans', 26, opts.subColor || C.text, subExtra);
    }
    g += `</g>`;
    return g;
  }

  // Unified South China Sea inset component (GS(2023)2767 official geometry + fitted neighboring coastlines) for J25/J26/J27/J35.
  // 9 official inset dash faces emitted as 9 single-subpath <path data-scs-dash-segment> elements; main map draws only 1 Taiwan-east dash.
  function scsInset(opts = {}) {
    const M = window.J25_STD_MAP;
    const insetX = (opts.insetPos || [1596, 532])[0], insetY = (opts.insetPos || [1596, 532])[1];
    const insetW = opts.insetW || 216, insetH = opts.insetH || 268;
    const clipId = opts.clipId || 'chinaScsClip';
    const landFill = opts.landFill || '#1A263B';
    const sv = M.scs_view;
    const vx0 = insetX + 5, vy0 = insetY + 5, vx1 = insetX + insetW - 5, vy1 = insetY + insetH - 50;
    const vpW = vx1 - vx0, vpH = vy1 - vy0;
    const ik = vpH / sv.src_h;
    const itx = (vx0 + vx1) / 2 - sv.src_cx * ik, ity = (vy0 + vy1) / 2 - sv.src_cy * ik;

    let s = `<g data-scs-inset="1" data-scs-gs-standard="1" data-scs-land-fill="${landFill}" ${opts.groupExtra || ''}>`;
    s += rr(insetX, insetY, insetW, insetH, '#0A1322', C.ps, opts.borderSw || 1.6, 8, `stroke-opacity="${opts.borderOp !== undefined ? opts.borderOp : 0.6}" data-scs-frame="1"`);
    s += `<clipPath id="${clipId}"><rect x="${vx0}" y="${vy0}" width="${vpW}" height="${vpH}" data-scs-clip-rect="1"/></clipPath>`;
    s += `<g clip-path="url(#${clipId})" data-scs-map-viewport="${vx0},${vy0},${vpW},${vpH}">`;
    s += `<g transform="matrix(${ik.toFixed(6)} 0 0 ${ik.toFixed(6)} ${itx.toFixed(3)} ${ity.toFixed(3)})" data-scs-proj-transform="1">`;
    s += `<g data-scs-land-group="1" data-scs-gs-land="1">` + M.inset_land_fill_ds_v7.map(d => `<path d="${d}" fill="${landFill}" stroke="none" fill-rule="evenodd" data-scs-land-fill="1"/>`).join('') + `</g>`;
    s += `<g data-scs-foreign-coast="1">` + M.inset_foreign_coast_ds.map(d => `<path d="${d}" fill="none" stroke="#D9AE62" stroke-width="1.25" stroke-opacity="0.9" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" data-scs-foreign-coast-line="1"/>`).join('') + `</g>`;
    s += `<g data-scs-inset-prov="1">${M.layers.inset_prov.join('')}</g>`;
    s += `<g data-scs-land-border-group="1" data-inset-nat="1">${M.layers.inset_nat.join('')}</g>`;
    s += `<g data-scs-land-border-join="1"><path d="${M.inset_land_border_join_d}" fill="none" stroke="#D9AE62" stroke-width="1.35" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" data-j25-layer="inset-land-border"/></g>`;
    s += `<g data-scs-inset-coast="1" data-inset-coast="1">${M.layers.inset_coast.join('')}</g>`;
    s += `<g data-scs-island-dots="1">` + M.inset_island_dot_ds.map(d => `<path d="${d}" fill="#D9AE62" fill-opacity="0.55" stroke="none" data-scs-island-dot="1"/>`).join('') + `</g>`;
    s += `<g data-scs-dash-faces="1" data-scs-dash-segments="1" data-j25-inset-dash-face="1">${M.layers.inset_dash_face.join('')}</g>`;
    s += `</g></g>`;
    s += placeTxt('南海诸岛', 'sans', 24, C.ps, 'font-weight="700" text-anchor="middle" data-scs-title="1"', { cx: insetX + insetW / 2, cy: insetY + insetH - 23 }).svg;
    s += `</g>`;
    return s;
  }


  // China full-territory base map helper (MAP-6 / MAP-7 shared identical projection & boundaries)
  function chinaBase(opts = {}) {
    const D = window.MAPDATA;
    const bbox = D.cn_main_bbox;
    const mapH = opts.mapH || 560;
    const k = mapH / bbox[3];
    const cxMap = opts.cx || 940;
    const topY = opts.topY || 230;
    const tx = cxMap - (bbox[0] + bbox[2] / 2) * k;
    const ty = topY - bbox[1] * k;
    const toS = (lon, lat) => {
      const [x, y] = albers(lon, lat);
      return [x * k + tx, y * k + ty];
    };
    const fillCol = opts.fill || '#1A263B';
    const strokeOp = opts.strokeOp !== undefined ? opts.strokeOp : 0.85;
    let svg = `<g opacity="${opts.opacity !== undefined ? opts.opacity : 1}">`;
    svg += `<ellipse cx="${cxMap}" cy="${topY + mapH * 0.48}" rx="${mapH * 0.85}" ry="${mapH * 0.62}" fill="url(#goldBloom)" opacity="0.35"/>`;
    // Optional west/north energy glow overlay (for J26)
    if (opts.energyGlow) {
      const hubs = [[87.5, 43.5, 1.0], [95.5, 40.5, 0.8], [111.5, 41.0, 0.9], [108.5, 39.0, 0.85], [106.0, 36.0, 0.65], [117.0, 42.5, 0.6]];
      hubs.forEach(([lon, lat, w]) => {
        const [gx, gy] = toS(lon, lat);
        svg += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(95 * w * mapH / 600).toFixed(1)}" fill="url(#goldBloom)" opacity="${(0.9 * opts.energyGlow).toFixed(3)}"/>`;
      });
    }
    svg += `<g transform="matrix(${k} 0 0 ${k} ${tx} ${ty})">`;
    svg += D.cn_main_provinces.map(d => `<path d="${d}" fill="${fillCol}" stroke="#6B5A37" stroke-width="1" class="ns"/>`).join('');
    svg += D.cn_main_provinces.map(d => `<path d="${d}" fill="none" stroke="#D9AE62" stroke-opacity="${(0.26 * strokeOp).toFixed(3)}" stroke-width="1" class="ns"/>`).join('');
    svg += `<path d="${D.cn_taiwan}" fill="#332C1D" fill-opacity="0.9"/>`;
    svg += `<path d="${D.cn_main_outline}" fill="none" stroke="#D9AE62" stroke-width="2.6" stroke-opacity="${strokeOp}" class="ns" stroke-linejoin="round" filter="url(#glowSoft)"/>`;
    svg += `</g>`;

    // SCS inset: GS(2023)2767 standard inset shared by J26/J27/J35 via chinaBase (J25 uses inline GS map+inset)
    if (opts.inset !== false) {
      svg += scsInset({
        insetPos: opts.insetPos || [1596, 532],
        insetW: opts.insetW || 216,
        insetH: opts.insetH || 268,
        borderSw: 1.6,
        borderOp: 0.6,
        clipId: 'chinaScsClip',
        landFill: fillCol
      });
    }
    // Official GS Taiwan-east dash segment (source idx 6 points verbatim) on main map east of Taiwan -> 1 (main) + 9 (inset) = 10-dash complete system
    const twed = window.J25_STD_MAP && window.J25_STD_MAP.chinaBase_tw_east;
    if (twed) {
      const q0 = toS(twed.lon, twed.lat), q1 = toS(twed.lon, twed.lat + 1.0);
      const sk = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / twed.src_px_per_deg_lat;
      svg += `<g transform="translate(${(q0[0] - 6.5).toFixed(3)},${q0[1].toFixed(3)}) scale(${sk.toFixed(6)}) translate(${(-twed.src_cx).toFixed(3)},${(-twed.src_cy).toFixed(3)})" data-china-base-tw-east-transform="1" data-main-tw-east-group="1"><path d="${twed.path_d}" fill="#D9AE62" fill-opacity="0.88" fill-rule="evenodd" stroke="none" data-china-base-tw-east-dash="1" data-main-dash-segment="1"/></g>`;
    }

    // Diaoyu tiny gold dot on map (exact coords, no extra label needed in busy shots)
    const [dx, dy] = toS(123.92, 25.74);
    svg += circ(dx, dy, 3.2, C.ps);
    svg += `</g>`;
    return { svg, toS, k, tx, ty };
  }

  // Generic regional equirectangular mapper for extra_maps datasets
  function regionalMapper(bbGeo, ref, box) {
    // bbGeo = [lonMin, latMin, lonMax, latMax]
    const cosR = Math.cos(ref[1] * Math.PI / 180) * 1000;
    const proj = (lon, lat) => [(lon - ref[0]) * cosR, -(lat - ref[1]) * 1000];
    const cMin = proj(bbGeo[0], bbGeo[3]), cMax = proj(bbGeo[2], bbGeo[1]);
    const pw = cMax[0] - cMin[0], ph = cMax[1] - cMin[1];
    const k = Math.min(box[2] / pw, box[3] / ph);
    const cxS = box[0] + box[2] / 2, cyS = box[1] + box[3] / 2;
    const cxP = (cMin[0] + cMax[0]) / 2, cyP = (cMin[1] + cMax[1]) / 2;
    const tx = cxS - cxP * k, ty = cyS - cyP * k;
    return {
      k, tx, ty,
      toS: (lon, lat) => {
        const [x, y] = proj(lon, lat);
        return [x * k + tx, y * k + ty];
      },
      groupOpen: `<g transform="matrix(${k} 0 0 ${k} ${tx} ${ty})">`,
      groupClose: `</g>`
    };
  }

  function subAt(t) {
    const subsAll = window.SUBS_DATA || [];
    const s = subsAll.find(x => t >= x.t0 - 1e-6 && t < x.t1) || subsAll.find(x => t >= x.t0 - 0.001 && t <= x.t1 + 0.001);
    if (!s) return '';
    const fadeIn = (s.id === 'S25' || s.id === 'S31B') ? 1 : clamp((t - s.t0) / 0.22);
    const fadeOut = s.id === 'S31' ? 1 : clamp((s.t1 - t) / 0.22);
    const op = fadeIn * fadeOut;
    return `<g class="subtitle-group" opacity="${op.toFixed(3)}">
      <ellipse cx="960" cy="952" rx="730" ry="66" fill="#05080F" opacity="0.58"/>
      <line x1="380" y1="948" x2="430" y2="948" stroke="#D9AE62" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      <line x1="1490" y1="948" x2="1540" y2="948" stroke="#D9AE62" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      ${txt(960, 950, s.zh, 'sans sub-zh', 46, C.text, 'font-weight="700" letter-spacing="2" style="paint-order:stroke;stroke:#05080F;stroke-width:7px;stroke-linejoin:round;"')}
      ${txt(960, 1000, s.en, 'en-it sub-en', 26, C.dim, 'font-weight="500" letter-spacing="0.6"')}
    </g>`;
  }

  window.SHOTS = window.SHOTS || {};
  Object.assign(window.SHOTS, { J06: sceneJ06, J10: sceneJ10, J23: sceneJ23, J25: sceneJ25 });

  window.ENG = {
    C, clamp, lerp, easeInOut, easeOut, albers, jpProj, esc, txt, text,
    baseBg, finishOverlay, defs, rr, ln, circ, panel, pathsG, chip,
    freqDial, chinaBase, scsInset, regionalMapper, subAt, scrSymbol,
    measureMarkup, measureTxt, placeTxt, measureMath, drawMathExpr, mathAtBox, measureRuns, placeRuns, drawMathExprCanvas, clearMeasureCache
  };

  window.renderScene = function (shotId, t) {
    const svg = document.getElementById('stage');
    // Pure black music vacuum gaps: zero text, zero icons, exact #05070E
    if ((t >= 16.626 && t < 16.8873) || (t >= 93.172 && t < 93.4100)) {
      svg.innerHTML = `<rect width="1920" height="1080" fill="#05070E"/>`;
      return true;
    }
    const fn = window.SHOTS[shotId];
    const body = fn ? fn(t) : `<rect width="1920" height="1080" fill="#070A14"/>` + txt(960, 520, shotId + ' 未实现', 'sans', 48, '#FFFFFF');
    svg.innerHTML = defs() + body + subAt(t);
    return true;
  };
  window.READY = false;
})();

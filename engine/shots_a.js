/* shots_a.js — J01–J05, J07–J09, J11–J22 */
(function () {
  const E = window.ENG;
  const { C, clamp, lerp, easeInOut, easeOut, albers, txt, baseBg, finishOverlay, rr, ln, circ, panel, pathsG, chip, freqDial, chinaBase, regionalMapper, drawMathExpr, mathAtBox, measureMath, measureTxt, placeTxt, placeRuns, measureRuns } = E;
  window.SHOTS = window.SHOTS || {};
  const S = window.SHOTS;

  const BAR = 2.125632, BEAT = 0.531408, SIX = 0.132852;
  const B = m => m === 1 ? 0 : -0.1178 + BAR * (m - 1);
  const ROLL_P = [0, 1, 2, 4, 5, 6, 8, 10, 12, 13, 14];

  // Rich text mixing JetBrains Mono numbers and Noto Sans SC Chinese
  function rich(x, y, parts, size = 28, fill = C.text, extra = '') {
    let curShift = 0;
    const spans = parts.map(p => {
      const target = p.sub ? +(size * 0.21).toFixed(2) : 0;
      const dy = target - curShift;
      curShift = target;
      const fs = p.sub ? +(size * 0.72).toFixed(1) : size;
      const dyAttr = Math.abs(dy) > 1e-6 ? ` dy="${dy.toFixed(2)}"` : '';
      const clsAttr = p.m ? ' class="mono" font-family="JetBrains Mono"' : '';
      return `<tspan${clsAttr} font-size="${fs}"${dyAttr}>${E.esc(p.t)}</tspan>`;
    }).join('');
    const m = extra.match(/text-anchor="(start|middle|end)"/);
    const anchor = m ? m[1] : 'middle';
    const clean = extra.replace(/text-anchor="(start|middle|end)"/g, '').trim();
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" class="sans" fill="${fill}" text-anchor="${anchor}" font-weight="700" ${clean}>${spans}</text>`;
  }

  function arrowHead(x1, y1, x2, y2, col, sw = 6, headL = 22) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const bx = x2 - headL * Math.cos(ang), by = y2 - headL * Math.sin(ang);
    const px = 10 * Math.sin(ang), py = -10 * Math.cos(ang);
    return ln(x1, y1, bx, by, col, sw, 'stroke-linecap="round"') +
      `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px * 1.4).toFixed(1)},${(by + py * 1.4).toFixed(1)} ${(bx - px * 1.4).toFixed(1)},${(by - py * 1.4).toFixed(1)}" fill="${col}"/>`;
  }

  function mixColor(hexA, hexB, u) {
    u = clamp(u);
    const pa = parseInt(hexA.slice(1), 16), pb = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, u));
    const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, u));
    const b = Math.round(lerp(pa & 255, pb & 255, u));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
  }

  function scrSymbol(x, y, col, scale = 1, opts = {}) {
    return window.ENG.scrSymbol(x, y, col, scale, opts);
  }

  /* ---------------- J01 冷开场频率表 ---------------- */
  S.J01 = function (t) {
    const f = 49.97 - 0.41 * (t / 2.0078);
    const sc = 1.0 + 0.06 * easeInOut(t / 2.0078);
    const below = f < 49.60;
    const col = below ? C.fault : C.ps;
    let out = baseBg(true);
    out += `<ellipse cx="960" cy="490" rx="520" ry="460" fill="url(#goldBloom)" opacity="${below ? 0.2 : 0.65}"/>`;
    if (below) out += `<ellipse cx="960" cy="490" rx="500" ry="440" fill="#FF3B5C" opacity="${(0.05 + 0.04 * Math.sin(t * 40)).toFixed(3)}"/>`;
    out += `<g transform="translate(960 480) scale(${sc.toFixed(4)})">`;
    out += freqDial(0, 0, 250, f, col, below ? '跌破 49.60 Hz 警戒线' : '故障前基线 49.97 Hz', { warn: true, readSize: 64, readoutPos: 'outside', subColor: below ? C.fault : C.text, bounds: [-860, -440, 860, 355] });
    out += `</g>`;
    out += finishOverlay();
    return out;
  };

  /* ---------------- J02 抛出悬念：电过几关 ---------------- */
  S.J02 = function (t) {
    const u = t - 2.0078;
    const p1 = easeOut(u / 0.8), p2 = easeOut((u - 0.5) / 0.8), p3 = easeOut((u - 1.0) / 0.8);
    let out = baseBg(true);
    // HUD mini frequency meter top-left
    out += rr(56, 48, 230, 236, '#0B1322', C.fault, 2, 14, 'opacity="0.96"');
    out += txt(171, 86, '频率异常', 'sans', 24, C.dim, 'font-weight="700"');
    out += `<g data-qc-fg="j02-mini-gauge">`;
    out += `<path d="M127,168 A44,44 0 0 1 215,168" fill="none" stroke="${C.fault}" stroke-width="6" stroke-linecap="round"/>`;
    [180, 225, 270, 315, 360].forEach(deg => {
      const a = deg * Math.PI / 180;
      out += ln(171 + 36 * Math.cos(a), 168 + 36 * Math.sin(a), 171 + 44 * Math.cos(a), 168 + 44 * Math.sin(a), C.fusion, 2, 'opacity="0.7"');
    });
    out += ln(127, 168, 215, 168, '#5A2A3A', 2);
    const nAng = 212 * Math.PI / 180;
    out += ln(171, 168, 171 + 31 * Math.cos(nAng), 168 + 31 * Math.sin(nAng), C.fault, 5, 'stroke-linecap="round"');
    out += circ(171, 168, 8, C.fault, '#0A1220', 3);
    out += `</g>`;
    out += txt(171, 238, '49.56 Hz', 'mono', 30, C.fault, 'font-weight="700"');

    const yChain = 390;
    // Connection lines behind icons
    out += `<line x1="460" y1="${yChain}" x2="1460" y2="${yChain}" stroke="#2A3D5C" stroke-width="8" stroke-linecap="round"/>`;
    out += `<line x1="460" y1="${yChain}" x2="${460 + 1000 * p1}" y2="${yChain}" stroke="${C.ps}" stroke-width="5" stroke-linecap="round" filter="url(#glowSoft)"/>`;

    // Hydro dam (left, x~340)
    out += `<g transform="translate(340 ${yChain})" opacity="${p1}">`;
    out += `<path d="M-110,110 L-58,-80 L58,-80 L110,110 Z" fill="#475569" stroke="#8A9BB0" stroke-width="2.5"/>`;
    out += `<path d="M-30,-70 Q0,30 30,110" fill="none" stroke="#7FA8C9" stroke-width="4" opacity="0.6"/>`;
    out += `<rect x="-46" y="-118" width="92" height="36" rx="6" fill="#2C3E58" stroke="#7FA8C9" stroke-width="2"/>`;
    // water waves
    for (let k = 0; k < 3; k++) out += `<path d="M-170,${118 + k * 16} Q-150,${110 + k * 16} -130,${118 + k * 16} T-90,${118 + k * 16}" fill="none" stroke="#5D8CB8" stroke-width="3" opacity="0.7"/>`;
    out += txt(0, 196, '水电站', 'sans', 30, C.text, 'font-weight="700"');
    out += `</g>`;

    // Converter station (middle, x~960)
    out += `<g transform="translate(960 ${yChain})" opacity="${p2}">`;
    out += rr(-95, -75, 190, 185, '#122034', C.pe, 2.5, 12);
    out += scrSymbol(0, 12, C.pe, 1.25);
    for (let k = -1; k <= 1; k++) out += `<rect x="${k * 52 - 14}" y="-104" width="28" height="28" rx="4" fill="#2A3B52" stroke="${C.pe}" stroke-width="1.6"/>`;
    out += txt(0, 156, '换流站', 'sans', 30, C.pe, 'font-weight="700"');
    out += `</g>`;

    // City skyline (right, x~1520)
    out += `<g transform="translate(1520 ${yChain})" opacity="${p3}">`;
    const blds = [[-125, -90, 50, 200], [-65, -150, 56, 260], [1, -190, 60, 300], [72, -120, 52, 230], [132, -70, 44, 180]];
    blds.forEach(([bx, by, bw, bh], bi) => {
      out += rr(bx, by, bw, bh, '#1A263B', '#43587A', 1.8, 3);
      for (let r = 0; r < Math.floor(bh / 30) - 1; r++) {
        for (let c = 0; c < 2; c++) {
          out += rr(bx + 10 + c * 22, by + 16 + r * 30, 12, 14, C.fusion, 'none', 0, 1, `opacity="${(0.55 + 0.4 * ((r + c + bi) % 2)).toFixed(2)}"`);
        }
      }
    });
    out += txt(10, 196, '城市用电', 'sans', 30, C.fusion, 'font-weight="700"');
    out += `</g>`;

    // Three colored preview probes dropping below chain
    const probes = [
      { x: 600, col: C.ps, p: easeOut((u - 1.4) / 0.7) },
      { x: 960, col: C.pe, p: easeOut((u - 1.65) / 0.7) },
      { x: 1320, col: C.uhv, p: easeOut((u - 1.9) / 0.7) }
    ];
    probes.forEach(pr => {
      const yEnd = lerp(470, 730, pr.p);
      out += `<line x1="${pr.x}" y1="470" x2="${pr.x}" y2="${yEnd}" stroke="${pr.col}" stroke-width="5" stroke-linecap="round" filter="url(#glowSoft)"/>`;
      out += circ(pr.x, yEnd, 12, pr.col, C.fusion, 3);
    });
    out += finishOverlay();
    return out;
  };

  /* ---------------- Book drawing helper for J03 / J04 ---------------- */
  function drawBook(cx, cy, w, h, col, title, iconType, tilt = 0, openAng = 0) {
    // 3D thick book: left spine + front cover polygon with slight perspective skew
    const x0 = cx - w / 2, y0 = cy - h / 2;
    let g = `<g transform="rotate(${tilt.toFixed(2)} ${cx} ${cy})" data-book-group="1">`;
    // page block (right side thickness)
    g += `<polygon points="${x0 + w},${y0 + 8} ${x0 + w + 22},${y0 - 2} ${x0 + w + 22},${y0 + h - 4} ${x0 + w},${y0 + h}" fill="#D8D2C2" opacity="0.85"/>`;
    // spine (left)
    g += `<polygon points="${x0 - 22},${y0 - 4} ${x0},${y0} ${x0},${y0 + h} ${x0 - 22},${y0 + h - 4}" fill="${col}" opacity="0.75"/>`;
    // front cover
    g += rr(x0, y0, w, h, '#0E1424', col, 3.5, 8, `filter="url(#glowSoft)"`);
    g += rr(x0 + 12, y0 + 12, w - 24, h - 24, 'none', col, 1.2, 5, 'opacity="0.35"');
    // icon area
    const iy = y0 + h * 0.34;
    if (iconType === 'phasor') {
      g += circ(cx, iy, 58, 'none', col, 2.5);
      for (let a = 0; a < 360; a += 45) {
        const r1 = a * Math.PI / 180;
        g += ln(cx, iy, cx + 52 * Math.cos(r1), iy + 52 * Math.sin(r1), col, 1, 'opacity="0.25"');
      }
      g += arrowHead(cx, iy, cx + 46, iy - 36, col, 5, 18);
    } else if (iconType === 'thyristor') {
      g += scrSymbol(cx, iy, col, 1.05);
      g += `<path d="M${cx - 55},${iy + 66} L${cx - 32},${iy + 66} L${cx - 32},${iy + 50} L${cx - 6},${iy + 50} L${cx - 6},${iy + 66} L${cx + 56},${iy + 66}" fill="none" stroke="${col}" stroke-width="3"/>`;
    } else {
      // UHV tower
      g += `<path d="M${cx - 44},${iy + 62} L${cx - 14},${iy - 58} L${cx + 14},${iy - 58} L${cx + 44},${iy + 62}" fill="none" stroke="${col}" stroke-width="4"/>`;
      g += ln(cx - 60, iy - 34, cx + 60, iy - 34, col, 4);
      g += ln(cx - 48, iy - 4, cx + 48, iy - 4, col, 4);
      g += ln(cx - 34, iy + 26, cx + 34, iy + 26, col, 4);
      for (let yy = iy - 24; yy < iy + 12; yy += 9) g += circ(cx - 56, yy, 2.5, col) + circ(cx + 56, yy, 2.5, col);
    }
    g += txt(cx, y0 + h - 62, title, 'sans', 36, C.fusion, 'font-weight="700" letter-spacing="2"');
    g += `</g>`;
    return g;
  }

  function glassWall(x, y, h, crackLevel) {
    let g = `<rect x="${x - 14}" y="${y}" width="28" height="${h}" rx="4" fill="#9AA7BD" fill-opacity="0.12" stroke="#9AA7BD" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="10 8"/>`;
    if (crackLevel > 0) {
      const p = crackLevel;
      g += `<polyline points="${x},${y + h * 0.15} ${x - 18},${y + h * 0.30} ${x + 12},${y + h * 0.45} ${x - 10},${y + h * 0.62} ${x + 16},${y + h * 0.78}" fill="none" stroke="${C.ps}" stroke-width="4" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - p)}" filter="url(#glowSoft)"/>`;
    }
    return g;
  }

  /* ---------------- J03 三张课程铭牌隔河相望 ---------------- */
  S.J03 = function (t) {
    const u = t - 6.2591;
    let out = baseBg(true);
    out += txt(960, 132, '三本教材 · 三道边界', 'sans', 34, C.dim, 'font-weight="700" letter-spacing="6"');
    const books = [
      { cx: 420, col: C.ps, title: '电力系统分析', icon: 'phasor', delay: 0.0 },
      { cx: 960, col: C.pe, title: '电力电子技术', icon: 'thyristor', delay: 0.5 },
      { cx: 1500, col: C.uhv, title: '特高压技术', icon: 'tower', delay: 1.0 }
    ];
    books.forEach(b => {
      const p = easeOut((u - b.delay) / 0.65);
      const op = clamp((u - b.delay) / 0.35);
      if (op <= 0.001) return;
      const tremble = Math.sin(t * 26 + b.cx) * 2.2 * clamp((u - 1.4) / 1.0);
      const cy = lerp(590, 520, p) + tremble;
      const tilt = (1 - p) * -5;
      out += `<g opacity="${op.toFixed(3)}">` + drawBook(b.cx, cy, 360, 440, b.col, b.title, b.icon, tilt) + `</g>`;
    });
    out += glassWall(690, 270, 480, 0);
    out += glassWall(1230, 270, 480, 0);
    out += finishOverlay();
    return out;
  };

  /* ---------------- J04 抽高频蓄力：边界裂开 ---------------- */
  S.J04 = function (t) {
    const stamps = [
      { text: '稳定失守', time: B(6), x: 690, y: 340 },
      { text: '谐波与换相', time: B(6) + 2 * BEAT, x: 1230, y: 340 },
      { text: '长距离与电压', time: B(7), x: 960, y: 794 }
    ];
    let shake = 0;
    stamps.forEach(s => {
      const dt = t - s.time;
      if (dt >= 0) shake += 4.5 * Math.exp(-7 * dt) * Math.sin(45 * dt);
    });
    const lean = easeInOut((t - 11.5) / 2.5);
    let out = `<g transform="translate(${shake.toFixed(2)} ${(shake * 0.6).toFixed(2)})">`;
    out += baseBg(true);
    out += `<rect width="1920" height="1080" fill="#02050B" opacity="0.2"/>`;

    const books = [
      { cx: 420 - 40 * lean, col: C.ps, title: '电力系统分析', icon: 'phasor', tilt: -lean * 7 },
      { cx: 960, col: C.pe, title: '电力电子技术', icon: 'thyristor', tilt: 0 },
      { cx: 1500 + 40 * lean, col: C.uhv, title: '特高压技术', icon: 'tower', tilt: lean * 7 }
    ];
    books.forEach(b => { out += drawBook(b.cx, 520, 350, 430, b.col, b.title, b.icon, b.tilt); });

    const crack1 = easeOut((t - 10.3) / 0.5), crack2 = easeOut((t - 10.9) / 0.5);
    out += glassWall(690, 280, 470, crack1);
    out += glassWall(1230, 280, 470, crack2);

    stamps.forEach(s => {
      const dt = t - s.time;
      if (dt < 0) return;
      const slam = easeOut(dt / 0.16);
      const sc = lerp(1.45, 1.0, slam);
      // danger shockwave ring
      if (dt < 0.7) {
        const rp = easeOut(dt / 0.7);
        out += `<circle cx="${s.x}" cy="${s.y}" r="${(rp * 230).toFixed(1)}" fill="none" stroke="${C.fault}" stroke-width="${(4 * (1 - rp)).toFixed(2)}" opacity="${(0.8 * (1 - rp)).toFixed(3)}"/>`;
      }
      out += `<g transform="translate(${s.x} ${s.y}) scale(${sc.toFixed(3)}) rotate(-8)" opacity="${clamp(dt / 0.12).toFixed(3)}">`;
      out += rr(-176, -54, 352, 108, 'rgba(10,16,28,0.94)', C.ps, 4, 14, 'filter="url(#glowStrong)"');
      out += rr(-164, -43, 328, 86, 'none', C.ps, 1.5, 9);
      out += txt(0, 12, s.text, 'serif', 40, C.fusion, 'font-weight="900" letter-spacing="4"');
      out += `</g>`;
    });
    out += `</g>` + finishOverlay();
    return out;
  };

  /* ---------------- J05 三灾汇聚与真空黑场 ---------------- */
  S.J05 = function (t) {
    if (t >= 16.626) return `<rect width="1920" height="1080" fill="#05070E"/>`;
    const years = [
      { y: '1965', x0: 430, y0: 330, t0: 14.762 },
      { y: '1987', x0: 1490, y0: 360, t0: 15.293 },
      { y: '2015', x0: 960, y0: 710, t0: 15.824 }
    ];
    const pull = easeInOut((t - 15.45) / 1.15);
    let out = baseBg(true);
    out += `<rect width="1920" height="1080" fill="#020409" opacity="0.4"/>`;
    years.forEach(it => {
      if (t < it.t0) return;
      const dx0 = it.x0 - 960, dy0 = it.y0 - 480;
      const d0 = Math.hypot(dx0, dy0);
      const pr = pull * pull;
      const rad = lerp(d0, 56, pr);
      const x = 960 + (dx0 / d0) * rad, y = 480 + (dy0 / d0) * rad;
      const op = clamp((t - it.t0) / 0.14) * (1 - easeInOut((pull - 0.55) / 0.33));
      if (op <= 0.004) return;
      const fs = lerp(132, 46, pull);
      out += txt(x, y, it.y, 'mono', fs, '#ECEAF2', `font-weight="700" opacity="${op.toFixed(3)}" filter="url(#glowSoft)"`);
    });
    const coreP = clamp((t - 15.6) / 1.0);
    out += `<circle cx="960" cy="480" r="${lerp(20, 96, coreP).toFixed(1)}" fill="url(#whiteCore)" opacity="${(0.85 * coreP).toFixed(3)}"/>`;
    out += `<circle cx="960" cy="480" r="${lerp(6, 30, coreP).toFixed(1)}" fill="${C.ps}" opacity="${(0.9 * coreP).toFixed(3)}" filter="url(#glowStrong)"/>`;
    out += finishOverlay();
    return out;
  };
  /* ---------------- J07 交流相量与复数法 ---------------- */
  S.J07 = function (t) {
    const u = t - 21.1385;
    const theta = -0.8 + u * 2.15; // rad, drives BOTH phasor & sine
    const cx = 600, cy = 505, R = 225;
    const tipX = cx + R * Math.cos(theta), tipY = cy - R * Math.sin(theta);
    let out = baseBg(true);

    // Top-left DC vs AC mini comparison card (fades gently to stay background)
    const cardOp = 0.92 - 0.45 * clamp((u - 2.5) / 1.0);
    out += `<g opacity="${cardOp.toFixed(2)}">`;
    out += panel(64, 56, 380, 162, C.ps);
    out += txt(88, 104, '直流供电 vs 交流供电', 'sans', 26, C.text, 'text-anchor="start" font-weight="700"');
    out += `<line x1="92" y1="150" x2="230" y2="150" stroke="${C.dim}" stroke-width="3.5"/>`;
    out += `<path d="M92,186 Q112,158 132,186 T172,186 T212,186" fill="none" stroke="${C.ps}" stroke-width="3.5"/>`;
    out += txt(254, 158, '—', 'sans', 26, C.dim, 'text-anchor="start"');
    out += `<path d="M318,192 Q326,176 334,192 T350,192" fill="none" stroke="${C.ps}" stroke-width="3.5" stroke-linecap="round"/>`;
    out += `</g>`;

    // Left phasor circle
    out += txt(620, 146, '1893 · 斯坦梅茨相量', 'sans', 30, C.ps, 'font-weight="700"');
    out += txt(620, 188, 'C. P. Steinmetz · USA', 'sans', 24, C.dim, 'font-weight="500"');
    out += txt(620, 230, 'AC Phasor Method', 'sans', 24, C.pe, 'font-weight="500"');
    out += circ(cx, cy, R, 'rgba(14,22,38,0.85)', C.ps, 2.5, 'stroke-opacity="0.6" data-j07-circle="1"');
    for (let a = 0; a < 360; a += 30) {
      const r1 = a * Math.PI / 180;
      out += ln(cx + (R - 12) * Math.cos(r1), cy + (R - 12) * Math.sin(r1), cx + R * Math.cos(r1), cy + R * Math.sin(r1), C.ps, 2, 'opacity="0.6"');
    }
    out += ln(cx - R, cy, cx + R, cy, C.ps, 1.5, 'opacity="0.35"');
    out += ln(cx, cy - R, cx, cy + R, C.ps, 1.5, 'opacity="0.35"');
    // Angle arc theta: deterministic CCW polyline from 0 to thetaN in [0, 2pi), center (cx, cy), fixed radius rTheta
    const thetaN = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const thetaDeg = thetaN * 180 / Math.PI;
    const rTheta = 0.26 * R;
    const maxArcStep = 2 * Math.PI / 180;
    const nArcSeg = Math.max(1, Math.ceil(thetaN / maxArcStep - 1e-12));
    let arcD = '';
    for (let k = 0; k <= nArcSeg; k++) {
      const ak = (k === nArcSeg) ? thetaN : (thetaN * k / nArcSeg);
      const ax = cx + rTheta * Math.cos(ak), ay = cy - rTheta * Math.sin(ak);
      arcD += (k === 0 ? 'M' : 'L') + ax.toFixed(2) + ',' + ay.toFixed(2);
    }
    out += `<path d="${arcD}" fill="none" stroke="${C.fusion}" stroke-width="3" stroke-linecap="round" opacity="0.85" data-j07-theta-arc="1" data-theta-r="${rTheta}" data-theta-deg="${thetaDeg.toFixed(4)}"/>`;
    // Vector arrow
    out += arrowHead(cx, cy, tipX, tipY, C.ps, 9, 28);
    out += circ(tipX, tipY, 9, C.fusion, C.ps, 3, 'filter="url(#glowStrong)"');
    // Theta label on bisector theta/2, fades to hidden below 10 deg, full opacity at >= 15 deg
    const rThetaLbl = 165;
    const lbx = cx + rThetaLbl * Math.cos(thetaN / 2), lby = cy - rThetaLbl * Math.sin(thetaN / 2);
    const thetaLblOp = thetaDeg < 10 ? 0 : clamp((thetaDeg - 10) / 5);
    const thLblP = placeTxt('θ', 'en-it', 32, C.fusion, 'font-weight="700" data-j07-theta-label="1" style="paint-order:stroke;stroke:#0B1220;stroke-width:5px;stroke-linejoin:round;"', { cx: lbx, cy: lby });
    out += `<g opacity="${thetaLblOp.toFixed(3)}">${thLblP.svg}</g>`;
    const j07Tok = [{ t: 'V', role: 'var', dot: true }, { t: ' = ', role: 'op' }, { t: 'V', role: 'var' }, { t: '∠', role: 'op' }, { t: 'θ', role: 'var' }];
    const j07M = mathAtBox(j07Tok, { left: 498, top: (cy + R) + 26 }, { size: 44, fill: C.ps, dotGap: 9, dotR: 3.4, attrs: 'data-math-id="J07_formula"', textExtra: 'data-qc-phasor="1"', dotExtraAttr: 'data-qc-phasor-dot="1"' });
    out += j07M.svg;

    // Right coordinate paper & synchronized sine
    const sx0 = 1030, sx1 = 1800, sw = sx1 - sx0;
    out += rr(sx0 - 40, 196, sw + 70, 620, '#0B1322', '#2A3D5C', 2, 18, 'data-j07-sine-panel="1"');
    const j07vTok = [{ t: 'v', role: 'var' }, { t: '(', role: 'op' }, { t: 'ω', role: 'var' }, { t: 't', role: 'var' }, { t: ')', role: 'op' }];
    out += mathAtBox(j07vTok, { right: sx1, top: 210 }, { size: 32, fill: C.ps, attrs: 'data-math-id="J07_vwt" data-j07-vwt="1"' }).svg;
    for (let k = 0; k <= 8; k++) {
      const xx = lerp(sx0, sx1, k / 8);
      out += ln(xx, 280, xx, 730, '#162036', 1.5);
    }
    for (let k = 0; k <= 4; k++) {
      const yy = lerp(280, 730, k / 4);
      out += ln(sx0, yy, sx1, yy, yy === 505 ? '#2B405C' : '#162036', yy === 505 ? 2.5 : 1.5);
    }
    // Sine curve aligned so rightmost point equals current sin(theta)
    const spanRad = Math.PI * 3.0;
    let d = '';
    for (let i = 0; i <= 220; i++) {
      const xx = lerp(sx0, sx1, i / 220);
      const phase = theta - spanRad * (1 - i / 220);
      const yy = cy - R * Math.sin(phase);
      d += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${d}" fill="none" stroke="${C.ps}" stroke-width="5" filter="url(#glowSoft)"/>`;
    // Projection line from phasor tip to sine current point
    out += `<line x1="${tipX}" y1="${tipY}" x2="${sx1}" y2="${tipY}" stroke="${C.fusion}" stroke-width="2.5" stroke-dasharray="10 8" opacity="0.85"/>`;
    out += circ(sx1, tipY, 8, C.fusion, C.ps, 2);

    // Niagara corner tag (26px)
    out += txt(1030, 786, 'Adams Power Plant · Niagara Falls, NY', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += txt(1836, 850, '1895 · 美国 尼亚加拉瀑布水电工程 / Niagara Falls, USA', 'sans', 24, C.dim, 'text-anchor="end" font-weight="500"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J08 对称分量法 ---------------- */
  S.J08 = function (t) {
    const u = t - 25.3898;
    const theta = 0.45 + u * 2.1;
    const cols3 = ['#B8C0CC', '#DCE2EC', '#8A99AD'];
    let out = baseBg(true);
    out += txt(64, 80, '1918 · 福蒂斯丘对称分量法', 'sans', 26, C.ps, 'text-anchor="start" font-weight="700"');
    out += txt(64, 118, '(C. L. Fortescue, USA)', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += txt(1836, 100, '对称分量法', 'sans', 30, C.text, 'text-anchor="end" font-weight="700"');

    const rings = [
      { cx: 480, cy: 330, r: 128, label: '正序', en: 'Positive', sub: '三组对称 · 正转', mode: 'pos' },
      { cx: 960, cy: 330, r: 128, label: '负序', en: 'Negative', sub: '三组对称 · 反转', mode: 'neg' },
      { cx: 1440, cy: 330, r: 128, label: '零序', en: 'Zero', sub: '三组同向', mode: 'zero' }
    ];
    const mags = [1.0, 0.42, 0.32];
    const offsets = [0.0, 0.65, 0.15];

    rings.forEach((rg, ri) => {
      out += txt(rg.cx, rg.cy - rg.r - 86, rg.label, 'sans', 30, C.text, 'font-weight="700"');
      out += txt(rg.cx, rg.cy - rg.r - 48, rg.en, 'sans', 24, C.pe, 'font-weight="500"');
      out += txt(rg.cx, rg.cy - rg.r - 12, rg.sub, 'sans', 24, C.dim, 'font-weight="500"');
      out += circ(rg.cx, rg.cy, rg.r, '#0B1322', C.neutral, 2.2, 'opacity="0.95"');
      out += ln(rg.cx - rg.r, rg.cy, rg.cx + rg.r, rg.cy, C.neutral, 1, 'opacity="0.22"');
      out += ln(rg.cx, rg.cy - rg.r, rg.cx, rg.cy + rg.r, C.neutral, 1, 'opacity="0.22"');
      for (let k = 0; k < 3; k++) {
        let a;
        if (rg.mode === 'pos') a = theta + k * 2 * Math.PI / 3;
        else if (rg.mode === 'neg') a = -theta + 0.65 + k * 2 * Math.PI / 3;
        else a = 0.18 + Math.sin(t * 9) * 0.025;
        const L = rg.mode === 'zero' ? rg.r * (0.80 - k * 0.14) : rg.r * 0.76;
        const ex = rg.cx + L * Math.cos(a), ey = rg.cy + L * Math.sin(a);
        out += arrowHead(rg.cx, rg.cy, ex, ey, cols3[k], 5, 16);
        if (rg.mode === 'zero') {
          if (k === 0) out += txt(ex + 18, ey - 16, 'A=B=C', 'mono', 24, cols3[0], 'text-anchor="start" font-weight="500"');
        } else {
          out += txt(ex + 16 * Math.cos(a), ey + 18 * Math.sin(a) + 8, ['A', 'B', 'C'][k], 'mono', 24, cols3[k], 'font-weight="500"');
        }
      }
      // Connection line from ring to big synthesis ring
      out += `<line x1="${rg.cx}" y1="${rg.cy + rg.r + 12}" x2="640" y2="632" stroke="${C.neutral}" stroke-width="1.6" stroke-dasharray="6 8" opacity="0.4"/>`;
    });

    // Big synthesis ring bottom-left/center with tip-to-tail vector sum
    const scx = 640, scy = 654, sr = 154;
    out += txt(scx, 846, 'A 相分量首尾相接合成', 'sans', 28, C.ps, 'font-weight="700"');
    out += circ(scx, scy, sr, 'rgba(11,19,34,0.95)', C.ps, 3, 'filter="url(#glowSoft)"');
    // component angles & lengths for A phase: pos angle theta, neg angle (-theta+0.65), zero angle 0.15
    const a1 = theta, a2 = -theta + 0.65, a3 = 0.15;
    const L1 = sr * 0.62, L2 = sr * 0.28, L3 = sr * 0.20;
    const p0 = [scx, scy];
    const p1 = [p0[0] + L1 * Math.cos(a1), p0[1] + L1 * Math.sin(a1)];
    const p2 = [p1[0] + L2 * Math.cos(a2), p1[1] + L2 * Math.sin(a2)];
    const p3 = [p2[0] + L3 * Math.cos(a3), p2[1] + L3 * Math.sin(a3)];
    out += arrowHead(p0[0], p0[1], p1[0], p1[1], cols3[0], 4, 14);
    out += arrowHead(p1[0], p1[1], p2[0], p2[1], cols3[1], 4, 14);
    out += arrowHead(p2[0], p2[1], p3[0], p3[1], cols3[2], 4, 14);
    out += arrowHead(p0[0], p0[1], p3[0], p3[1], C.ps, 8, 24);
    out += circ(p3[0], p3[1], 6, C.fusion);

    // Right explanation card with simple formula (keeps single focus, adds engineering clarity)
    out += panel(980, 550, 840, 294, C.ps, 'data-j08-panel="1"');
    const j08l1 = placeTxt('不对称故障电流 = 三组对称分量叠加', 'sans', 28, C.text, 'font-weight="700" text-anchor="start" data-j08-line="1"', { left: 1020, top: 572 });
    const j08Tok = [{ t: 'I', role: 'var', dot: true }, { t: ' = ', role: 'op' }, { t: 'I', role: 'var', dot: true }, { t: '1', role: 'sub' }, { t: ' + ', role: 'op' }, { t: 'I', role: 'var', dot: true }, { t: '2', role: 'sub' }, { t: ' + ', role: 'op' }, { t: 'I', role: 'var', dot: true }, { t: '0', role: 'sub' }];
    const j08Opt = { size: 40, fill: C.ps, dotGap: 8, dotR: 3.2, subDy: 8, subRatio: 0.72, attrs: 'data-math-id="J08_formula"' };
    const j08f = mathAtBox(j08Tok, { left: 1020, top: j08l1.m.y1 + 20 }, j08Opt);
    const j08l3 = placeTxt('用三个单相旋转计算，代替复杂三相联立', 'sans', 26, C.dim, 'font-weight="500" text-anchor="start" data-j08-line="3"', { left: 1020, top: j08f.bbox.y1 + 20 });
    const j08l4 = placeTxt('Symmetrical Components · AIEE Trans., Vol. 37', 'sans', 24, C.pe, 'font-weight="500" text-anchor="start" data-j08-line="4"', { left: 1020, top: j08l3.m.y1 + 16 });
    out += j08l1.svg + j08f.svg + j08l3.svg + j08l4.svg;

    out += finishOverlay();
    return out;
  };

  /* ---------------- J09 节点矩阵与数字潮流 ---------------- */
  S.J09 = function (t) {
    let out = baseBg(true);
    const j09Tok = [{ t: 'I', role: 'mat' }, { t: ' = ', role: 'op' }, { t: 'Y', role: 'mat' }, { t: 'bus', role: 'sub' }, { t: ' · ', role: 'op' }, { t: 'V', role: 'mat' }];
    const j09Opt = { size: 34, fill: C.ps, subRatio: 0.72, subDy: 5.5, attrs: 'data-math-id="J09_formula"' };
    const j09tm = measureMath(j09Tok, j09Opt);
    const j09wB = Math.max(600, Math.ceil(j09tm.relBox.w + 2 * 36)), j09xB = 960 - j09wB / 2, j09yB = 32;
    const j09f = mathAtBox(j09Tok, { cx: 960, top: j09yB + 8 + 10 }, j09Opt);
    const j09sub = placeTxt('Admittance Matrix', 'sans', 24, C.dim, 'font-weight="500" text-anchor="middle" data-j09-subtitle="1"', { cx: 960, top: j09f.bbox.y1 + 15 });
    const j09hB = Math.ceil(j09sub.m.y1 - j09yB + 12);
    const j09bannerBot = j09yB + j09hB;
    const j09lowY = Math.min(182, Math.max(168, Math.ceil(j09bannerBot) + 12));
    out += panel(j09xB, j09yB, j09wB, j09hB, C.ps, 'data-j09-banner="1"');
    out += j09f.svg + j09sub.svg;

    // Left: 4-node grid topology
    out += panel(90, j09lowY, 790, 540, C.ps, 'data-j09-lower-left="1"');
    out += placeTxt('4 节点电网拓扑', 'sans', 30, C.text, 'font-weight="700" text-anchor="start"', { left: 126, top: j09lowY + 20 }).svg;
    const nodes = [[280, 340], [660, 310], [330, 620], [700, 590]];
    // 5 branches: 1-2, 1-3, 1-4, 2-4, 3-4 (no 2-3 branch -> Y23 = Y32 = 0, 14 nonzeros total)
    const edges = [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3]];
    const nzMask = Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) =>
      r === c || edges.some(([a, b]) => (a === r && b === c) || (a === c && b === r))
    ));

    const rollStart = B(16); // 31.7667
    const freezeT = rollStart + 14 * SIX; // 33.6266
    const litCells = {};
    let activeEdge = null;

    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) litCells[r * 4 + c] = (r === c ? 0.55 : 0);

    if (t < rollStart) {
      const stepIdx = Math.max(0, Math.floor((t - 29.641) / BEAT));
      activeEdge = edges[stepIdx % edges.length];
      edges.forEach(([a, b], k) => {
        const tested = stepIdx >= edges.length ? true : (k < stepIdx || k === (stepIdx % edges.length));
        const isAct = activeEdge === edges[k];
        const v = isAct ? 1.0 : (tested ? 0.78 : 0.0);
        if (v > 0) {
          litCells[a * 4 + b] = v; litCells[b * 4 + a] = v;
          litCells[a * 4 + a] = Math.min(0.95, (litCells[a * 4 + a] || 0.55) + (isAct ? 0.4 : 0.2));
          litCells[b * 4 + b] = Math.min(0.95, (litCells[b * 4 + b] || 0.55) + (isAct ? 0.4 : 0.2));
        }
      });
    } else if (t >= freezeT) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (nzMask[r][c]) litCells[r * 4 + c] = 0.86;
    } else {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (nzMask[r][c]) litCells[r * 4 + c] = 0.8;
      let hitCount = 0;
      ROLL_P.forEach(p => { if (t >= rollStart + p * SIX - 0.002) hitCount++; });
      if (hitCount > 0) {
        const [a, b] = edges[(hitCount - 1) % edges.length];
        litCells[a * 4 + b] = 1.0; litCells[b * 4 + a] = 1.0;
        litCells[a * 4 + a] = 0.95; litCells[b * 4 + b] = 0.95;
      }
    }

    // Edges on left topology
    edges.forEach(([a, b]) => {
      const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
      const isAct = activeEdge && ((activeEdge[0] === a && activeEdge[1] === b) || (activeEdge[0] === b && activeEdge[1] === a));
      const exAttr = (isAct ? 'filter="url(#glowSoft)" ' : '') + `data-topo-edge="${a + 1}-${b + 1}"`;
      out += ln(x1, y1, x2, y2, isAct ? C.ps : '#3B4E6B', isAct ? 7 : 3.5, exAttr);
    });
    nodes.forEach(([x, y], i) => {
      out += circ(x, y, 30, '#101B2E', C.ps, 3.5, 'filter="url(#glowSoft)"');
      out += txt(x, y + 10, String(i + 1), 'mono', 30, C.fusion, 'font-weight="500"');
    });

    // Right: 4×4 admittance matrix (sparse: 14 Y nonzeros, Y23=Y32=0)
    out += panel(940, j09lowY, 890, 540, C.ps, 'data-j09-lower-right="1"');
    out += placeTxt('节点导纳矩阵 Y', 'sans', 30, C.text, 'font-weight="700" text-anchor="start"', { left: 976, top: j09lowY + 20 }).svg;
    const mx0 = 1200, my0 = 254, cell = 94, gap = 10;
    for (let i = 0; i < 4; i++) {
      out += txt(mx0 + i * (cell + gap) + cell / 2, my0 - 18, String(i + 1), 'mono', 28, C.ps, 'font-weight="500"');
      out += txt(mx0 - 34, my0 + i * (cell + gap) + cell / 2 + 10, String(i + 1), 'mono', 28, C.ps, 'font-weight="500"');
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const nz = nzMask[r][c];
        const v = nz ? (litCells[idx] || 0) : 0;
        const x = mx0 + c * (cell + gap), y = my0 + r * (cell + gap);
        const fill = !nz ? '#0E1624' : (v > 0 ? `rgba(217,174,98,${(0.18 + 0.72 * v).toFixed(2)})` : '#132036');
        const cellExtra = `data-y-cell="${r + 1}-${c + 1}" data-nz="${nz ? 1 : 0}" data-v="${v.toFixed(2)}"` + (nz && v > 0.6 ? ' filter="url(#glowSoft)"' : '');
        out += rr(x, y, cell, cell, fill, !nz ? '#26374F' : (v > 0 ? C.fusion : '#2B3D58'), nz && v > 0 ? 2.2 : 1.5, 8, cellExtra);
        if (nz) {
          const tcol = v > 0.48 ? '#0B1220' : '#D9AE62';
          out += txt(x + cell / 2, y + cell / 2 + 9, 'Y', 'mono', 26, tcol, 'font-weight="500" data-j09-cell="1"');
        } else {
          out += txt(x + cell / 2, y + cell / 2 + 8, '0', 'mono', 24, '#5F7394', 'font-weight="500" data-j09-cell="1"');
        }
      }
    }
    // Matrix bracket strokes (clear of row index labels)
    const bL = mx0 - 14, bR = mx0 + 4 * cell + 3 * gap + 14;
    out += `<path d="M${bL + 8},${my0 - 8} L${bL},${my0 - 8} L${bL},${my0 + 4 * cell + 3 * gap + 8} L${bL + 8},${my0 + 4 * cell + 3 * gap + 8}" fill="none" stroke="${C.ps}" stroke-width="4"/>`;
    out += `<path d="M${bR - 8},${my0 - 8} L${bR},${my0 - 8} L${bR},${my0 + 4 * cell + 3 * gap + 8} L${bR - 8},${my0 + 4 * cell + 3 * gap + 8}" fill="none" stroke="${C.ps}" stroke-width="4"/>`;

    // Three year milestones in one clean row above subtitle safe zone
    const years = [
      { y: '1956', txt: ' Ward–Hale', x: 360 },
      { y: '1967', txt: ' Tinney 牛顿稀疏法', x: 960 },
      { y: '1974', txt: ' Stott–Alsac 快速解耦', x: 1560 }
    ];
    const enTags = ['', 'Sparse Newton-Raphson', 'Fast Decoupled (FDLF)'];
    years.forEach((yy, i) => {
      const pop = easeOut((t - (29.9 + i * BEAT)) / 0.35);
      out += `<g opacity="${(0.45 + 0.55 * pop).toFixed(2)}">`;
      out += rich(yy.x, 794, [{ t: yy.y, m: true }, { t: yy.txt }], 28, i === 2 ? C.ps : C.text);
      if (enTags[i]) out += txt(yy.x, 840, enTags[i], 'sans', 24, C.pe, 'font-weight="500"');
      out += `</g>`;
    });

    out += finishOverlay();
    return out;
  };

  /* ---------------- J11 4 器件半小节接力与 PWM ---------------- */
  S.J11 = function (t) {
    const times = [38.144, 39.206, 40.269, 41.332];
    const tIGBT = times[3];
    let out = baseBg(true);
    out += txt(80, 98, '功率半导体器件演进 · 从半控到全控', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');

    const rows = [
      { name: 'SCR', sub: '晶闸管', en: 'Silicon Controlled Rectifier', y: 246, nx: 274, sx: 352 },
      { name: 'GTO', sub: '可关断晶闸管', en: 'Gate Turn-Off (GTO) · 1962', y: 408, nx: 274, sx: 350 },
      { name: '功率 MOSFET', sub: '绝缘栅场效应', en: 'Power MOSFET · 1979', y: 570, nx: 274, sx: 466, nameSize: 28 },
      { name: 'IGBT', sub: '绝缘栅双极晶体管', en: 'IGBT · 1980s', y: 732, nx: 274, sx: 352 }
    ];
    rows.forEach((r, i) => {
      const lit = easeOut((t - times[i]) / 0.18);
      const col = lit > 0.5 ? C.pe : '#3B526B';
      const op = 0.35 + 0.65 * lit;
      out += `<g data-device-row="${i}" data-lit="${lit.toFixed(3)}" data-t0="${times[i]}">`;
      out += rr(92, r.y - 66, 544, 132, lit > 0.1 ? `rgba(62,198,243,${(0.05 + 0.08 * lit).toFixed(2)})` : '#0B1322', col, 2.2, 14, `opacity="${op.toFixed(2)}" ${lit > 0.4 ? 'filter="url(#glowSoft)"' : ''}`);
      const sx = 196, sy = r.y;
      out += `<g opacity="${op.toFixed(2)}">`;
      if (i === 0) {
        out += scrSymbol(sx, sy, col, 1.05, { minPx: 2.6 });
      } else if (i === 1) {
        out += scrSymbol(sx, sy, col, 1.05, { gto: true, minPx: 2.6 });
      } else if (i === 2) {
        out += ln(sx - 40, sy, sx + 40, sy, col, 3.5);
        out += ln(sx - 16, sy - 28, sx - 16, sy + 28, col, 3.5);
        out += `<line x1="${sx - 7}" y1="${sy - 26}" x2="${sx - 7}" y2="${sy + 26}" stroke="${col}" stroke-width="3" stroke-dasharray="9 7"/>`;
        out += `<polygon points="${sx - 3},${sy + 6} ${sx - 3},${sy - 6} ${sx + 8},${sy}" fill="${col}"/>`;
      } else {
        out += ln(sx - 42, sy, sx - 22, sy, col, 3.5);
        out += ln(sx - 18, sy - 24, sx - 18, sy + 24, col, 4);
        out += ln(sx - 7, sy - 24, sx - 7, sy + 24, col, 4);
        out += ln(sx - 7, sy - 18, sx + 38, sy - 18, col, 3.5);
        out += ln(sx - 7, sy + 18, sx + 38, sy + 18, col, 3.5);
        out += ln(sx + 38, sy - 18, sx + 38, sy, col, 3.5);
        out += `<polygon points="${sx + 38},${sy + 6} ${sx + 29},${sy - 4} ${sx + 43},${sy - 4}" fill="${col}"/>`;
      }
      out += `</g>`;
      const nSize = r.nameSize || 30;
      const nCls = i < 2 || i === 3 ? 'mono' : 'sans';
      const nEx = 'text-anchor="start" font-weight="700" data-j11-name="' + i + '"';
      const sEx = 'text-anchor="start" font-weight="500" data-j11-sub="' + i + '"';
      const mNm = measureTxt(r.name, nCls, nSize, '#FFFFFF', nEx);
      const nameP = placeTxt(r.name, nCls, nSize, lit > 0.5 ? C.fusion : C.dim, nEx, { left: r.nx, top: (r.y - 10) + mNm.y0 });
      const subLeft = Math.max(r.sx, r.nx + mNm.x1 + 20);
      const mS0 = measureTxt(r.sub, 'sans', 24, '#FFFFFF', sEx);
      const subP = placeTxt(r.sub, 'sans', 24, lit > 0.5 ? C.pe : C.dim, sEx, { left: subLeft, bottom: (r.y - 10) + mS0.y1 });
      out += nameP.svg + subP.svg;
      out += txt(r.nx, r.y + 32, r.en, 'sans', 24, lit > 0.5 ? C.text : C.dim, `text-anchor="start" font-weight="500" data-j11-en="${i}"`);
      out += `</g>`;
    });

    // Full-control enclosure closes on exact IGBT gate trigger frame (t = 41.332 s)
    const fOp = easeOut((t - tIGBT) / 0.22);
    if (fOp > 0.001) {
      out += `<g opacity="${fOp.toFixed(3)}" data-j11-allcontrol="1" data-f-op="${fOp.toFixed(4)}">`;
      out += `<rect x="76" y="334" width="576" height="472" rx="16" fill="none" stroke="${C.pe}" stroke-width="3" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - fOp)).toFixed(2)}" stroke-linecap="round" filter="url(#glowSoft)" data-j11-ac-rect="1"/>`;
      out += placeTxt('全控型器件', 'sans', 24, C.pe, 'font-weight="700" text-anchor="middle" data-j11-ac-label="1"', { cx: 364, bottom: 852 }).svg;
      out += `</g>`;
    }

    // Right 3 oscilloscope screens for PWM progression
    const scrX = [664, 1040, 1416], scrW = 340, scrY = 196, scrH = 430;
    const titles = ['① 方波输出', '② 多脉冲宽度调制', '③ SPWM 逼近正弦'];
    scrX.forEach((sx, i) => {
      const scrStart = [38.144, 39.206, 41.332][i];
      const p = easeOut((t - scrStart) / 0.45);
      out += rr(sx, scrY, scrW, scrH, '#060D18', p > 0.3 ? C.pe : '#2B405C', p > 0.3 ? 2.4 : 1.6, 16, `data-pwm-screen="${i}" data-p="${p.toFixed(4)}" data-scr-t0="${scrStart}"`);
      out += txt(sx + scrW / 2, scrY + 46, titles[i], 'sans', 26, i === 2 ? C.ps : C.pe, `font-weight="700" opacity="${p.toFixed(2)}"`);
      const px0 = sx + 24, px1 = sx + scrW - 24, yMid = scrY + 236, amp = 100;
      out += ln(px0, yMid, px1, yMid, '#22344F', 2);
      out += `<clipPath id="pwmWaveClip${i}"><rect x="${px0}" y="${scrY + 60}" width="${px1 - px0}" height="${scrH - 120}"/></clipPath>`;
      out += `<g opacity="${p.toFixed(2)}" clip-path="url(#pwmWaveClip${i})" data-pwm-wave="${i}">`;
      if (i === 0) {
        out += `<path d="M${px0},${yMid + amp * 0.6} L${px0 + 35},${yMid + amp * 0.6} L${px0 + 35},${yMid - amp * 0.6} L${px0 + 240},${yMid - amp * 0.6} L${px0 + 240},${yMid + amp * 0.6} L${px1},${yMid + amp * 0.6}" fill="none" stroke="${C.pe}" stroke-width="4"/>`;
      } else if (i === 1) {
        // Bipolar multi-pulse PWM: 4 positive pulses above yMid mirrored by 4 negative pulses below yMid (180-deg point symmetry)
        const envR = [0.44, 0.92, 1.0, 0.56];
        const wR = [0.58, 1.0, 1.0, 0.62];
        const sumW = wR.reduce((a, b) => a + b, 0);
        const gapW = 8;
        const availW = px1 - px0 - 56;
        const halfSpan = availW / 2;
        const unitW = (halfSpan - (wR.length - 1) * gapW) / sumW;
        const xCenter = (px0 + px1) / 2;
        const items = [];
        for (let side = 0; side < 2; side++) {
          const sign = side === 0 ? 1 : -1;
          for (let k = 0; k < 4; k++) {
            const w = wR[k] * unitW;
            const offK = unitW * wR.slice(0, k).reduce((a, b) => a + b, 0) + k * gapW;
            const baseX = side === 0 ? (xCenter - halfSpan + offK) : (xCenter + halfSpan - offK - w);
            items.push({ x: baseX, w, h: amp * envR[k], sign });
          }
        }
        items.forEach((it, k) => {
          const yTop = it.sign > 0 ? yMid - it.h : yMid;
          out += `<g data-pwm-pulse="${k}">`;
          out += `<rect x="${it.x.toFixed(2)}" y="${yTop.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}" fill="${C.pe}" fill-opacity="0.2" stroke="${C.pe}" stroke-width="3.2"/>`;
          out += `</g>`;
          if (k < items.length - 1) {
            const nx0 = it.x + it.w;
            const nx1 = items[k + 1].x;
            if (nx1 > nx0) out += `<line x1="${nx0.toFixed(2)}" y1="${yMid}" x2="${nx1.toFixed(2)}" y2="${yMid}" stroke="${C.pe}" stroke-width="2.4" opacity="0.7"/>`;
          }
        });
      } else {
        const N = 15;
        const totalW = (px1 - px0) - 12;
        const pitch = totalW / N;
        for (let k = 0; k < N; k++) {
          const env = Math.sin((k + 0.5) / N * Math.PI);
          const w = Math.max(3, pitch * 0.82 * env);
          const xx = px0 + 6 + k * pitch + (pitch - w) / 2;
          out += `<rect x="${xx.toFixed(1)}" y="${(yMid - amp * env).toFixed(1)}" width="${w.toFixed(1)}" height="${(2 * amp * env).toFixed(1)}" fill="${C.pe}" opacity="0.55"/>`;
        }
        let sd = '';
        for (let k = 0; k <= 80; k++) {
          const xx = lerp(px0, px1, k / 80);
          const yy = yMid - amp * 1.02 * Math.sin(k / 80 * Math.PI);
          sd += (k === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
        }
        out += `<path d="${sd}" fill="none" stroke="${C.ps}" stroke-width="3.5" stroke-dasharray="10 7"/>`;
      }
      out += `</g>`;
      out += txt(sx + scrW / 2, scrY + scrH - 34, i === 2 ? '脉冲宽→窄→宽' : i === 1 ? '正负对称双极性脉冲' : '固定宽度脉冲', 'sans', 24, C.dim, `font-weight="500" opacity="${p.toFixed(2)}"`);
    });

    const mcx = 1820, mcy = 410;
    const mOp = easeOut((t - tIGBT) / 0.45);
    out += `<g opacity="${mOp.toFixed(3)}" data-j11-motor="1" data-m-op="${mOp.toFixed(4)}">`;
    out += circ(mcx, mcy, 48, '#102034', C.pe, 3, 'filter="url(#glowSoft)"');
    out += txt(mcx, mcy + 10, 'M', 'mono', 32, C.fusion, 'font-weight="500"');
    const rotA = t * 9;
    out += circ(mcx + 40 * Math.cos(rotA), mcy + 40 * Math.sin(rotA), 5, C.fusion);
    out += txt(mcx, mcy + 92, '电机', 'sans', 24, C.dim, 'font-weight="700"');
    out += `</g>`;

    out += finishOverlay();
    return out;
  };
  /* ---------------- J12 走进换流阀厅 ---------------- */
  S.J12 = function (t) {
    let out = baseBg(true);
    out += `<ellipse cx="960" cy="440" rx="780" ry="440" fill="url(#cyanBloom)" opacity="0.22"/>`;
    const vx = 960, vy = 340;
    // Perspective hall floor & ceiling ribs
    for (let x = -200; x <= 2120; x += 180) {
      out += ln(x, 860, vx + (x - vx) * 0.12, vy, '#16243B', 2);
      out += ln(x, 40, vx + (x - vx) * 0.12, vy, '#16243B', 2);
    }
    // Overhead crane rails
    out += `<polygon points="0,80 1920,80 1920,112 0,112" fill="#111C2E" stroke="#2A3D5A" stroke-width="2"/>`;

    // Draw valve towers back-to-front (left & right rows)
    const tower = (cx, topY, w, layers, hangingFrom, pulsePhase) => {
      let g = '';
      // suspension insulator strings from ceiling
      for (let s = -1; s <= 1; s++) {
        const sx = cx + s * (w * 0.32);
        g += ln(sx, hangingFrom, sx, topY, '#4B5D76', 3);
        for (let yy = hangingFrom + 10; yy < topY - 4; yy += 12) g += `<ellipse cx="${sx}" cy="${yy}" rx="11" ry="3.5" fill="#6E819B" opacity="0.8"/>`;
      }
      const lh = (620 - topY) / layers * (w / 150);
      const bodyH = lh * layers;
      g += rr(cx - w / 2 - 10, topY - 8, w + 20, bodyH + 16, 'none', '#4E637E', 2.5, 6);
      for (let k = 0; k < layers; k++) {
        const yy = topY + k * lh;
        const pulse = 0.5 + 0.5 * Math.sin(t * 10 - k * 0.9 + pulsePhase);
        g += rr(cx - w / 2, yy + 3, w, lh - 7, '#122B3D', C.pe, 1.8, 3);
        g += rr(cx - w / 2 + 8, yy + 8, (w - 16) * (0.35 + 0.6 * pulse), 4, C.pe, 'none', 0, 2, 'opacity="0.85"');
      }
      return g;
    };
    // back small towers then front large towers
    out += tower(770, 260, 88, 6, 110, 0);
    out += tower(1150, 260, 88, 6, 110, 1);
    out += tower(560, 220, 122, 8, 110, 0.6);
    out += tower(1360, 220, 122, 8, 110, 1.6);
    out += tower(310, 170, 166, 10, 110, 1.2);
    out += tower(1610, 170, 166, 10, 110, 2.4);

    // DC wall bushing at center back wall (vermilion outer shell + cyan inner)
    out += rr(865, 258, 190, 120, '#162338', '#3D5374', 2, 10);
    out += `<g>`;
    out += ln(880, 316, 1060, 316, C.uhv, 22, 'stroke-linecap="round" opacity="0.28"');
    out += ln(880, 316, 1060, 316, C.uhv, 10, 'stroke-linecap="round"');
    out += ln(880, 316, 1060, 316, C.pe, 4, 'stroke-dasharray="14 10"');
    out += `</g>`;
    out += chip(960, 196, 330, 52, '特高压直流通道', C.uhv, C.uhv, '#0B1220', 28);

    // Converter transformers with radiator fins in foreground bottom-left & bottom-right
    [230, 1690].forEach((tx0, idx) => {
      out += rr(tx0 - 120, 686, 240, 140, '#1B283B', '#536882', 2.5, 8);
      for (let f = 0; f < 8; f++) out += ln(tx0 - 105 + f * 30, 694, tx0 - 105 + f * 30, 818, '#33465F', 6);
      // bushings
      for (let b = -1; b <= 1; b++) {
        const bx = tx0 + b * 64;
        out += rr(bx - 12, 632, 24, 54, '#274055', C.pe, 1.8, 6);
      }
    });
    out += txt(960, 844, '换流站阀厅 · 换流变压器与换流阀塔（示意）', 'sans', 24, C.dim, 'font-weight="500"');
    out += finishOverlay();
    return out;
  };

  /* ---------------- J13 功角极限 ---------------- */
  S.J13 = function (t) {
    const u = t - 44.5205;
    // δ(t): 15° at start -> 60° at ~1.6s -> 90° at ~2.7s -> 96° at end (48.77)
    let delta;
    if (u < 2.6) delta = lerp(15, 90, easeInOut(u / 2.6));
    else delta = lerp(90, 97.5, easeInOut(clamp((u - 2.6) / 1.65)));
    const unstable = delta > 90.5;
    const pRatio = Math.sin(delta * Math.PI / 180); // sin δ

    let out = baseBg(true);
    const j13Tok = [{ t: 'P', role: 'var' }, { t: ' = (', role: 'op' }, { t: 'U', role: 'var' }, { t: '1', role: 'sub' }, { t: 'U', role: 'var' }, { t: '2', role: 'sub' }, { t: ' / ', role: 'op' }, { t: 'X', role: 'var' }, { t: ') ', role: 'op' }, { t: 'sin', role: 'func' }, { t: ' ', role: 'op' }, { t: 'δ', role: 'var' }];
    let j13m = null;
    for (const fsz of [36, 34, 32, 30, 28]) {
      const cand = mathAtBox(j13Tok, { cx: 960, bottom: 92 }, { size: fsz, fill: C.ps, subRatio: 0.72, subDy: +(fsz * 0.18).toFixed(2), attrs: 'data-math-id="J13_formula" data-j13-formula="U"' });
      if (cand.bbox.y0 >= 34) { j13m = cand; break; }
    }
    if (!j13m) throw new Error('J13 top formula placement failed');
    out += j13m.svg;

    // Upper P-δ curve panel
    const gx0 = 150, gx1 = 1130, gy0 = 590, gy1 = 140; // y bottom & top
    out += rr(90, 112, 1110, 514, '#0B1322', '#253954', 2, 18, 'data-j13-curve-panel="1"');
    const X = deg => lerp(gx0, gx1, deg / 180);
    const Y = p => lerp(gy0, gy1 + 40, p);
    // grid & axes
    [0, 30, 60, 90, 120, 150, 180].forEach(deg => {
      out += ln(X(deg), gy1 + 20, X(deg), gy0, '#152238', 1.5);
      out += txt(X(deg), gy0 + 34, deg + '°', 'mono', 24, deg === 90 ? C.ps : C.dim, 'font-weight="500"');
    });
    out += ln(gx0, gy0, gx1 + 20, gy0, C.text, 2.5) + ln(gx0, gy0, gx0, gy1 - 10, C.text, 2.5);
    out += txt(gx1 + 8, gy0 - 14, '功角 δ', 'sans', 28, C.text, 'text-anchor="end" font-weight="700"');
    out += txt(gx0 + 16, gy1 - 4, '功率 P', 'sans', 28, C.text, 'text-anchor="start" font-weight="700"');

    // Stable branch 0..90 gold, unstable branch 90..180 crimson dashed
    let ds = '', du = '';
    for (let d = 0; d <= 90; d += 1) ds += (d === 0 ? 'M' : 'L') + X(d).toFixed(1) + ',' + Y(Math.sin(d * Math.PI / 180)).toFixed(1);
    for (let d = 90; d <= 180; d += 1) du += (d === 90 ? 'M' : 'L') + X(d).toFixed(1) + ',' + Y(Math.sin(d * Math.PI / 180)).toFixed(1);
    out += `<path d="${ds}" fill="none" stroke="${C.ps}" stroke-width="5" filter="url(#glowSoft)"/>`;
    out += `<path d="${du}" fill="none" stroke="${C.fault}" stroke-width="3.5" stroke-dasharray="10 8" opacity="0.8"/>`;
    // 90 deg static stability limit dashed line
    out += ln(X(90), gy1 + 20, X(90), gy0, C.ps, 2, 'stroke-dasharray="8 8" opacity="0.8"');
    out += txt(X(90), gy1 + 6, '静稳极限 90°', 'sans', 26, C.ps, 'font-weight="700" data-j13-limit-lbl="1"');

    // Operating ball on curve
    const bx = X(delta), by = Y(pRatio);
    const bCol = unstable ? C.fault : C.ps;
    out += ln(bx, by, bx, gy0, bCol, 2, 'stroke-dasharray="5 6" opacity="0.6"');
    out += circ(bx, by, 13, bCol, C.fusion, 3, 'filter="url(#glowStrong)"');

    // Right output power panel
    out += panel(1240, 112, 600, 514, C.ps);
    out += txt(1280, 170, '发电机输出功率 P', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    // Bar meter
    out += rr(1290, 224, 90, 320, '#132036', '#2B405C', 2, 8);
    out += rr(1290, 224 + 320 * (1 - pRatio), 90, 320 * pRatio, unstable ? C.fault : C.ps, 'none', 0, 6, 'filter="url(#glowSoft)"');
    out += rich(1430, 290, [{ t: 'δ = ' }, { t: delta.toFixed(1) + '°', m: true }], 42, unstable ? C.fault : C.ps, 'text-anchor="start"');
    out += rich(1430, 370, [{ t: 'sin δ = ' }, { t: pRatio.toFixed(2), m: true }], 34, C.text, 'text-anchor="start"');
    out += txt(1430, 454, unstable ? '越过极限 · 失步' : '同步稳定运行', 'sans', 34, unstable ? C.fault : C.fusion, 'text-anchor="start" font-weight="700" data-j13-status="1"');
    out += txt(1430, 512, unstable ? 'δ > 90° 后 P 反而下降' : '角度拉大 → 功率上升', 'sans', 26, C.dim, 'text-anchor="start" font-weight="500"');

    // Lower generator -> AC corridor -> infinite bus
    const gcx = 390, gcy = 736, gr = 96;
    out += circ(gcx, gcy, gr, '#131F32', C.ps, 4, 'filter="url(#glowSoft)"');
    out += circ(gcx, gcy, gr - 14, 'none', C.ps, 1.5, 'stroke-opacity="0.4"');
    // Rotor poles rotating with delta (N-S rotor angle)
    const rot = -delta * Math.PI / 180 + Math.PI / 2;
    const rotorCol = unstable ? C.fault : C.ps;
    out += `<g transform="rotate(${(rot * 180 / Math.PI).toFixed(1)} ${gcx} ${gcy})">`;
    out += `<path d="M${gcx},${gcy} L${gcx - 38},${gcy - 68} A78,78 0 0 1 ${gcx + 38},${gcy - 68} Z" fill="${rotorCol}" opacity="0.85"/>`;
    out += `<path d="M${gcx},${gcy} L${gcx - 38},${gcy + 68} A78,78 0 0 0 ${gcx + 38},${gcy + 68} Z" fill="#1F3350" stroke="${C.ps}" stroke-width="2"/>`;
    out += txt(gcx, gcy - 38, 'N', 'mono', 26, '#0B1220', 'font-weight="500"');
    out += txt(gcx, gcy + 52, 'S', 'mono', 26, C.text, 'font-weight="500"');
    out += `</g>`;
    // External field reference line & δ arc
    out += `<line x1="${gcx}" y1="${gcy}" x2="${gcx + 108 * Math.cos(-Math.PI / 2)}" y2="${gcy + 108 * Math.sin(-Math.PI / 2)}" stroke="${C.fusion}" stroke-width="3" stroke-dasharray="6 6" opacity="0.7"/>`;
    if (unstable) out += circ(gcx, gcy, gr + 12, 'none', C.fault, 3, 'stroke-dasharray="12 10" opacity="0.8"');
    out += txt(gcx, 846, '同步发电机转子', 'sans', 26, C.text, 'font-weight="700"');

    // Corridor & infinite bus
    out += ln(gcx + gr + 6, gcy, 920, gcy, C.ps, 9, 'stroke-linecap="round" filter="url(#glowSoft)"');
    out += ln(gcx + gr + 6, gcy, 920, gcy, C.fusion, 2, 'stroke-dasharray="14 18" opacity="0.7"');
    out += rr(920, 636, 22, 200, C.ps, C.fusion, 2, 4);
    out += txt(1080, 720, '无限大母线', 'sans', 28, C.ps, 'text-anchor="start" font-weight="700"');
    out += rich(1080, 766, [{ t: '电压 ' }, { t: 'U₂', m: true }, { t: ' 恒定' }], 26, C.dim, 'text-anchor="start" font-weight="500"');
    out += txt(1640, 742, unstable ? '转子加速甩开！' : '电磁功率平衡', 'sans', 30, unstable ? C.fault : C.ps, 'font-weight="700"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J14 哥特兰 HVDC ---------------- */
  S.J14 = function (t) {
    const ex = window.MAPDATA.extra_maps;
    const mp = regionalMapper(ex.swe_bb, ex.swe_ref, [130, 130, 1180, 700]);
    let out = baseBg(true);
    out += rr(40, 90, 1300, 756, '#0B1526', '#1D2E48', 2, 20);

    // Sea graticule in screen space
    for (let lon = 15; lon <= 21; lon += 1) {
      const [x] = mp.toS(lon, 57.5);
      out += ln(x, 100, x, 836, '#13253D', 1.2);
    }
    for (let lat = 56; lat <= 59; lat += 1) {
      const [, y] = mp.toS(17, lat);
      out += ln(50, y, 1330, y, '#13253D', 1.2);
    }

    out += mp.groupOpen + pathsG(ex.swe_main, '#162236', '#465E7E', 1.8) + mp.groupClose;

    // Powered-area soft glows (beneath cable, borders readable, labels on top with halo)
    const coastG = mp.toS(17.05, 57.25);
    out += `<ellipse cx="${coastG[0].toFixed(1)}" cy="${coastG[1].toFixed(1)}" rx="96" ry="150" fill="url(#mapGoldGlow)" opacity="0.24" data-j14-coast-glow="1"/>`;
    const islCenter = mp.toS(18.48, 57.45);
    const islGlowP = easeOut((t - 50.897) / 0.5);
    if (islGlowP > 0.01) {
      out += `<ellipse cx="${islCenter[0].toFixed(1)}" cy="${islCenter[1].toFixed(1)}" rx="62" ry="132" fill="url(#mapGoldGlow)" opacity="${(0.30 * islGlowP).toFixed(3)}" data-j14-island-glow="1"/>`;
    }
    const thyGlowP = easeInOut((t - 51.9602) / 0.6);
    if (thyGlowP > 0.01) {
      out += `<ellipse cx="${islCenter[0].toFixed(1)}" cy="${islCenter[1].toFixed(1)}" rx="66" ry="136" fill="url(#mapCyanGlow)" opacity="${(0.24 * thyGlowP).toFixed(3)}" data-j14-island-cyan-glow="1"/>`;
    }

    // Sea cable path (Sweden 57.6N 16.6E -> Gotland 57.5N 18.3E)
    const A = mp.toS(16.6, 57.6), Bp = mp.toS(18.3, 57.5);
    const midX = (A[0] + Bp[0]) / 2, midY = (A[1] + Bp[1]) / 2 - 48;
    const cabD = `M${A[0]},${A[1]} Q${midX},${midY} ${Bp[0]},${Bp[1]}`;
    const cabP = easeInOut((t - 49.3) / 1.5);

    // Island highlight after 50.897s
    const islP = easeOut((t - 50.897) / 0.5);
    if (islP > 0.01) {
      out += `<g opacity="${islP.toFixed(3)}">` + mp.groupOpen + pathsG(ex.gotland, '#3A3120', C.ps, 2.5) + mp.groupClose + `</g>`;
    }

    // Submarine cable: gold outer + cyan flow
    out += `<path d="${cabD}" fill="none" stroke="${C.ps}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - cabP)}" filter="url(#glowSoft)"/>`;
    if (cabP > 0.5) {
      const isThy = t >= 51.9602;
      out += `<path d="${cabD}" fill="none" stroke="${C.pe}" stroke-width="4" stroke-dasharray="${isThy ? '10 12' : '18 18'}" stroke-dashoffset="${(-t * (isThy ? 160 : 70)).toFixed(1)}" stroke-linecap="round"/>`;
    }

    // Gotland city lights after 50.897
    if (islP > 0.1) {
      [[18.32, 57.63], [18.36, 57.5], [18.28, 57.35], [18.5, 57.65], [18.62, 57.85]].forEach(([lon, lat]) => {
        const [x, y] = mp.toS(lon, lat);
        out += circ(x, y, 5, C.fusion, 'none', 0, `opacity="${islP.toFixed(2)}" filter="url(#glowSoft)"`);
      });
    }

    // End converter icons: gold mercury arc before 51.96 -> cyan thyristor after
    const isThy = t >= 51.9602;
    [A, Bp].forEach(([x, y], i) => {
      out += rr(x - 28, y - 28, 56, 56, '#0B1220', isThy ? C.pe : C.ps, 3, 10, 'filter="url(#glowSoft)"');
      if (isThy) out += scrSymbol(x, y, C.pe, 0.46);
      else {
        out += `<path d="M${x - 14},${y + 12} L${x - 14},${y - 6} A14,14 0 0 1 ${x + 14},${y - 6} L${x + 14},${y + 12} Z" fill="none" stroke="${C.ps}" stroke-width="3"/>`;
        out += ln(x - 8, y + 2, x - 8, y + 10, C.ps, 2.5) + ln(x + 8, y + 2, x + 8, y + 10, C.ps, 2.5);
      }
    });

    // Sweden country corner badge top-left
    out += rr(60, 108, 224, 48, '#0B1220', C.ps, 1.4, 8, 'opacity="0.92"');
    out += txt(172, 142, '瑞典 · Sverige', 'sans', 24, C.ps, 'font-weight="700"');
    // Mainland & island bilingual labels (dark halo against graticule)
    const landHalo = 'font-weight="700" style="paint-order:stroke;stroke:#0B1526;stroke-width:5px;"';
    out += txt(456, 380, '瑞典大陆', 'sans', 26, C.text, landHalo);
    out += txt(456, 420, 'Svenska fastlandet', 'sans', 24, C.dim, 'font-weight="500" style="paint-order:stroke;stroke:#0B1526;stroke-width:5px;"');
    out += txt(880, 542, '哥特兰岛', 'sans', 26, C.ps, landHalo);
    out += txt(880, 582, 'Gotland', 'sans', 24, C.dim, 'font-weight="500" style="paint-order:stroke;stroke:#0B1526;stroke-width:5px;"');
    // Baltic sea faint label in open southern sea water
    out += `<g opacity="0.55">`;
    out += txt(740, 676, '波罗的海', 'sans', 24, '#9AA4B8', 'font-weight="700" style="paint-order:stroke;stroke:#0B1526;stroke-width:5px;"');
    out += txt(740, 714, 'Östersjön', 'sans', 24, '#9AA4B8', 'font-weight="500" style="paint-order:stroke;stroke:#0B1526;stroke-width:5px;"');
    out += `</g>`;
    out += txt(92, 830, '海缆走向示意', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');

    // Top-right time card
    out += panel(1360, 92, 500, 290, isThy ? C.pe : C.ps);
    if (!isThy) {
      out += txt(1400, 178, '1954', 'mono', 64, C.ps, 'text-anchor="start" font-weight="500" filter="url(#glowSoft)"');
      out += txt(1400, 246, '100 kV 汞弧阀投运', 'sans', 32, C.text, 'text-anchor="start" font-weight="700"');
      out += txt(1400, 324, '波罗的海海底电缆直流输电', 'sans', 26, C.dim, 'text-anchor="start" font-weight="500"');
    } else {
      out += txt(1400, 178, '1970 起', 'mono', 58, C.pe, 'text-anchor="start" font-weight="500" filter="url(#glowSoft)"');
      out += txt(1400, 246, '晶闸管阀改造升级', 'sans', 32, C.pe, 'text-anchor="start" font-weight="700"');
      out += txt(1400, 324, '汞弧阀 → 晶闸管 · 控制更可靠', 'sans', 26, C.text, 'text-anchor="start" font-weight="500"');
    }

    // Timeline strip below time card
    out += panel(1360, 414, 500, 200, C.ps);
    out += txt(1396, 470, 'HVDC 技术演进', 'sans', 28, C.ps, 'text-anchor="start" font-weight="700"');
    out += txt(1396, 530, '1954 海缆点亮岛屿', 'sans', 26, C.text, 'text-anchor="start" font-weight="500"');
    out += txt(1396, 578, '1970 半导体阀换代', 'sans', 26, C.text, 'text-anchor="start" font-weight="500"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J15 LCC 单向吸无功与谐波 ---------------- */
  S.J15 = function (t) {
    let out = baseBg(true);
    // Top course tags linked by thin neutral dashed line
    out += txt(280, 88, '电力电子技术 · 整流', 'sans', 26, C.pe, 'font-weight="700"');
    out += txt(1580, 88, '电力系统分析 · 无功与电压', 'sans', 26, C.ps, 'font-weight="700"');
    out += ln(510, 78, 1240, 78, C.neutral, 1.8, 'stroke-dasharray="8 10" opacity="0.65"');

    // Left panel: LCC converter + AC bus + single-direction Q absorption arrow
    out += panel(56, 118, 810, 714, C.pe);
    out += txt(92, 174, '常规直流换流器（LCC）', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    // AC bus vertical gold bar (left)
    out += rr(124, 286, 18, 314, C.ps, C.fusion, 1.5, 4, 'filter="url(#glowSoft)"');
    out += txt(150, 640, '交流电网母线', 'sans', 26, C.ps, 'font-weight="700"');

    // Single-direction reactive power absorption arrow in clean lower-left band (clear of AC phase taps)
    const qy = 738;
    out += `<g data-j15-q-arrow="1">`;
    out += arrowHead(156, qy, 348, qy, C.ps, 14, 30);
    out += arrowHead(156, qy, 348, qy, C.fusion, 4, 20);
    for (let k = 0; k < 4; k++) {
      const px = lerp(164, 326, ((t * 0.9 + k * 0.25) % 1));
      out += circ(px, qy, 5, C.fusion, 'none', 0, 'filter="url(#glowSoft)"');
    }
    out += `</g>`;
    const j15qRuns = [{ t: '从电网吸收无功 ', italic: false, role: 'label' }, { t: 'Q', italic: true, role: 'var' }];
    out += placeRuns(j15qRuns, 26, 'sans', C.ps, 'text-anchor="middle" data-j15-q-label="1"', { cx: 240, bottom: qy - 14 - 18 }).svg;
    out += txt(240, 792, '单向吸收（不可双向）', 'sans', 24, C.dim, 'font-weight="500"');

    // Standard 3-phase 6-pulse fully-controlled bridge: 3 vertical legs x 2 series SCRs (triangles UP, angle=-90)
    const bx = 396, by = 230, bw = 452, bh = 492;
    out += `<g data-bridge="lcc6">`;
    out += rr(bx, by, bw, bh, '#0E1B2E', C.pe, 2.5, 14, 'filter="url(#glowSoft)"');
    out += txt(bx + bw / 2, by + 42, 'LCC 换流桥', 'sans', 28, C.pe, 'font-weight="700"');

    const railTopY = by + 100, railBotY = by + 400; // 330, 630
    const legXs = [bx + 94, bx + 226, bx + 358]; // 490, 622, 754
    const scrS = 0.72;
    const upY = railTopY + 72; // 402
    const loY = railBotY - 72; // 558

    // Conducting diagonal pair rotates every 60 electrical degrees (synced to scope AC freq t*5 rad/s)
    const COND_PAIRS = [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]];
    const stepIdx = ((Math.floor((t * 5) / (Math.PI / 3)) % 6) + 6) % 6;
    const condPair = COND_PAIRS[stepIdx];
    for (let leg = 0; leg < 3; leg++) {
      if (condPair[0] === leg) out += `<ellipse cx="${legXs[leg]}" cy="${upY}" rx="30" ry="40" fill="url(#cyanBloom)"/>` + circ(legXs[leg], upY, 32, 'rgba(62,198,243,0.12)', 'none', 0);
      if (condPair[1] === leg) out += `<ellipse cx="${legXs[leg]}" cy="${loY}" rx="30" ry="40" fill="url(#cyanBloom)"/>` + circ(legXs[leg], loY, 32, 'rgba(62,198,243,0.12)', 'none', 0);
    }

    // Leg vertical phase-node wires & connections to DC rails (drawn under SCRs & AC phase wires)
    const phaseY = [446, 480, 514];
    for (let leg = 0; leg < 3; leg++) {
      const lx = legXs[leg];
      out += ln(lx, railTopY, lx, upY - 44 * scrS, C.pe, 3.8);
      out += ln(lx, upY + 44 * scrS, lx, loY - 44 * scrS, C.pe, 3.8);
      out += ln(lx, loY + 44 * scrS, lx, railBotY, C.pe, 3.8);
    }
    // DC + and - rails
    const railL = legXs[0] - 24, railR = legXs[2] + 30;
    out += ln(railL, railTopY, railR, railTopY, C.pe, 4.5, 'stroke-linecap="round"');
    out += ln(railL, railBotY, railR, railBotY, C.pe, 4.5, 'stroke-linecap="round"');
    const pmX = railR + 22;
    out += `<g data-dc-polarity="pos">${txt(pmX, railTopY + 11, '+', 'mono', 32, C.fusion, 'font-weight="700"')}</g>`;
    out += `<g data-dc-polarity="neg">${txt(pmX, railBotY + 11, '-', 'mono', 32, C.fusion, 'font-weight="700"')}</g>`;

    // 6 canonical SCR valves (angle=-90 -> triangles point UP; common cathodes top +, common anodes bottom -)
    for (let leg = 0; leg < 3; leg++) {
      const lx = legXs[leg];
      out += scrSymbol(lx, upY, C.pe, scrS, { angle: -90, minPx: 2.5 });
      out += scrSymbol(lx, loY, C.pe, scrS, { angle: -90, minPx: 2.5 });
    }

    // AC phase feeds a/b/c from AC bus to leg midpoints with non-connection crossover hop arcs
    const phaseCol = C.ps;
    for (let i = 0; i < 3; i++) {
      const py = phaseY[i];
      const crossXs = legXs.slice(0, i);
      let segX = 142;
      crossXs.forEach(cx => {
        if (cx - 11 > segX) out += ln(segX, py, cx - 11, py, phaseCol, 3.5);
        const arcD = `M${(cx - 11).toFixed(1)},${py} A11,11 0 0 1 ${(cx + 11).toFixed(1)},${py}`;
        out += `<path d="${arcD}" fill="none" stroke="#0E1B2E" stroke-width="7.5" stroke-linecap="butt"/>`;
        out += `<path d="${arcD}" fill="none" stroke="${phaseCol}" stroke-width="3.5" stroke-linecap="butt"/>`;
        segX = cx + 11;
      });
      if (legXs[i] > segX) out += ln(segX, py, legXs[i], py, phaseCol, 3.5);
      out += circ(legXs[i], py, 6.5, C.fusion, phaseCol, 2.5, 'data-ac-node="1"');
      out += rr(168, py - 13, 28, 26, '#0B1322', C.ps, 1.3, 5);
      out += txt(182, py + 8, ['a', 'b', 'c'][i], 'mono', 24, C.fusion, 'font-weight="500"');
    }
    out += `</g>`;

    // Right column: 2 scopes + harmonics
    // Formula chip
    const j15hTok = [{ t: 'h', role: 'var' }, { t: ' = ', role: 'op' }, { t: '6', role: 'num' }, { t: 'k', role: 'var' }, { t: ' ± ', role: 'op' }, { t: '1', role: 'num' }];
    const j15hOpt = { size: 30, fill: C.fault };
    const j15htm = measureMath(j15hTok, j15hOpt);
    const j15hW = Math.max(180, Math.ceil(j15htm.relBox.w + 2 * 24)), j15hH = Math.max(56, Math.ceil(j15htm.relBox.h + 2 * 14));
    const j15hCX = 1310, j15hCY = 148, j15hX = j15hCX - j15hW / 2, j15hY = j15hCY - j15hH / 2;
    const j15hF = mathAtBox(j15hTok, { cx: j15hCX, cy: j15hCY }, Object.assign({}, j15hOpt, { attrs: 'data-math-id="J15_h_formula"' }));
    out += `<g data-j15-h-capsule="1">${rr(j15hX, j15hY, j15hW, j15hH, '#0B1220', C.fault, 2, j15hH / 2, 'data-j15-h-chip="1"')}${j15hF.svg}</g>`;
    out += placeTxt('特征谐波阶次', 'sans', 26, C.text, 'font-weight="700" text-anchor="start" data-j15-h-label="1"', { left: j15hX + j15hW + 24, cy: j15hCY }).svg;

    // Upper scope: smooth AC voltage
    out += rr(910, 196, 954, 258, '#0B1322', '#253954', 2, 16, 'data-j15-upper-scope="1"');
    out += txt(942, 244, '电网正弦电压', 'sans', 28, C.ps, 'text-anchor="start" font-weight="700"');
    let sd = '';
    for (let i = 0; i <= 160; i++) {
      const xx = lerp(950, 1830, i / 160);
      const yy = 322 - 58 * Math.sin(i / 160 * 4 * Math.PI - t * 5);
      sd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${sd}" fill="none" stroke="${C.ps}" stroke-width="4.5"/>`;

    // Lower scope: cyan 120-deg square current + spectrum bars below
    out += rr(910, 474, 954, 358, '#0B1322', '#253954', 2, 16, 'data-j15-lower-scope="1"');
    out += txt(942, 522, '网侧换流电流（方波畸变）', 'sans', 28, C.pe, 'text-anchor="start" font-weight="700"');
    const cyMid = 628, cAmp = 56;
    let qd = '';
    for (let i = 0; i <= 240; i++) {
      const ph = ((i / 240 * 2 * Math.PI * 2 - t * 5) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      let val = 0;
      if (ph < Math.PI * 2 / 3) val = 1;
      else if (ph < Math.PI) val = 0;
      else if (ph < Math.PI * 5 / 3) val = -1;
      const xx = lerp(950, 1830, i / 240);
      const yy = cyMid - val * cAmp;
      qd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${qd}" fill="none" stroke="${C.pe}" stroke-width="4" data-j15-squarewave="1"/>`;

    // Harmonic bars rising at 54.0s (in bottom band of lower scope or dedicated mini bars)
    const hp = easeOut((t - 54.0) / 0.6);
    const fundH = 92;
    const bars = [
      { label: '基波', ratio: 1.0, order: 1, col: C.neutral, op: 0.55 },
      { label: '5次', ratio: 1 / 5, order: 5, col: C.fault, op: 0.92 },
      { label: '7次', ratio: 1 / 7, order: 7, col: C.fault, op: 0.88 },
      { label: '11次', ratio: 1 / 11, order: 11, col: C.dim, op: 0.5 },
      { label: '13次', ratio: 1 / 13, order: 13, col: C.dim, op: 0.45 }
    ];
    bars.forEach((b, i) => {
      const bh = Math.max(1.5, fundH * b.ratio) * hp;
      const cxBar = 1376 + i * 96, x = cxBar - 28, base = 786;
      out += rr(x, base - bh, 56, bh, b.col, 'none', 0, 4, `opacity="${b.op}" data-harm-order="${b.order}" data-harm-ratio="${b.ratio.toFixed(4)}"`);
      out += txt(cxBar, base + 28, b.label, 'sans', 24, b.col, `font-weight="700" opacity="${(0.45 + 0.55 * hp).toFixed(2)}"`);
    });
    const j15iTok = [{ t: 'I', role: 'var' }, { t: '/', role: 'op' }, { t: 'I', role: 'var' }, { t: '1', role: 'sub' }];
    out += mathAtBox(j15iTok, { right: 1326, top: 704 }, { size: 26, fill: C.text, subRatio: 0.72, subDy: 5.2, attrs: 'data-math-id="J15_axis_i" data-j15-axis-i="1"' }).svg;
    out += txt(940, 800, '谐波频谱（1/h）', 'sans', 24, C.dim, 'text-anchor="start" font-weight="700" data-j15-harm-cap="1"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J16 换相失败、短路比与多馈入 ---------------- */
  S.J16 = function (t) {
    const sag = easeOut((t - 57.6) / 0.35);
    let out = baseBg(true);

    // Left panel: voltage sag & commutation failure
    out += panel(56, 78, 850, 774, C.fault);
    out += txt(92, 134, '交流母线电压骤降与换相失败', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    out += chip(804, 134, 168, 44, '逆变侧易发', C.fault, C.fault, '#0B1220', 24);

    const gx0 = 100, gx1 = 860, gyMid = 320, amp = 95;
    out += ln(gx0, gyMid, gx1, gyMid, '#2B405C', 2);
    let v = '';
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const xx = lerp(gx0, gx1, u);
      // dip envelope in middle time window
      const dip = (u > 0.32 && u < 0.72) ? sag * 0.68 : 0;
      const yy = gyMid - amp * (1 - dip) * Math.sin(u * 5 * Math.PI - t * 3);
      v += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${v}" fill="none" stroke="${sag > 0.3 ? C.fault : C.ps}" stroke-width="5" filter="url(#glowSoft)"/>`;
    if (sag > 0.05) {
      // sag shaded region
      out += `<rect x="${gx0 + (gx1 - gx0) * 0.32}" y="${gyMid - amp * 0.7}" width="${(gx1 - gx0) * 0.4}" height="${amp * 1.4}" fill="${C.fault}" opacity="${(0.1 * sag).toFixed(3)}"/>`;
      out += txt(gx0 + (gx1 - gx0) * 0.52, gyMid - amp - 26, '电压跌落', 'sans', 26, C.fault, 'font-weight="700"');
      // lightning bolt
      const lx = gx0 + (gx1 - gx0) * 0.42, ly = gyMid - amp - 74;
      out += `<polygon points="${lx},${ly - 20} ${lx + 34},${ly - 20} ${lx + 16},${ly + 10} ${lx + 42},${ly + 10} ${lx - 4},${ly + 62} ${lx + 8},${ly + 24} ${lx - 14},${ly + 24}" fill="${C.fault}" filter="url(#glowStrong)"/>`;
    }

    // Thyristor bridge strip below showing stuck valve
    out += rr(96, 476, 770, 240, '#0E1B2E', '#3B2833', 2, 14);
    for (let k = 0; k < 3; k++) {
      const fail = (k === 1 && sag > 0.2);
      const col = fail ? C.fault : (sag > 0.2 ? '#35516B' : C.pe);
      out += scrSymbol(210 + k * 250, 590, col, 1.05);
      if (fail) {
        out += `<path d="M150,640 L272,640" stroke="${C.fault}" stroke-width="9" opacity="0.65" filter="url(#glowStrong)"/>`;
      }
    }
    if (sag > 0.2) {
      out += chip(480, 766, 340, 58, '换相失败 · 阀失控', C.fault, C.fault, '#0B1220', 28);
    } else {
      out += txt(480, 770, 'LCC 换流桥依赖电网电压换相', 'sans', 26, C.dim, 'font-weight="500"');
    }

    // Right upper: SCR formula & gauge
    out += panel(944, 78, 920, 430, C.ps, 'data-j16-panel="upper"');
    const j16Tok = [{ t: 'SCR', role: 'label' }, { t: ' = ', role: 'op' }, { t: 'S', role: 'var' }, { t: 'ac', role: 'sub' }, { t: ' / ', role: 'op' }, { t: 'P', role: 'var' }, { t: 'd', role: 'sub' }];
    const j16f = mathAtBox(j16Tok, { left: 986, top: 100 }, { size: 44, fill: C.ps, subRatio: 0.72, subDy: 8.8, attrs: 'data-math-id="J16_scr"' });
    out += `<g data-j16-scr-formula="S_ac/P_d">${j16f.svg}</g>`;
    const j16sub = placeTxt('短路比 = 交流短路容量 / 直流功率', 'sans', 24, C.dim, 'font-weight="500" text-anchor="start" data-j16-sub="1"', { left: 986, top: j16f.bbox.y1 + 22 });
    out += j16sub.svg;

    const scrVal = lerp(4.5, 1.8, easeInOut((t - 58.5) / 2.0));
    const weak = scrVal < 2.0;
    const scol = weak ? C.fault : C.ps;
    const valStr = scrVal.toFixed(2);
    const mVal = measureTxt(valStr, 'mono', 68, '#FFFFFF', 'font-weight="500" text-anchor="start"');
    const valTop = j16sub.m.y1 + 18;
    const valBase = +(valTop - mVal.y0).toFixed(1);
    const valBoxBot = valTop + mVal.h;
    const barY = Math.round(valTop + mVal.h / 2 - 20);
    out += rr(990, barY, 300, 40, '#132036', '#2B405C', 2, 8, 'data-j16-bar-track="1"');
    out += rr(990, barY, 300 * clamp(scrVal / 5.0), 40, scol, 'none', 0, 6);
    const tickX = 990 + 300 * (2.0 / 5.0);
    out += ln(tickX, barY - 10, tickX, barY + 48, C.fault, 3.5, 'data-j16-thresh-tick="1"');
    const warnP = placeTxt('警戒线 2.0', 'sans', 26, C.fault, 'font-weight="700" text-anchor="middle" data-j16-warn-lbl="1"', { cx: tickX, top: barY + 48 + 10 });
    out += warnP.svg;
    out += txt(1326, valBase, valStr, 'mono', 68, scol, 'font-weight="500" filter="url(#glowSoft)" text-anchor="start" data-j16-val="1"');
    out += txt(1326 + mVal.w + 26, valBase, 'SCR', 'mono', 32, C.text, 'font-weight="500" text-anchor="start" data-j16-unit="1"');

    const line2P = placeTxt('直流输送功率增大 → 短路比下降', 'sans', 26, C.text, 'text-anchor="start" font-weight="700" data-j16-sub2="1"', { left: 986, top: Math.max(warnP.m.y1, valBoxBot) + 20 });
    out += line2P.svg;
    const stP = placeTxt(weak ? '弱受端电网 · 电压支撑不足' : '电网强度充足', 'sans', 30, weak ? C.fault : C.pe, 'text-anchor="start" font-weight="700" data-j16-status="1"', { left: 986, top: line2P.m.y1 + 18 });
    out += stP.svg;

    // Right bottom: multi-infeed UHV DC corridors into same AC bus
    out += panel(944, 530, 920, 322, C.uhv);
    out += txt(984, 588, '多馈入短路比 MISCR', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    out += txt(984, 632, '多回直流共用受端电网 · 电气耦合相互影响', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    const busX = 1640;
    for (let k = 0; k < 3; k++) {
      const yy = 666 + k * 60;
      // vermilion shell + cyan inner flow
      out += ln(1000, yy, busX, yy, C.uhv, 16, 'stroke-linecap="round" opacity="0.9"');
      out += `<line x1="1000" y1="${yy}" x2="${busX}" y2="${yy}" stroke="${C.pe}" stroke-width="4" stroke-dasharray="20 16" stroke-dashoffset="${(-t * 90).toFixed(1)}"/>`;
    }
    out += rr(busX, 638, 22, 172, C.ps, C.fusion, 2, 4);
    out += txt(busX + 48, 732, '受端交流电网', 'sans', 28, C.ps, 'text-anchor="start" font-weight="700"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J17 滚奏 11 击卡牌 ---------------- */
  S.J17 = function (t) {
    const base = B(30); // 61.5255
    const pTimes = ROLL_P.map(p => base + p * SIX);
    const cards = [
      { title: '短路比', kind: 'scr', cx: 280, cy: 380, rot: -12 },
      { title: '换相重叠角', kind: 'mu', cx: 610, cy: 330, rot: -6 },
      { title: '触发角', kind: 'alpha', cx: 960, cy: 310, rot: 0 },
      { title: '特征谐波', kind: 'h', cx: 1310, cy: 330, rot: 6 },
      { title: '多馈入短路比', kind: 'miscr', cx: 1640, cy: 380, rot: 12 }
    ];
    let out = baseBg(true);
    out += txt(960, 118, '两课共用的一套语言', 'serif', 42, C.ps, 'font-weight="900" letter-spacing="4"');

    const stackT = pTimes[10]; // p=14
    const stackP = easeInOut((t - stackT) / 0.14);

    if (stackP > 0.5) {
      out += `<ellipse cx="960" cy="520" rx="360" ry="200" fill="url(#goldBloom)" opacity="${(stackP * 0.8).toFixed(2)}"/>`;
    }

    cards.forEach((c, i) => {
      const appearT = pTimes[i];
      if (t < appearT) return;
      const ap = easeOut((t - appearT) / 0.12);
      const stampPIdx = [5, 6, 7, 8, 9][i];
      const stampT = pTimes[stampPIdx];
      const stamped = t >= stampT;

      const cx = lerp(c.cx, 960, stackP);
      const cy = lerp(c.cy, 520, stackP) + i * 4 * stackP;
      const rot = lerp(c.rot, 0, stackP);
      const w = lerp(330, 520, stackP), h = lerp(300, 260, stackP);
      const symCol = i % 2 === 0 ? C.ps : C.pe;

      out += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${ap.toFixed(3)})" data-j17-card="${i}">`;
      out += rr(-w / 2, -h / 2, w, h, '#0D1B2A', C.ps, 3, 20, 'filter="url(#glowSoft)" data-j17-card-bg="1"');
      out += rr(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 'none', C.ps, 1.2, 12, 'stroke-opacity="0.4"');

      const slotW = 56, slotH = 56, slotX = w / 2 - 77, slotY = -h / 2 + 18;
      const slotCx = slotX + slotW / 2, slotCy = slotY + slotH / 2;
      out += `<rect x="${slotX.toFixed(2)}" y="${slotY.toFixed(2)}" width="${slotW}" height="${slotH}" rx="10" fill="rgba(217,174,98,0.05)" stroke="${C.ps}" stroke-width="1.2" stroke-opacity="0.5" data-j17-stamp-slot="1"/>`;

      if (stackP <= 0.001 || i === 4) {
        const tP = placeTxt(c.title, 'sans', 28, C.text, 'font-weight="700" text-anchor="start" data-j17-title="1"', { left: -w / 2 + 24, cy: slotCy });
        out += tP.svg;

        let tok, mOpt;
        if (c.kind === 'scr') {
          tok = [{ t: 'SCR', role: 'label' }, { t: ' = ', role: 'op' }, { t: 'S', role: 'var' }, { t: 'ac', role: 'sub' }, { t: ' / ', role: 'op' }, { t: 'P', role: 'var' }, { t: 'd', role: 'sub' }];
          mOpt = { size: 32, fill: symCol, subRatio: 0.72, subDy: 6.4 };
        } else if (c.kind === 'mu') {
          tok = [{ t: 'μ', role: 'var' }]; mOpt = { size: 64, fill: symCol };
        } else if (c.kind === 'alpha') {
          tok = [{ t: 'α', role: 'var' }]; mOpt = { size: 64, fill: symCol };
        } else if (c.kind === 'h') {
          tok = [{ t: 'h', role: 'var' }, { t: ' = ', role: 'op' }, { t: '6', role: 'num' }, { t: 'k', role: 'var' }, { t: ' ± ', role: 'op' }, { t: '1', role: 'num' }];
          mOpt = { size: 32, fill: symCol };
        } else {
          tok = [{ t: 'MISCR', role: 'label' }]; mOpt = { size: 42, fill: symCol };
        }
        mOpt.attrs = `data-math-id="J17_f${i}" data-j17-formula="${i}"`;
        const bodyTop = slotY + slotH, bodyBot = h / 2 - 24;
        const fP = mathAtBox(tok, { cx: 0, cy: (bodyTop + bodyBot) / 2 }, mOpt);
        out += fP.svg;

        if (stamped) {
          const sdt = t - stampT;
          const sc = lerp(1.12, 1.0, easeOut(sdt / 0.12));
          const stOp = 1;
          out += `<g transform="translate(${slotCx.toFixed(2)} ${slotCy.toFixed(2)}) scale(${sc.toFixed(4)})" opacity="${stOp.toFixed(3)}" data-j17-stamp="1">`;
          out += `<circle r="21" fill="rgba(217,174,98,0.18)" stroke="${C.ps}" stroke-width="2.8"/>`;
          out += `<circle r="15.5" fill="none" stroke="${C.ps}" stroke-width="1.3"/>`;
          out += `<polyline points="-8,0.5 -2.5,6.5 9,-7" fill="none" stroke="${C.ps}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
          out += `</g>`;
        }
      }
      out += `</g>`;
    });

    out += finishOverlay();
    return out;
  };

  /* ---------------- J18 P-V 曲线与 STATCOM ---------------- */
  S.J18 = function (t) {
    // Reactive support factor k: 0 before 65.0s -> 1 by 66.4s (STATCOM injects after operating point nears nose at 64.714s)
    const k = easeInOut((t - 65.0) / 1.4);
    let out = baseBg(true);
    out += txt(84, 88, '电压稳定分析 · P-U 曲线', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    out += chip(1640, 80, 340, 56, 'STATCOM 无功支撑', C.pe, C.pe, '#0B1220', 26);

    // Plot origin & bounds (x = P, y = U)
    const ox = 230, oy = 766, plotW = 1040, plotH = 590;
    out += rr(84, 116, 1260, 726, '#0B1322', '#253954', 2, 18);

    // Axes
    out += ln(ox, oy, ox + plotW + 16, oy, C.text, 3);
    out += ln(ox, oy, ox, oy - plotH, C.text, 3);
    out += `<polygon points="${ox + plotW + 30},${oy} ${ox + plotW + 12},${oy - 9} ${ox + plotW + 12},${oy + 9}" fill="${C.text}"/>`;
    out += `<polygon points="${ox},${oy - plotH - 14} ${ox - 9},${oy - plotH + 4} ${ox + 9},${oy - plotH + 4}" fill="${C.text}"/>`;
    out += txt(ox + plotW * 0.38, 826, '有功功率 P（负荷）', 'sans', 28, C.text, 'font-weight="700"');
    out += txt(ox + 36, 154, '母线电压 U', 'sans', 28, C.text, 'text-anchor="start" font-weight="700"');

    // Standard P-V nose curve: x = P (horizontal right), y = U (vertical up).
    // P(lam) = Pm*(1-(lam-1)^2): peaks at nose (lam=1) and decreases after -> lower branch goes down-left.
    // screen y(lam) = yHigh + dY*lam^1.4 increases monotonically -> U decreases from high-voltage top-left.
    const makeCurve = (kSup) => {
      const Pm = 540 * (1.0 + 0.56 * kSup);
      const yHigh = 212;
      const dY = 278 * (1.0 - 0.14 * kSup);
      const pt = lam => {
        const P = Pm * (1 - (lam - 1) * (lam - 1));
        const y = yHigh + dY * Math.pow(Math.max(0, lam), 1.4);
        return [ox + 54 + P, y];
      };
      const buildD = (a, b) => {
        let d = '';
        for (let i = 0; i <= 90; i++) {
          const lam = lerp(a, b, i / 90);
          const [x, y] = pt(lam);
          d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
        }
        return d;
      };
      const nose = pt(1.0);
      return { pt, stableD: buildD(0, 1.0), lowD: buildD(1.0, 1.60), nose, xNose: nose[0] };
    };

    const c0 = makeCurve(0);
    const cNew = makeCurve(k);
    if (k > 0.02) {
      out += `<path d="${c0.stableD}" fill="none" stroke="${C.ps}" stroke-width="2.5" stroke-dasharray="8 9" opacity="0.4"/>`;
      out += `<path d="${c0.lowD}" fill="none" stroke="${C.fault}" stroke-width="2.5" stroke-dasharray="8 9" opacity="0.28"/>`;
    }
    out += `<path d="${cNew.lowD}" fill="none" stroke="${C.fault}" stroke-width="4.5" stroke-dasharray="10 9" opacity="0.88"/>`;
    out += `<path d="${cNew.stableD}" fill="none" stroke="${C.ps}" stroke-width="6" filter="url(#glowSoft)"/>`;

    // Clean legend at top-right interior of plot (above curve)
    out += `<line x1="742" y1="164" x2="788" y2="164" stroke="${C.ps}" stroke-width="5" stroke-linecap="round"/>`;
    out += txt(800, 173, '高电压稳定分支', 'sans', 24, C.ps, 'text-anchor="start" font-weight="700"');
    out += `<line x1="1036" y1="164" x2="1082" y2="164" stroke="${C.fault}" stroke-width="4" stroke-dasharray="8 6"/>`;
    out += txt(1094, 173, '失稳低电压分支', 'sans', 24, C.fault, 'text-anchor="start" font-weight="700"');

    // Nose P_max vertical projection to x-axis
    out += `<line x1="${cNew.xNose.toFixed(1)}" y1="${cNew.nose[1].toFixed(1)}" x2="${cNew.xNose.toFixed(1)}" y2="${oy}" stroke="${C.ps}" stroke-width="2.2" stroke-dasharray="8 8" opacity="0.8"/>`;
    out += txt(cNew.xNose, oy + 34, 'Pmax', 'mono', 26, C.ps, 'font-weight="500"');
    const noseLblX = cNew.xNose - 24, noseLblY = cNew.nose[1] + 52;
    out += rr(noseLblX - 216, noseLblY - 29, 228, 40, '#0B1322', 'none', 0, 7, 'opacity="0.88"');
    out += txt(noseLblX, noseLblY, '电压稳定极限功率', 'sans', 26, C.ps, 'text-anchor="end" font-weight="700" style="paint-order:stroke;stroke:#0B1322;stroke-width:5px;"');

    // Operating point: physical-state color by P/Pmax (<0.90 gold, 0.90..0.98 amber, >=0.98 crimson critical; STATCOM expansion -> cyan)
    const lamApproach = lerp(0.08, 0.965, easeInOut(clamp((t - 63.65) / 1.15)));
    const lamOp = lamApproach - 0.24 * k;
    const [bx, by] = cNew.pt(lamOp);
    const pMaxNow = cNew.nose[0] - (ox + 54);
    const pRatio = (bx - (ox + 54)) / pMaxNow;
    const statcomExpanded = (t >= 64.95 && k > 0.001);
    let opState, ballCol;
    if (statcomExpanded) {
      opState = 'stabilized';
      ballCol = C.pe;
    } else if (pRatio >= 0.995) {
      opState = 'critical';
      ballCol = C.fault;
    } else if (pRatio >= 0.86) {
      opState = 'warning';
      ballCol = mixColor(C.ps, '#F5A623', clamp((pRatio - 0.86) / (0.995 - 0.86)));
    } else {
      opState = 'stable';
      ballCol = C.ps;
    }
    out += `<g data-op-group="1" data-p-ratio="${pRatio.toFixed(4)}" data-op-state="${opState}" data-op-color="${ballCol}">`;
    out += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="15" fill="${ballCol}" stroke="${C.fusion}" stroke-width="3.5" filter="url(#glowStrong)" data-op-ball="1"/>`;
    out += txt(bx - 24, by - 20, '运行点', 'sans', 24, ballCol, 'text-anchor="end" font-weight="700" style="paint-order:stroke;stroke:#0B1322;stroke-width:6px;"');
    out += `</g>`;

    // Right panel: STATCOM device + +Q injection arrow into bus
    out += panel(1384, 116, 476, 726, C.pe);
    out += txt(1622, 176, '并联无功补偿装置', 'sans', 28, C.text, 'font-weight="700"');
    // AC bus line at top of right panel (y=320)
    out += ln(1436, 320, 1808, 320, C.ps, 8, 'stroke-linecap="round"');
    out += txt(1622, 296, '电网母线', 'sans', 24, C.ps, 'font-weight="700"');
    // STATCOM unit box
    out += rr(1506, 580, 232, 150, '#10263A', C.pe, 3, 16, 'filter="url(#glowSoft)"');
    out += txt(1622, 646, 'STATCOM', 'mono', 32, C.pe, 'font-weight="500"');
    out += txt(1622, 694, '静止同步补偿器', 'sans', 24, C.text, 'font-weight="700"');
    // Vertical connection & upward +Q arrow (from STATCOM up to bus)
    const qUp = easeOut((t - 64.95) / 0.35);
    out += ln(1622, 580, 1622, 320, C.pe, 5, 'opacity="0.5"');
    if (qUp > 0.01) {
      const yStart = lerp(566, 404, qUp), yEnd = 336;
      out += arrowHead(1622, yStart, 1622, yEnd, C.pe, 16, 32);
      for (let i = 0; i < 3; i++) {
        const py = lerp(560, 348, ((t * 1.4 + i / 3) % 1));
        out += circ(1622, py, 6, C.fusion);
      }
      out += txt(1646, 466, '+Q 无功注入', 'sans', 28, C.pe, 'text-anchor="start" font-weight="700"');
    } else {
      out += txt(1622, 456, '待命', 'sans', 26, C.dim, 'font-weight="500"');
    }
    out += txt(1622, 788, k > 0.5 ? '注入容性无功 → 抬高极限' : '负荷接近极限', 'sans', 26, k > 0.5 ? C.pe : C.dim, 'font-weight="700"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J19 1965 北美大停电与三道防线 ---------------- */
  S.J19 = function (t) {
    const ex = window.MAPDATA.extra_maps;
    const mp = regionalMapper(ex.na_e_bb, ex.na_e_ref, [60, 80, 1310, 768]);
    let out = baseBg(true);
    out += rr(40, 64, 1340, 790, '#0B1526', '#1D2E48', 2, 20);

    out += mp.groupOpen + pathsG(ex.na_e_land, '#162236', '#42587A', 1.6) + mp.groupClose;
    out += mp.groupOpen + pathsG(ex.na_e_lakes, '#0B1B30', '#2B4A6E', 1.6) + mp.groupClose;

    const darkP = easeInOut((t - 69.495) / 1.2);
    const shieldP = easeOut((t - 70.558) / 0.85);
    const darkCx = mp.toS(-74.8, 42.2)[0], darkCy = mp.toS(-74.8, 42.2)[1];

    // Supply-region area glows (southern Ontario / NY / New England): warm lit -> flash crimson -> soft extinguish; faint outer halo stays
    const regGlows = [
      { c: mp.toS(-80.4, 43.2), rx: 118, ry: 70, localLoss: 0.55 },
      { c: mp.toS(-75.6, 42.8), rx: 160, ry: 96, localLoss: 1.0 },
      { c: mp.toS(-71.8, 42.7), rx: 98, ry: 108, localLoss: 1.0 }
    ];
    const flashP = easeOut((t - 68.964) / 0.25) * (1 - easeInOut((t - 70.15) / 0.95));
    const flashPulse = 0.72 + 0.28 * Math.sin(t * 18);
    out += `<g data-j19-region-glows="1">`;
    // Faint persistent outer contrast halo (periphery keeps subtle warm glow)
    out += `<ellipse cx="${(darkCx - 40).toFixed(1)}" cy="${(darkCy - 10).toFixed(1)}" rx="430" ry="270" fill="url(#mapGoldGlow)" opacity="0.11"/>`;
    regGlows.forEach(g => {
      const fadeLoss = 1 - (0.85 * g.localLoss) * easeInOut((t - 69.495) / 1.35);
      out += `<ellipse cx="${g.c[0].toFixed(1)}" cy="${g.c[1].toFixed(1)}" rx="${g.rx}" ry="${g.ry}" fill="url(#mapGoldGlow)" opacity="${(0.26 * fadeLoss).toFixed(3)}"/>`;
      if (flashP > 0.01) {
        out += `<ellipse cx="${g.c[0].toFixed(1)}" cy="${g.c[1].toFixed(1)}" rx="${g.rx}" ry="${g.ry}" fill="url(#mapRedGlow)" opacity="${(0.28 * flashP * flashPulse * (0.35 + 0.65 * g.localLoss)).toFixed(3)}"/>`;
      }
    });
    out += `</g>`;

    const Nia = mp.toS(-79.07, 43.08);
    const dests = [
      [-79.38, 43.65], [-78.88, 42.89], [-74.01, 40.71], [-73.57, 45.50], [-76.4, 42.6]
    ].map(([lon, lat]) => mp.toS(lon, lat));

    dests.forEach(([x, y], i) => {
      const tripT = 69.495 + i * (1.063 / 5);
      const tripped = t >= tripT;
      const overload = t >= 68.964 && !tripped;
      const col = tripped ? '#3A2432' : (overload ? C.fault : C.ps);
      out += ln(Nia[0], Nia[1], x, y, col, tripped ? 3 : 6, tripped ? 'stroke-dasharray="8 16" opacity="0.5"' : `opacity="${overload ? 0.95 : 0.8}"`);
    });

    // Soft feathered darkening field (radial gradient, no hard circular cut edge); radius monotonic so dark zone never rebounds
    const rDark = lerp(0, 250, darkP);
    if (darkP > 0.005) {
      out += `<ellipse cx="${darkCx.toFixed(1)}" cy="${darkCy.toFixed(1)}" rx="${(rDark * 1.42).toFixed(1)}" ry="${(rDark * 1.24).toFixed(1)}" fill="url(#mapDarkSoft)" opacity="${(0.96 - 0.12 * shieldP).toFixed(3)}" data-j19-dark-veil="1"/>`;
    }

    // City lights: once darkened, stay darkened to end of shot (zero pre-cut re-flash)
    const cities = [
      [-79.38, 43.65], [-75.69, 45.42], [-73.57, 45.50], [-74.01, 40.71], [-71.06, 42.36],
      [-77.0, 39.2], [-77.4, 43.15], [-76.15, 43.05], [-78.88, 42.89], [-72.55, 42.5],
      [-72.7, 41.4], [-71.4, 41.8], [-70.3, 43.6], [-70.9, 43.2], [-73.75, 42.65],
      [-80.2, 43.4], [-81.7, 41.5], [-79.9, 42.5], [-74.9, 44.0], [-75.2, 44.6],
      [-73.2, 43.5], [-72.1, 44.0], [-71.6, 44.2], [-69.2, 44.3], [-76.8, 41.8]
    ];
    let litCount = 0, darkCount = 0;
    cities.forEach(([lon, lat], i) => {
      const [x, y] = mp.toS(lon, lat);
      const dDist = Math.hypot(x - darkCx, y - darkCy);
      const inDark = darkP > 0.1 && dDist < rDark * 0.96;
      if (inDark) {
        darkCount++;
        out += circ(x, y, 3, '#2A3648', 'none', 0, 'opacity="0.45"');
      } else {
        litCount++;
        out += circ(x, y, 6.5, C.fusion, 'none', 0, 'opacity="0.95" filter="url(#glowSoft)"');
      }
    });

    const tripNow = t >= 68.964;
    out += circ(Nia[0], Nia[1], 16, tripNow ? C.fault : C.ps, C.fusion, 3, 'filter="url(#glowStrong)"');
    if (tripNow) {
      const fl = 0.5 + 0.5 * Math.sin(t * 30);
      out += circ(Nia[0], Nia[1], 26 + 10 * fl, 'none', C.fault, 3, `opacity="${fl.toFixed(2)}"`);
    }
    {
      const ncx = Nia[0] - 178, ncy = Nia[1] - 64;
      out += `<line x1="${ncx + 132}" y1="${ncy + 14}" x2="${Nia[0] - 27}" y2="${Nia[1] - 14}" stroke="${C.neutral}" stroke-width="2" opacity="0.8"/>`;
      out += `<g data-nia-card="1">`;
      out += rr(ncx - 132, ncy - 44, 264, 88, '#0B1220', tripNow ? C.fault : C.ps, 2, 10, 'opacity="0.94"');
      out += txt(ncx, ncy - 8, '尼亚加拉 · 安大略', 'sans', 24, C.text, 'font-weight="700"');
      out += txt(ncx, ncy + 29, 'Niagara, ON', 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
    }
    out += `<g opacity="0.45">`;
    out += txt(1060, 186, '加拿大', 'sans', 24, C.dim, 'font-weight="700"');
    out += txt(1060, 224, 'Canada', 'sans', 24, C.dim, 'font-weight="500"');
    out += txt(200, 654, '美国', 'sans', 24, C.dim, 'font-weight="700"');
    out += txt(200, 692, 'United States', 'sans', 24, C.dim, 'font-weight="500"');
    out += `</g>`;

    // Three golden defense arcs hold perimeter (already-darkened cities stay dark underneath)
    if (shieldP > 0.01) {
      const scx = mp.toS(-77.8, 42.6)[0], scy = mp.toS(-77.8, 42.6)[1];
      [300, 350, 400].forEach((rad, i) => {
        const r = lerp(120, rad, shieldP);
        out += `<path d="M${scx + r * Math.cos(-1.15)},${scy + r * Math.sin(-1.15)} A${r},${r} 0 0 1 ${scx + r * Math.cos(1.35)},${scy + r * Math.sin(1.35)}" fill="none" stroke="${C.ps}" stroke-width="6" opacity="${(0.85 - i * 0.15).toFixed(2)}" filter="url(#glowSoft)"/>`;
      });
    }

    out += panel(1400, 80, 480, 380, C.ps);
    out += txt(1436, 140, '三道防线 · 保住大网', 'sans', 32, C.ps, 'text-anchor="start" font-weight="700"');
    const defs = [
      { n: '①', t: '继电保护隔离', time: 70.558 },
      { n: '②', t: '安控平衡功率', time: 70.85 },
      { n: '③', t: '解列与紧急控制', time: 71.14 }
    ];
    defs.forEach((d, i) => {
      const p = easeOut((t - d.time) / 0.4);
      out += rr(1436, 178 + i * 92, 408, 74, '#132036', C.ps, 2, 12, `opacity="${(0.3 + 0.7 * p).toFixed(2)}"`);
      out += txt(1476, 226 + i * 92, d.n, 'sans', 28, C.ps, 'font-weight="700"');
      out += txt(1524, 226 + i * 92, d.t, 'sans', 28, C.text, 'text-anchor="start" font-weight="700"');
    });

    // Right bottom panel: Northeast Blackout bilingual details & reliability organizations (NPCC 1966, NERC 1968 verified)
    out += panel(1400, 492, 480, 352, C.neutral);
    out += txt(1436, 546, '1965 北美大停电', 'sans', 30, C.text, 'text-anchor="start" font-weight="700"');
    out += txt(1436, 590, 'Northeast Blackout (Nov 9, 1965)', 'sans', 24, C.fusion, 'text-anchor="start" font-weight="500"');
    out += txt(1436, 632, 'Ontario / NY / New England', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += txt(1436, 676, '单点误动 → 连锁过载', 'sans', 26, C.fault, 'text-anchor="start" font-weight="700"');
    out += txt(1436, 720, 'Led to NPCC / NERC', 'sans', 24, C.pe, 'text-anchor="start" font-weight="700"');
    out += txt(1436, 762, 'NPCC → NERC · 1966 / 1968', 'sans', 24, C.ps, 'text-anchor="start" font-weight="500"');
    out += txt(1436, 806, '暖白灯火 · 金环安全防线', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');

    out += finishOverlay();
    return out;
  };
  /* ---------------- J20 设问过渡：距离再拉大 ---------------- */
  S.J20 = function (t) {
    const u = t - 72.1537;
    const z = lerp(1.2, 0.88, easeInOut(u / 3.8));
    let out = baseBg(true);
    out += `<g transform="translate(960 480) scale(${z.toFixed(4)}) translate(-960 -480)">`;
    // Big curved earth horizon (shallow, above subtitle zone with margin)
    out += `<path d="M-200,780 Q960,650 2120,780 L2120,1300 L-200,1300 Z" fill="#0D192C" stroke="#2C4A6E" stroke-width="3"/>`;
    out += `<path d="M-200,780 Q960,650 2120,780" fill="none" stroke="${C.pe}" stroke-width="3" opacity="0.3"/>`;

    // Very long UHV corridor arc raised well above subtitle zone (vermilion shell + cyan core)
    out += `<path d="M260,648 Q960,500 1660,644" fill="none" stroke="${C.uhv}" stroke-width="12" stroke-linecap="round" filter="url(#glowSoft)"/>`;
    out += `<path d="M260,648 Q960,500 1660,644" fill="none" stroke="${C.pe}" stroke-width="3.5" stroke-dasharray="16 14" stroke-dashoffset="${(-t * 80).toFixed(1)}"/>`;
    // Two distant converter beacons
    [[260, 648], [1660, 644]].forEach(([x, yy]) => {
      out += circ(x, yy, 14, C.uhv, C.fusion, 3, 'filter="url(#glowStrong)"');
    });

    // Small gold shield emblem hovering above corridor (clear of title & corridor)
    const sx = 420, sy = 478;
    out += `<g transform="translate(${sx} ${sy})" data-qc-fg="j20-shield">`;
    out += `<path d="M0,-86 L80,-56 L80,14 C80,62 34,94 0,112 C-34,94 -80,62 -80,14 L-80,-56 Z" fill="#172236" stroke="${C.ps}" stroke-width="4"/>`;
    out += `<polyline points="-28,8 -6,30 34,-20" fill="none" stroke="${C.ps}" stroke-width="7" stroke-linecap="round"/>`;
    out += `</g>`;
    out += `</g>`;

    // Central big gold question (60px serif)
    out += `<ellipse cx="960" cy="310" rx="820" ry="130" fill="#05080F" opacity="0.5"/>`;
    out += txt(960, 330, '距离拉到上千公里，怎么守住稳定？', 'serif', 60, C.ps, 'font-weight="900" letter-spacing="2" filter="url(#textGlow)"');

    // Distance ruler & rolling km readout (moved up 78px to y=668..752, readout cleanly inside box)
    const dKm = t < 73.6 ? lerp(100, 1000, easeInOut((t - 72.2) / 1.4)) : lerp(1000, 2000, easeInOut((t - 73.6) / 1.6));
    out += rr(450, 668, 1020, 84, '#0B1220', '#3A4F6E', 2, 14, 'data-qc-ruler-box="1"');
    out += ln(510, 712, 1190, 712, C.neutral, 3);
    for (let i = 0; i <= 10; i++) {
      const xx = 510 + i * 68;
      out += ln(xx, 712, xx, i % 5 === 0 ? 688 : 700, C.neutral, 2.5);
    }
    const pxPos = lerp(510, 1190, dKm / 2000);
    out += circ(pxPos, 712, 10, C.ps, C.fusion, 2);
    out += txt(1320, 724, Math.round(dKm).toLocaleString('en-US') + ' km', 'mono', 36, C.ps, 'font-weight="500"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J21 北美 735 与 765 kV ---------------- */
  S.J21 = function (t) {
    const ex = window.MAPDATA.extra_maps;
    const mp = regionalMapper(ex.na_full_bb, ex.na_full_ref, [150, 80, 1620, 770]);
    let out = baseBg(true);
    out += rr(60, 52, 1800, 800, '#0A1424', '#1D2E48', 2, 20);

    for (let lon = -120; lon <= -65; lon += 10) {
      const [x] = mp.toS(lon, 40);
      out += ln(x, 60, x, 844, '#12233A', 1.2);
    }
    for (let lat = 30; lat <= 55; lat += 10) {
      const [, y] = mp.toS(-95, lat);
      out += ln(70, y, 1850, y, '#12233A', 1.2);
    }

    out += mp.groupOpen + pathsG(ex.na_full_land, '#152136', '#42597A', 1.8) + mp.groupClose;
    out += mp.groupOpen + pathsG(ex.na_full_lakes, '#0B1B30', '#2B4A6E', 1.5) + mp.groupClose;

    const p735 = easeOut((t - 76.405) / 0.9);
    const p765 = easeOut((t - 78.531) / 0.8);
    const bpaP = easeOut((t - 79.594) / 0.3);

    // Map area highlights (drawn under lines, labels & borders remain crisp on top)
    const p735a = mp.toS(-64.3, 51.5), p735b = mp.toS(-73.6, 45.5);
    if (p735 > 0.01) {
      const mx = (p735a[0] + p735b[0]) / 2, my = (p735a[1] + p735b[1]) / 2;
      const angDeg = Math.atan2(p735b[1] - p735a[1], p735b[0] - p735a[0]) * 180 / Math.PI;
      out += `<ellipse cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" rx="152" ry="64" transform="rotate(${angDeg.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})" fill="url(#mapGoldGlow)" opacity="${(0.28 * p735).toFixed(3)}" data-j21-qc-glow="1"/>`;
    }
    if (p765 > 0.01) {
      // AEP 765 kV corridor coverage (official AEP 765 kV spans six states; no unverified seven-state claim)
      const aepAreaLL = [[-88.4, 42.4], [-84.0, 42.9], [-80.5, 42.4], [-76.4, 41.2], [-77.1, 38.3], [-81.8, 37.0], [-87.4, 37.8]];
      const aepPts = aepAreaLL.map(([lo, la]) => mp.toS(lo, la)).map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      out += `<polygon points="${aepPts}" fill="#D9AE62" fill-opacity="${(0.13 * p765).toFixed(3)}" stroke="#D9AE62" stroke-opacity="${(0.26 * p765).toFixed(3)}" stroke-width="2" stroke-linejoin="round" filter="url(#glowSoft)" data-j21-aep-area="1"/>`;
    }
    if (bpaP > 0.01) {
      const [bpx, bpy] = mp.toS(-121.6, 46.2);
      out += `<ellipse cx="${bpx.toFixed(1)}" cy="${bpy.toFixed(1)}" rx="104" ry="92" fill="url(#mapSilverGlow)" opacity="${(0.22 * bpaP).toFixed(3)}" data-j21-bpa-silver="1"/>`;
    }

    // Quebec 735 kV corridor (Manicouagan -> Montreal), gold AC
    if (p735 > 0.01) {
      out += `<ellipse cx="${p735a[0]}" cy="${p735a[1]}" rx="110" ry="80" fill="url(#goldBloom)" opacity="${p735}"/>`;
      out += `<line x1="${p735a[0]}" y1="${p735a[1]}" x2="${lerp(p735a[0], p735b[0], p735)}" y2="${lerp(p735a[1], p735b[1], p735)}" stroke="${C.ps}" stroke-width="10" stroke-linecap="round" filter="url(#glowStrong)"/>`;
      out += `<line x1="${p735a[0]}" y1="${p735a[1]}" x2="${lerp(p735a[0], p735b[0], p735)}" y2="${lerp(p735a[1], p735b[1], p735)}" stroke="${C.fusion}" stroke-width="3" stroke-linecap="round"/>`;
      out += circ(p735a[0], p735a[1], 10, C.ps, C.fusion, 2) + circ(p735b[0], p735b[1], 10, C.ps, C.fusion, 2);
    }

    // AEP 765 kV grid mesh, warm gold AC
    if (p765 > 0.01) {
      const meshLL = [[-86.2, 41.5], [-81.2, 41.0], [-80.3, 40.5], [-76.9, 40.8], [-78.5, 39.3], [-81.5, 38.8], [-84.4, 39.5], [-86.2, 41.5], [-81.2, 41.0]];
      const pts = meshLL.map(([lon, lat]) => mp.toS(lon, lat));
      out += `<g opacity="${p765}">`;
      for (let i = 0; i < pts.length - 1; i++) {
        out += ln(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], C.ps, 8, 'stroke-linecap="round" filter="url(#glowStrong)"');
        out += ln(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], C.fusion, 2.5, 'stroke-linecap="round"');
      }
      pts.forEach(([x, y]) => { out += circ(x, y, 7, C.ps, C.fusion, 2); });
      out += `</g>`;
    }

    // BPA / U.S. DOE card above node over Pacific, with vertical clean leader and Big Eddy site tag
    if (bpaP > 0.01) {
      const [bx, by] = mp.toS(-121.2, 45.6);
      out += `<g opacity="${bpaP}">`;
      out += `<line x1="${bx.toFixed(1)}" y1="264" x2="${bx.toFixed(1)}" y2="${(by - 12).toFixed(1)}" stroke="${C.neutral}" stroke-width="2.2"/>`;
      out += circ(bx, by, 10, C.neutral, C.text, 2.5);
      out += `<g data-bpa-card="1">`;
      out += rr(64, 100, 560, 164, '#0B1220', C.neutral, 1.8, 12, 'opacity="0.96"');
      out += txt(344, 140, 'BPA · 邦纳维尔电力局（美国能源部下属）', 'sans', 24, C.text, 'font-weight="700"');
      out += txt(344, 182, 'U.S. DOE · Bonneville Power Administration', 'sans', 24, C.fusion, 'font-weight="500"');
      out += txt(344, 224, 'Big Eddy Test Site · Oregon', 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
      out += `</g>`;
    }

    // 跨州规划分散 dashed box & clock + Fragmented Interstate Planning card (zero overlap)
    const zOp = easeOut((t - 79.6) / 0.4);
    if (zOp > 0.01) {
      const a = mp.toS(-105.0, 46.5), b = mp.toS(-96.0, 36.5);
      out += `<g opacity="${zOp}">`;
      out += rr(a[0], a[1], b[0] - a[0], b[1] - a[1], 'rgba(154,167,189,0.06)', C.neutral, 2.5, 12, 'stroke-dasharray="14 10"');
      const ccx = 640, ccy = 552;
      out += circ(ccx, ccy, 26, '#0B1220', C.neutral, 3);
      out += ln(ccx, ccy, ccx, ccy - 15, C.text, 3) + ln(ccx, ccy, ccx + 12, ccy + 6, C.text, 3);
      out += `<line x1="${ccx}" y1="${ccy + 28}" x2="${ccx}" y2="652" stroke="${C.neutral}" stroke-width="2" stroke-dasharray="5 6" opacity="0.7"/>`;
      out += `<g data-qc-cross-card="1">`;
      out += rr(596, 652, 440, 104, '#0B1220', C.neutral, 2, 12, 'opacity="0.96"');
      out += txt(816, 694, '跨州规划分散', 'sans', 26, C.text, 'font-weight="700"');
      out += txt(816, 734, 'Fragmented Interstate Planning', 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
      out += `</g>`;
    }

    if (p735 > 0.3) {
      const m735x = (p735a[0] + p735b[0]) / 2, m735y = (p735a[1] + p735b[1]) / 2;
      out += `<g opacity="${p735}">`;
      out += `<line x1="${m735x.toFixed(1)}" y1="${m735y.toFixed(1)}" x2="1406" y2="170" stroke="${C.ps}" stroke-width="2" opacity="0.8"/>`;
      out += `<g data-bi-card="k735">`;
      out += panel(1406, 96, 440, 188, C.ps);
      out += txt(1626, 144, '735 kV', 'mono', 34, C.ps, 'font-weight="500"');
      out += txt(1626, 186, '魁北克水电 · 1965', 'sans', 24, C.text, 'font-weight="700"');
      out += txt(1626, 222, 'Hydro-Québec (Québec)', 'sans', 24, C.dim, 'font-weight="500"');
      out += txt(1626, 258, 'Manicouagan–Montréal Corridor', 'sans', 24, C.pe, 'font-weight="500"');
      out += `</g>`;
      out += `</g>`;
    }
    if (p765 > 0.3) {
      const midP = mp.toS(-80.0, 40.2);
      out += `<g opacity="${p765}">`;
      out += `<polyline points="${(midP[0] + 14).toFixed(1)},${midP[1].toFixed(1)} 1378,${midP[1].toFixed(1)} 1378,670 1406,670" fill="none" stroke="${C.ps}" stroke-width="2" opacity="0.8"/>`;
      out += `<g data-bi-card="k765">`;
      out += panel(1406, 574, 440, 192, C.ps);
      out += txt(1626, 618, '765 kV', 'mono', 34, C.ps, 'font-weight="500"');
      out += txt(1626, 658, '1969 首投 · 美国电力公司', 'sans', 24, C.text, 'font-weight="700"');
      out += txt(1626, 694, 'American Electric Power (AEP)', 'sans', 24, C.dim, 'font-weight="500"');
      out += txt(1626, 730, '765 kV AC Backbone', 'sans', 24, C.pe, 'font-weight="500"');
      out += `</g>`;
      out += `</g>`;
    }
    out += `<g opacity="0.42">`;
    out += txt(940, 192, '加拿大', 'sans', 24, C.dim, 'font-weight="700"');
    out += txt(940, 230, 'Canada', 'sans', 24, C.dim, 'font-weight="500"');
    out += txt(1122, 624, '美国', 'sans', 24, C.dim, 'font-weight="700"');
    out += txt(1122, 662, 'United States', 'sans', 24, C.dim, 'font-weight="500"');
    out += `</g>`;

    out += txt(88, 828, '北美交流骨干网示意（暖金均为交流走廊）', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += finishOverlay();
    return out;
  };
  /* ---------------- J22 苏联 1150 kV 褪色降压 ---------------- */
  S.J22 = function (t) {
    const ex = window.MAPDATA.extra_maps;
    const mp = regionalMapper(ex.su_bb, ex.su_ref, [90, 100, 1740, 740]);
    let out = baseBg(true);
    out += rr(50, 64, 1820, 788, '#0A1424', '#1D2E48', 2, 20);

    // Land: draw all base land then Russia outline subtle for country context
    out += mp.groupOpen + pathsG(ex.su_land, '#152136', '#3E5474', 1.8) + mp.groupClose;

    // Industrial belt area glow along Ekibastuz-Kokshetau-Kostanay-Chelyabinsk: warm orange -> cool grey-blue after 1992
    const beltFade = easeInOut((t - 83.313) / 0.9);
    const beltNodes = [mp.toS(75.32, 51.72), mp.toS(69.38, 53.28), mp.toS(63.62, 53.22), mp.toS(61.40, 55.16)];
    const beltD = `M${beltNodes[0][0].toFixed(1)},${beltNodes[0][1].toFixed(1)} L${beltNodes[1][0].toFixed(1)},${beltNodes[1][1].toFixed(1)} L${beltNodes[2][0].toFixed(1)},${beltNodes[2][1].toFixed(1)} L${beltNodes[3][0].toFixed(1)},${beltNodes[3][1].toFixed(1)}`;
    out += `<g data-j22-belt-warm="1" opacity="${(1 - beltFade).toFixed(3)}" filter="url(#glowSoft)">`;
    out += `<path d="${beltD}" fill="none" stroke="#F26649" stroke-width="118" stroke-linejoin="round" stroke-linecap="round" opacity="0.11"/>`;
    out += `<path d="${beltD}" fill="none" stroke="#D9AE62" stroke-width="56" stroke-linejoin="round" stroke-linecap="round" opacity="0.09"/>`;
    out += `</g>`;
    out += `<g data-j22-belt-cool="1" opacity="${beltFade.toFixed(3)}" filter="url(#glowSoft)">`;
    out += `<path d="${beltD}" fill="none" stroke="#5D789E" stroke-width="118" stroke-linejoin="round" stroke-linecap="round" opacity="0.14"/>`;
    out += `<path d="${beltD}" fill="none" stroke="#3E5575" stroke-width="56" stroke-linejoin="round" stroke-linecap="round" opacity="0.14"/>`;
    out += `</g>`;

    const Ekb = mp.toS(75.32, 51.72); // 埃基巴斯图兹
    const Kok = mp.toS(69.38, 53.28); // 科克舍套
    const Kos = mp.toS(63.62, 53.22); // 库斯塔奈
    const Che = mp.toS(61.40, 55.16); // 车里雅宾斯克

    // White border line indicating USSR dissolution after 82.782s (schematic national boundary label)
    const borP = easeOut((t - 82.782) / 0.5);
    if (borP > 0.01) {
      const borderPts = [[55.4, 53.4], [60.2, 52.9], [65.2, 54.3], [70.2, 55.1], [76.2, 54.5], [82.2, 50.6], [85.6, 49.8]];
      const bpts = borderPts.map(([lo, la]) => mp.toS(lo, la));
      let bd = `M${bpts[0][0]},${bpts[0][1]}`;
      bpts.forEach(p => { bd += `L${p[0]},${p[1]}`; });
      out += `<path d="${bd}" fill="none" stroke="#ECEAF2" stroke-width="3" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - borP)}" opacity="0.85"/>`;
      out += txt(bpts[5][0] + 12, bpts[5][1] - 26, '国界示意', 'sans', 24, C.text, 'font-weight="500" opacity="0.85"');
    }

    // Trunk polyline Kos -> Kok -> Ekb
    const p1 = Ekb, p2 = Kok, p3 = Kos;
    // smooth path via two segments with slight curves
    const trunkD = `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]} L${p3[0]},${p3[1]}`;
    // Draw-in progress over 80.656 -> 81.718
    const growP = easeInOut((t - 80.656) / 1.0628);
    // Base dim grey-blue line (shows faded state)
    out += `<path d="${trunkD}" fill="none" stroke="#4E5D75" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" opacity="0.55"/>`;

    // Vermilion UHV line drawn in two halves from Ekibastuz & Kostanay? Simpler: draw full vermilion with fade, plus dark-grey central overlay expanding from midpoint
    out += `<path d="${trunkD}" fill="none" stroke="${C.uhv}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - growP)).toFixed(1)}" filter="url(#glowStrong)" opacity="${(1 - 0.85 * easeInOut((t - 83.313) / 0.9)).toFixed(3)}"/>`;
    out += `<path d="${trunkD}" fill="none" stroke="${C.ps}" stroke-width="3" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - growP)).toFixed(1)}" opacity="${(0.9 * (1 - easeInOut((t - 83.313) / 0.9))).toFixed(3)}"/>`;
    // Cooling grey-blue overlay from center outward after 83.313
    const fadeP = easeInOut((t - 83.313) / 0.9);
    if (fadeP > 0.01) {
      // Draw full line in #4E5D75 using dashoffset trick on two segments from midpoint
      const midK = [(p2[0]) * 0.5 + (p3[0] * 0 + p2[0] * 0) + (p2[0] * 0.35 + p1[0] * 0.65 * 0)]; // compute true mid of segment p2->p3 & p1->p2
      const segA = [p3, p2], segB = [p2, p1];
      out += `<line x1="${p3[0]}" y1="${p3[1]}" x2="${lerp(p3[0], p2[0], fadeP)}" y2="${lerp(p3[1], p2[1], fadeP)}" stroke="#4E5D75" stroke-width="15" stroke-linecap="round"/>`;
      out += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${lerp(p1[0], p2[0], fadeP)}" y2="${lerp(p1[1], p2[1], fadeP)}" stroke="#4E5D75" stroke-width="15" stroke-linecap="round"/>`;
    }

    // Dashed extension toward Chelyabinsk fading
    out += `<line x1="${p3[0]}" y1="${p3[1]}" x2="${Che[0]}" y2="${Che[1]}" stroke="#6D7E98" stroke-width="4" stroke-dasharray="10 12" opacity="${(0.65 * (1 - 0.6 * fadeP)).toFixed(2)}"/>`;

    const faded = t >= 83.313;

    // Station nodes & bilingual pills (positions tuned clear of lines, border & each other)
    const stationPill = (cx, yMain, wPill, zh, ru) => {
      const ySub = yMain + 38;
      out += `<g data-j22-station="1">`;
      out += rr(cx - wPill / 2, yMain - 33, wPill, 84, '#0B1220', 'none', 0, 8, 'opacity="0.90"');
      out += txt(cx, yMain, zh, 'sans', 24, C.text, 'font-weight="700"');
      out += txt(cx, ySub, ru, 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
    };
    const drawNodeDot = pt => {
      out += circ(pt[0], pt[1], 11, '#0B1220', fadeP > 0.6 ? C.neutral : C.uhv, 3.5);
      out += circ(pt[0], pt[1], 5, fadeP > 0.6 ? C.neutral : C.fusion);
    };
    drawNodeDot(p1); drawNodeDot(p2); drawNodeDot(p3);
    stationPill(738, 486, 296, '库斯塔奈（今科斯塔奈）', 'Костанай');
    stationPill(968, 330, 160, '科克舍套', 'Кокшетау');
    stationPill(1130, 524, 200, '埃基巴斯图兹', 'Экибастуз');
    stationPill(690, 266, 216, '车里雅宾斯克方向', 'Челябинск');

    // Big voltage badge: monotonic smooth numeric roll 1,150 -> 500 kV within 1.0 s, fixed measured slots
    const rollT0 = 83.313, rollDur = 1.0;
    const rollU = clamp((t - rollT0) / rollDur);
    const kvVal = t < rollT0 ? 1150 : (1150 - 650 * easeInOut(rollU));
    const kvShown = Math.round(kvVal);
    const kvStr = kvShown.toLocaleString('en-US') + ' kV';
    const vBadgeCol = t < rollT0 ? C.uhv : mixColor(C.uhv, C.text, rollU);

    const mRefV = measureTxt('1,150 kV', 'mono', 68, '#FFFFFF', 'font-weight="500" text-anchor="middle"');
    const mOld = measureTxt('1,150 kV', 'mono', 28, '#FFFFFF', 'font-weight="500" text-anchor="middle"');
    const capStrJ22 = faded ? '1992 起降压运行' : '1985 首段投运 · 特高压干线';
    const capColJ22 = faded ? C.text : C.ps;
    const mCapJ = measureTxt(capStrJ22, 'sans', 28, '#FFFFFF', 'font-weight="700" text-anchor="middle"');
    const vRelTop = 22;
    const struckRelTop = vRelTop + mRefV.h + 12;
    const capRelTop = struckRelTop + mOld.h + 14;
    const vPanelH = Math.ceil(capRelTop + mCapJ.h + 16);
    out += panel(1300, 108, 520, vPanelH, mixColor(C.uhv, C.neutral, rollU), 'data-j22-v-panel="1"');

    const vBaseY = +(108 + vRelTop - mRefV.y0).toFixed(1);
    const vStage = t < rollT0 ? '1150' : (rollU >= 1 ? '500' : 'rolling');
    out += `<text x="1560" y="${vBaseY}" font-size="68" class="mono" fill="${vBadgeCol}" text-anchor="middle" font-weight="500" filter="url(#glowSoft)" data-v-badge="1" data-v-stage="${vStage}" data-kv-value="${kvVal.toFixed(3)}">${kvStr}</text>`;
    if (rollU >= 1) {
      const struckBaseY = +(108 + struckRelTop - mOld.y0).toFixed(1);
      out += `<text x="1560" y="${struckBaseY}" font-size="28" class="mono" fill="#FFF6E5" text-anchor="middle" font-weight="500" data-j22-struck-old="1">1,150 kV</text>`;
      const strikeY = +(struckBaseY - 10).toFixed(1);
      out += `<line x1="${(1560 + mOld.x0 - 8).toFixed(1)}" y1="${strikeY}" x2="${(1560 + mOld.x1 + 8).toFixed(1)}" y2="${strikeY}" stroke="${C.fault}" stroke-width="4.5" stroke-linecap="round" data-j22-strike-line="1"/>`;
    }
    out += placeTxt(capStrJ22, 'sans', 28, capColJ22, 'font-weight="700" text-anchor="middle"', { cx: 1560, top: 108 + capRelTop }).svg;

    // Country tags: 1985 stage USSR badge; post-1992 Russia & Kazakhstan on two sides of national boundary
    if (!faded) {
      out += chip(196, 110, 240, 48, '苏联 · СССР', C.ps, C.ps, '#0B1220', 26, 'sans');
    } else {
      const cOp = easeOut((t - 83.313) / 0.25);
      out += chip(232, 110, 352, 48, '原苏联地区 · 俄/哈跨国', C.text, C.neutral, '#0B1220', 26, 'sans');
      out += `<g opacity="${cOp.toFixed(3)}">`;
      out += txt(1200, 188, '俄罗斯', 'sans', 26, C.text, 'font-weight="700"');
      out += txt(1200, 228, 'Россия', 'sans', 24, C.dim, 'font-weight="500"');
      out += txt(1225, 668, '哈萨克斯坦', 'sans', 26, C.text, 'font-weight="700"');
      out += txt(1225, 708, 'Казахстан', 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
    }

    // Coal region chip after 82.782 (shifted left-down into clean space with leader clear of station pills)
    if (borP > 0.1) {
      out += `<g opacity="${borP}">`;
      out += `<line x1="940" y1="621" x2="995" y2="424" stroke="${C.neutral}" stroke-width="2"/>`;
      out += chip(790, 648, 390, 54, '煤矿区划入哈萨克斯坦', C.text, C.neutral, '#0B1220', 28);
      out += `</g>`;
    }

    out += txt(92, 828, faded ? '原苏联地区 500 kV 降压干线（1992 起 · 走向示意）' : '苏联 1,150 kV 特高压干线（走向示意）', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += finishOverlay();
    return out;
  };

})();

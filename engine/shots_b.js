/* shots_b.js — J24, J26–J34, J35–J40 */
(function () {
  const E = window.ENG;
  const { C, clamp, lerp, easeInOut, easeOut, albers, txt, baseBg, finishOverlay, rr, ln, circ, panel, pathsG, chip, freqDial, chinaBase, regionalMapper, drawMathExpr, mathAtBox, measureMath, measureTxt, placeTxt, placeRuns, measureRuns } = E;
  window.SHOTS = window.SHOTS || {};
  const S = window.SHOTS;

  const BAR = 2.125632, BEAT = 0.531408, SIX = 0.132852;
  const B = m => m === 1 ? 0 : -0.1178 + BAR * (m - 1);
  const ROLL_P = [0, 1, 2, 4, 5, 6, 8, 10, 12, 13, 14];

  function rich(x, y, parts, size = 28, fill = C.text, extra = '') {
    let curShift = 0;
    const spans = parts.map(p => {
      const target = p.sub ? +(size * 0.21).toFixed(2) : 0;
      const dy = target - curShift;
      curShift = target;
      const fs = p.sub ? +(size * 0.72).toFixed(1) : size;
      const dyAttr = Math.abs(dy) > 1e-6 ? ` dy="${dy.toFixed(2)}"` : '';
      const clsAttr = p.m ? ' class="mono" font-family="JetBrains Mono" font-weight="500"' : '';
      return `<tspan${clsAttr} font-size="${fs}"${dyAttr}>${E.esc(p.t)}</tspan>`;
    }).join('');
    const m = extra.match(/text-anchor="(start|middle|end)"/);
    const anchor = m ? m[1] : 'middle';
    const clean = extra.replace(/text-anchor="(start|middle|end)"/g, '').trim();
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" class="sans" fill="${fill}" text-anchor="${anchor}" font-weight="700" ${clean}>${spans}</text>`;
  }

  function arrowHead(x1, y1, x2, y2, col, sw = 6, headL = 22, extra = '') {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const bx = x2 - headL * Math.cos(ang), by = y2 - headL * Math.sin(ang);
    const px = 10 * Math.sin(ang), py = -10 * Math.cos(ang);
    return ln(x1, y1, bx, by, col, sw, `stroke-linecap="round" ${extra}`) +
      `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px * 1.4).toFixed(1)},${(by + py * 1.4).toFixed(1)} ${(bx - px * 1.4).toFixed(1)},${(by - py * 1.4).toFixed(1)}" fill="${col}" ${extra}/>`;
  }

  function scrSymbol(x, y, col, scale = 1, opts = {}) {
    return window.ENG.scrSymbol(x, y, col, scale, opts);
  }

  function igbtSymbol(x, y, col, scale = 1) {
    return `<g transform="translate(${x} ${y}) scale(${scale})">` +
      ln(-30, -26, -6, -26, col, 4) + ln(-4, -32, -4, 32, col, 4) +
      ln(6, -26, 26, -26, col, 4) + ln(6, 26, 26, 26, col, 4) + ln(26, -26, 26, 26, col, 4) +
      `<polygon points="6,14 6,2 18,8" fill="${col}"/>` +
      ln(-30, -40, -30, 40, col, 3) + ln(26, -26, 26, -40, col, 4) + ln(26, 26, 26, 40, col, 4) +
      `</g>`;
  }

  function star5(cx, cy, rOuter, rInner, fill, stroke, sw) {
    let pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" filter="url(#glowSoft)"/>`;
  }

  function mixColor(hexA, hexB, u) {
    u = clamp(u);
    const pa = parseInt(hexA.slice(1), 16), pb = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, u));
    const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, u));
    const b = Math.round(lerp(pa & 255, pb & 255, u));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
  }

  // Large crisp MMC half-bridge submodule icon: capacitor branch in parallel with two series IGBT switches + AC midpoint node
  function halfBridgeIcon(cx, cy, col, s = 1.0) {
    let g = `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(3)})" data-mmc-halfbridge="1">`;
    const sw = 4.2;
    // DC+ and DC- horizontal buses
    g += ln(-44, -54, 40, -54, col, sw) + ln(-44, 54, 40, 54, col, sw);
    // Left capacitor branch (two plates)
    g += ln(-34, -54, -34, -8, col, sw) + ln(-34, 8, -34, 54, col, sw);
    g += ln(-50, -8, -18, -8, C.fusion, sw + 0.6, 'stroke-linecap="round"');
    g += ln(-50, 8, -18, 8, C.fusion, sw + 0.6, 'stroke-linecap="round"');
    // Right series IGBT leg (two switches with gate bars)
    g += ln(16, -54, 16, -38, col, sw) + ln(16, -10, 16, 10, col, sw) + ln(16, 38, 16, 54, col, sw);
    [ -24, 24 ].forEach(yc => {
      g += rr(3, yc - 13, 26, 26, '#0B1F30', col, 3, 4);
      g += `<polygon points="7,${yc + 6} 7,${yc - 6} 21,${yc}" fill="${col}"/>`;
      g += ln(-1, yc - 11, -1, yc + 11, col, 3);
    });
    // AC midpoint terminal out to right with node circle
    g += ln(16, 0, 54, 0, col, sw) + circ(56, 0, 5, C.fusion);
    g += ln(-44, -54, -54, -54, col, sw) + ln(-44, 54, -54, 54, col, sw);
    g += `</g>`;
    return g;
  }

  /* ---------------- J24 投资账本合上 + 真空黑场 ---------------- */
  S.J24 = function (t) {
    if (t >= 93.172) return `<rect width="1920" height="1080" fill="#05070E"/>`;
    const shrinkP = easeInOut((t - 89.1587) / 1.1);

    let out = baseBg(true);
    // Left 40% Japan map — positive north-up east-right projection, clipped to map viewport
    out += rr(36, 154, 714, 686, '#0B1526', '#1D2E48', 2, 20, `opacity="${(0.65 + 0.35 * shrinkP).toFixed(2)}" data-j24-map-panel="1"`);
    const mapX = 56, mapY = 176, mapW = 674, mapH = 576;
    const jP0 = E.jpProj(129.0, 45.6), jP1 = E.jpProj(146.0, 31.0);
    const jw = jP1[0] - jP0[0], jh = jP1[1] - jP0[1];
    const jk = Math.min(mapW / jw, mapH / jh);
    const jcx = mapX + mapW / 2, jcy = mapY + mapH / 2;
    const jpcx = (jP0[0] + jP1[0]) / 2, jpcy = (jP0[1] + jP1[1]) / 2;
    const mapPt = (lon, lat) => {
      const [px, py] = E.jpProj(lon, lat);
      return [jcx + (px - jpcx) * jk, jcy + (py - jpcy) * jk];
    };
    out += `<clipPath id="j24MapClip"><rect x="${mapX}" y="${mapY}" width="${mapW}" height="${mapH}"/></clipPath>`;
    out += `<g clip-path="url(#j24MapClip)"><g data-j24-map="1" transform="translate(${jcx.toFixed(3)} ${jcy.toFixed(3)}) scale(${jk.toFixed(6)}) translate(${(-jpcx).toFixed(3)} ${(-jpcy).toFixed(3)})">`;
    out += pathsG(window.MAPDATA.jp_neighbors, '#0D1524', '#1B2A44', 1.4);
    out += pathsG(window.MAPDATA.jp_land, '#1A2940', '#607698', 1.6);
    out += `</g></g>`;

    // Persistent Kanto / TEPCO service-area warm glow on upright left Japan map
    const [tk24x, tk24y] = mapPt(139.69, 35.69);
    out += `<g data-j24-tokyo-glow="1">`;
    out += `<ellipse cx="${tk24x.toFixed(1)}" cy="${tk24y.toFixed(1)}" rx="56" ry="42" fill="url(#mapGoldGlow)" opacity="0.55"/>`;
    out += circ(tk24x, tk24y, 6, C.fusion, C.ps, 2, 'filter="url(#glowSoft)"');
    [[139.95, 35.65], [139.45, 35.85], [140.1, 36.1], [139.2, 36.3]].forEach(([lo, la]) => {
      const [px, py] = mapPt(lo, la);
      out += circ(px, py, 3.2, C.ps, 'none', 0, 'opacity="0.85"');
    });
    out += `</g>`;

    const teStr = '东京电力供电区';
    const teExtra = 'font-weight="700" text-anchor="start" data-j24-tepco-label="1"';
    const mTe = measureTxt(teStr, 'sans', 24, C.ps, teExtra);
    const teLeft = Math.min(tk24x + 78, mapX + mapW - 16 - mTe.w);
    const teCy = Math.max(mapY + 36, Math.min(tk24y - 42, mapY + mapH - 36));
    const teP = placeTxt(teStr, 'sans', 24, C.ps, teExtra, { left: teLeft, cy: teCy });
    out += `<line x1="${(tk24x + 11).toFixed(1)}" y1="${(tk24y - 7).toFixed(1)}" x2="${(teP.m.x0 - 8).toFixed(1)}" y2="${((teP.m.y0 + teP.m.y1) / 2).toFixed(1)}" stroke="${C.ps}" stroke-width="2" opacity="0.9" data-j24-tepco-leader="1"/>`;
    out += teP.svg;
    out += placeTxt('日本列岛', 'sans', 28, C.text, 'font-weight="700" text-anchor="middle"', { cx: jcx, top: 774 }).svg;

    // Right: header & open leather ledger (simplified Chinese main lines)
    const j24Title = placeTxt('负荷增速放缓', 'serif', 44, C.ps, 'font-weight="900" letter-spacing="4" text-anchor="middle"', { cx: 1300, top: 48 });
    const j24Sub = placeTxt('电力需求增长放缓与投资效率', 'sans', 24, C.dim, 'font-weight="500" letter-spacing="1" text-anchor="middle" data-j24-subtitle="1"', { cx: 1300, top: j24Title.m.y1 + 12 });
    out += j24Title.svg + j24Sub.svg;
    const openP = easeInOut((t - 89.6) / 0.9);
    const bx = 800, by = 190 + (1 - openP) * 30, bw = 1040, bh = 586;
    out += rr(bx - 18, by - 14, bw + 36, bh + 28, '#2E1F16', C.ps, 3, 18, 'filter="url(#glowSoft)" data-j24-ledger-cover="1"');
    out += `<path d="M${bx},${by} L${bx + bw / 2 - 6},${by + 10} L${bx + bw / 2 - 6},${by + bh - 6} L${bx},${by + bh - 14} Z" fill="#D3C8B0"/>`;
    out += `<path d="M${bx + bw},${by} L${bx + bw / 2 + 6},${by + 10} L${bx + bw / 2 + 6},${by + bh - 6} L${bx + bw},${by + bh - 14} Z" fill="#DAD0BB"/>`;
    out += rr(bx + bw / 2 - 4, by + 8, 8, bh - 14, '#8A795F', 'none', 0, 3, 'opacity="0.55"');
    for (let r = 0; r < 7; r++) {
      const ly = by + 84 + r * 64;
      out += ln(bx + 44, ly + 26, bx + bw / 2 - 56, ly + 26, '#B7AA8C', 2);
    }
    out += txt(bx + 70, by + 84, '电力需求与电网投资账簿', 'sans', 28, '#4A3826', 'text-anchor="start" font-weight="700"');
    out += txt(bx + 70, by + 206, '特高压建设依赖', 'sans', 30, '#4A3826', 'text-anchor="start" font-weight="700"');
    out += txt(bx + 70, by + 262, '持续增长的用电需求', 'sans', 30, '#4A3826', 'text-anchor="start" font-weight="700"');
    out += txt(bx + 70, by + 386, '日本经验：增速放缓后', 'sans', 28, '#5C4832', 'text-anchor="start" font-weight="500"');
    out += txt(bx + 70, by + 436, '升压投资的边际收益下降', 'sans', 28, '#5C4832', 'text-anchor="start" font-weight="500"');

    const px0 = bx + bw / 2 + 80, px1 = bx + bw - 70, py0 = by + bh - 136, py1 = by + 90;
    out += txt(px0, py1 - 14, '负荷增长趋势', 'sans', 28, '#4A3826', 'text-anchor="start" font-weight="700" data-j24-chart-title="1"');
    out += `<g data-jp-badge="1">`;
    out += rr(1620, 210, 204, 50, '#CFC3A8', '#8C7344', 1.5, 8);
    out += txt(1722, 242, '日本 · Japan', 'sans', 24, '#3D2F20', 'font-weight="700"');
    out += `</g>`;
    out += `<line x1="${px0}" y1="${py0}" x2="${px1 + 16}" y2="${py0}" stroke="#5C4832" stroke-width="3"/>`;
    out += `<line x1="${px0}" y1="${py0}" x2="${px0}" y2="${py1}" stroke="#5C4832" stroke-width="3"/>`;
    const chartP = easeInOut((t - 90.0) / 1.4);
    let cd = '';
    const N = 80;
    const cnt = Math.max(2, Math.floor(N * chartP));
    for (let i = 0; i <= cnt; i++) {
      const u = i / N;
      const yy = py0 - (py0 - py1) * (1 - Math.exp(-2.2 * u)) / (1 - Math.exp(-2.2));
      const xx = lerp(px0 + 8, px1 - 8, u);
      cd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${cd}" fill="none" stroke="#9E7726" stroke-width="7" stroke-linecap="round"/>`;
    const earlyP = placeTxt('早期高速增长', 'sans', 28, '#4A3826', 'text-anchor="start" font-weight="700"', { left: px0 + 2, bottom: py0 + 50 });
    out += earlyP.svg;
    out += txt(px1 - 16, py0 - 64, '增速趋缓', 'sans', 28, '#4A3826', 'text-anchor="end" font-weight="700"');
    const trendChipY = py0 + 30;
    out += chip(1700, trendChipY, 150, 42, '趋势示意', '#3D2F20', '#8C7344', '#DAD0BB', 24);
    const rowABot = Math.max(earlyP.m.y1, trendChipY + 21);
    out += placeTxt('负荷增长推移（模式图）', 'sans', 24, '#5C4832', 'font-weight="500" text-anchor="middle" data-j24-chart-cap="1"', { cx: 1590, top: rowABot + 14 }).svg;

    out += finishOverlay();
    return out;
  };

  /* ---------------- J26 逆向分布：能源与灯火 ---------------- */
  S.J26 = function (t) {
    const eGlow = easeInOut((t - 98.724) / 0.8);
    const cb = chinaBase({ mapH: 552, cx: 940, topY: 266, energyGlow: 0, insetPos: [1630, 566], insetW: 194, insetH: 240 });
    const toS = cb.toS;
    let out = baseBg(true) + cb.svg;

    // Area-domain highlights (soft low-saturation fills ~12-22% peak, beneath flow particles & chips)
    const eAreaP = easeInOut((t - 98.60) / 0.8);
    const wAreaP = easeInOut((t - 99.70) / 0.8);
    out += `<g data-j26-area-highlights="1">`;
    [[88.5, 43.2, 165, 110, 'mapGoldGlow', eAreaP], [103.0, 38.5, 175, 120, 'mapGoldGlow', eAreaP], [111.5, 42.0, 165, 105, 'mapGoldGlow', eAreaP]].forEach(([lo, la, rx, ry, gr, pr]) => {
      const [gx, gy] = toS(lo, la);
      out += `<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#${gr})" opacity="${(0.26 * pr).toFixed(3)}"/>`;
    });
    [[120.6, 31.4, 108, 82, wAreaP], [113.3, 23.1, 96, 76, wAreaP], [116.6, 39.2, 110, 80, wAreaP]].forEach(([lo, la, rx, ry, pr]) => {
      const [gx, gy] = toS(lo, la);
      out += `<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#mapWhiteGlow)" opacity="${(0.26 * pr).toFixed(3)}"/>`;
    });
    // Taiwan & SCS islands warm tint synced with load highlight
    const [twx, twy] = toS(121.0, 23.7);
    out += `<ellipse cx="${twx.toFixed(1)}" cy="${twy.toFixed(1)}" rx="44" ry="68" fill="url(#mapGoldGlow)" opacity="${(0.30 * wAreaP).toFixed(3)}"/>`;
    out += `<ellipse cx="1706" cy="664" rx="70" ry="92" fill="url(#mapGoldGlow)" opacity="${(0.20 * wAreaP).toFixed(3)}"/>`;
    out += `</g>`;

    // Soft corridor flow lines (faint gold) with west->east moving particles
    const paths = [
      [[92, 43.5], [103, 38.5], [113, 35.5], [121.5, 31.2]],
      [[108, 43.0], [111, 39.0], [116, 33.0], [121.5, 31.2]],
      [[96, 36.0], [104, 32.0], [111, 29.0], [116, 23.5]]
    ];
    const samplePoly = (pts, u) => {
      const seg = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
      const lu = u * (pts.length - 1) - seg;
      return [lerp(pts[seg][0], pts[seg + 1][0], lu), lerp(pts[seg][1], pts[seg + 1][1], lu)];
    };
    paths.forEach((ptsLL, pi) => {
      const pts = ptsLL.map(([lo, la]) => toS(lo, la));
      let d = `M${pts[0][0]},${pts[0][1]}`;
      pts.slice(1).forEach(p => { d += `L${p[0]},${p[1]}`; });
      out += `<path d="${d}" fill="none" stroke="${C.ps}" stroke-width="2" opacity="0.25" data-j26-corridor="${pi}"/>`;
      for (let k = 0; k < 26; k++) {
        const u = ((t * 0.28 + k / 26) % 1);
        const [lo, la] = samplePoly(ptsLL, u);
        const [x, y] = toS(lo, la);
        out += circ(x, y, 4.2, C.ps, 'none', 0, 'opacity="0.9"');
      }
    });

    // Region labels (dark chips)
    const [wx1, wy1] = toS(93.5, 43.8);
    out += chip(wx1, wy1, 250, 52, '能源资源富集', C.ps, C.ps, '#0B1220', 28);
    const [ex0, ey0] = toS(126.2, 31.5);
    const ex1 = ex0 + 88, ey1 = ey0 + 54;
    out += `<polyline points="${(ex1 - 112).toFixed(1)},${(ey1 - 12).toFixed(1)} ${toS(122.0, 30.3)[0].toFixed(1)},${toS(122.0, 30.3)[1].toFixed(1)}" fill="none" stroke="${C.fusion}" stroke-width="1.8" opacity="0.7" data-j26-load-leader="1"/>`;
    out += chip(ex1, ey1, 250, 52, '电力负荷中心', C.fusion, C.fusion, '#0B1220', 28);

    // Top three data cards dropping at exact beats
    const cards = [
      { t0: 98.724, x: 66, num: '80%+', sub: '能源在西部北部', col: C.ps, numSize: 72 },
      { t0: 99.787, x: 690, num: '75%', sub: '用电在东部中部', col: C.fusion, numSize: 76 },
      { t0: 100.850, x: 1314, num: '800–3,000 km', sub: '供需中心距离', col: C.text, numSize: 56 }
    ];
    cards.forEach(c => {
      const p = easeOut((t - c.t0) / 0.45);
      if (p <= 0.001) return;
      const yy = 54 + (1 - p) * -60;
      out += `<g opacity="${p.toFixed(3)}">`;
      out += rr(c.x, yy, 540, 178, 'rgba(11,18,32,0.96)', c.col, 2.8, 16, 'filter="url(#glowSoft)"');
      out += txt(c.x + 270, yy + 92, c.num, 'mono', c.numSize, c.col, 'font-weight="500"');
      out += txt(c.x + 270, yy + 146, c.sub, 'sans', 28, C.text, 'font-weight="700"');
      out += `</g>`;
    });

    out += txt(960, 846, '数据口径：国家能源局 / 中国电机工程学会（CSEE）', 'sans', 24, C.dim, 'font-weight="500"');
    out += finishOverlay();
    return out;
  };

  /* ---------------- J27 昌吉—古泉 ±1,100 kV ---------------- */
  S.J27 = function (t) {
    const cb = chinaBase({ mapH: 532, cx: 920, topY: 286, insetPos: [1630, 568], insetW: 192, insetH: 236, strokeOp: 0.5 });
    const toS = cb.toS;
    let out = baseBg(true) + cb.svg;

    // Waypoints Changji -> Guquan (smooth multi-segment path)
    const ll = [[90.2, 44.6], [96.5, 40.4], [102.6, 37.6], [108.4, 35.4], [113.4, 33.2], [118.75, 30.95]];
    const pts = ll.map(([lo, la]) => toS(lo, la));
    // Build smooth polyline through points (Catmull-like quadratic midpoints)
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += `Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    d += `L${pts[pts.length - 1][0].toFixed(1)},${pts[pts.length - 1][1].toFixed(1)}`;

    // Dense point list for partial draw-in without pathLength distortion
    const quadP = (p0, p1, p2, u) => [(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]];
    const dense = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      for (let k = 1; k <= 16; k++) dense.push(quadP(pts[i - 1 < 0 ? 0 : i], pts[i], [mx, my], k / 16));
    }
    // Rebuild clean sampled polyline via Catmull-Rom for exact partial drawing
    const crPoints = [];
    for (let seg = 0; seg < ll.length - 1; seg++) {
      const p0 = pts[Math.max(0, seg - 1)], p1 = pts[seg], p2 = pts[seg + 1], p3 = pts[Math.min(pts.length - 1, seg + 2)];
      for (let k = 0; k < 20; k++) {
        const u = k / 20, u2 = u * u, u3 = u2 * u;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
        crPoints.push([x, y]);
      }
    }
    crPoints.push(pts[pts.length - 1]);

    // Corridor draw completes at 104.038s (bar 50 beat 1)
    const tStart = 101.9125, tEnd = B(50);
    const prog = easeInOut((t - tStart) / (tEnd - tStart));
    const nDraw = Math.max(2, Math.floor(crPoints.length * prog));
    const subPts = crPoints.slice(0, nDraw);
    const subD = 'M' + subPts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');

    out += `<path d="${subD}" fill="none" stroke="${C.uhv}" stroke-width="30" stroke-linejoin="round" stroke-linecap="round" opacity="0.22"/>`;
    out += `<path d="${subD}" fill="none" stroke="${C.uhv}" stroke-width="18" stroke-linejoin="round" stroke-linecap="round" filter="url(#glowSoft)"/>`;
    // Cyan pulse inner flow
    out += `<path d="${subD}" fill="none" stroke="${C.pe}" stroke-width="6" stroke-linejoin="round" stroke-dasharray="18 14" stroke-dashoffset="${(-t * 110).toFixed(1)}"/>`;

    // Sequential hub glows along provinces
    pts.forEach(([x, y], i) => {
      const hp = clamp(prog * pts.length - i);
      out += circ(x, y, 14 + 10 * (1 - hp), C.uhv, C.fusion, 2.5, `opacity="${(0.3 + 0.7 * hp).toFixed(2)}"`);
    });
    // Endpoint labels
    out += chip(pts[0][0] - 40, pts[0][1] - 54, 140, 50, '昌吉', C.fusion, C.uhv, '#0B1220', 28);
    out += chip(pts[pts.length - 1][0] + 78, pts[pts.length - 1][1] - 42, 140, 50, '古泉', C.fusion, C.uhv, '#0B1220', 28);

    // Top big readout banner
    out += rr(66, 48, 1788, 208, 'rgba(11,18,32,0.96)', C.uhv, 2.5, 20);
    // 1. ±1,100 kV (64px vermilion with gold stroke)
    out += `<text x="356" y="158" text-anchor="middle" font-size="64" class="mono" font-weight="500" fill="${C.uhv}" style="paint-order:stroke;stroke:#D9AE62;stroke-width:1.6px;stroke-opacity:0.7;">±1,100 kV</text>`;
    out += txt(356, 224, '额定直流电压', 'sans', 26, C.dim, 'font-weight="700"');
    // 2. 3,324 km (counting until 104.038s then exact freeze)
    const cntP = clamp((t - tStart) / (tEnd - tStart));
    const kmVal = Math.round(3324 * easeOut(cntP));
    out += txt(960, 158, kmVal.toLocaleString('en-US') + ' km', 'mono', 62, C.ps, 'font-weight="500"');
    out += txt(960, 224, '输电距离', 'sans', 26, C.dim, 'font-weight="700"');
    // 3. 1,200 万千瓦
    const capVal = Math.round(1200 * easeOut(cntP));
    out += rich(1564, 158, [{ t: capVal.toLocaleString('en-US'), m: true }, { t: ' 万千瓦' }], 50, C.ps);
    out += txt(1564, 224, '输送容量', 'sans', 26, C.dim, 'font-weight="700"');

    out += txt(920, 844, '昌吉—古泉工程 · 2019 投运', 'sans', 26, C.dim, 'font-weight="500"');
    out += finishOverlay();
    return out;
  };

  /* ---------------- J28 6英寸晶闸管 + 11层阀塔滚奏吊装 ---------------- */
  S.J28 = function (t) {
    const rollStart = B(52); // 108.2894
    let out = baseBg(true);

    if (t < rollStart) {
      const u = t - 106.1638;
      const p = easeInOut(u / 0.6);
      out += `<ellipse cx="640" cy="490" rx="460" ry="400" fill="url(#cyanBloom)" opacity="${(0.4 + 0.2 * p).toFixed(2)}"/>`;
      // Fingernail chip comparison (left bottom) + large press-pack thyristor center
      // Large thyristor
      out += `<g transform="translate(640 480) scale(${lerp(0.85, 1.0, p).toFixed(3)})">`;
      // bottom copper disc
      out += `<ellipse cx="0" cy="170" rx="190" ry="32" fill="#6E4325"/>`;
      out += rr(-190, 126, 380, 44, 'url(#copperTop)', '#3B2517', 2, 6);
      // black ceramic ring
      out += rr(-182, 34, 364, 94, '#151B26', '#3A4658', 3, 16);
      out += rr(-150, 56, 300, 46, '#0F3A52', C.pe, 2, 10, 'filter="url(#glowStrong)"');
      // metallic press body & top disc
      out += rr(-196, -34, 392, 68, 'url(#metalBody)', '#1A2330', 3, 14);
      out += `<ellipse cx="0" cy="-34" rx="196" ry="24" fill="#B8C2D0"/>`;
      out += rr(-180, -84, 360, 48, 'url(#copperTop)', '#3B2517', 2, 6);
      out += `<ellipse cx="0" cy="-84" rx="180" ry="26" fill="#F0C48C" opacity="0.85"/>`;
      // cyan die light halo
      out += `<ellipse cx="0" cy="78" rx="120" ry="16" fill="url(#cyanFlow)" opacity="0.8"/>`;
      out += `</g>`;
      // small chip next to it
      out += rr(360, 660, 64, 52, '#142B3D', C.pe, 2, 6);
      out += ln(320, 686, 360, 686, C.neutral, 2) + ln(424, 686, 464, 686, C.neutral, 2);
      out += txt(392, 752, '常规小芯片对比', 'sans', 24, C.dim, 'font-weight="500"');

      // Right big label 6 英寸 · 8,000 V
      out += panel(1060, 260, 800, 400, C.pe);
      out += rich(1460, 414, [{ t: '6 ', m: true }, { t: '英寸 · ' }, { t: '8,000 V', m: true }], 62, C.pe);
      out += txt(1460, 470, '2008 · 国产特高压换流阀晶闸管', 'sans', 28, C.text, 'font-weight="700"');
      out += txt(1460, 522, '6 英寸大通流直径 · 高压阻断', 'sans', 26, C.dim, 'font-weight="500"');
      out += txt(1460, 572, '株洲时代电气 · 2008年10月通过样品验收', 'sans', 24, C.ps, 'font-weight="700"');
      out += txt(1460, 614, '来源：湖南省科技厅官网', 'sans', 24, C.dim, 'font-weight="500"');
      out += finishOverlay();
      return out;
    }

    // Phase 2: 11-layer valve tower assembly on roll beats
    const pTimes = ROLL_P.map(p => rollStart + p * SIX);
    // Tower steel frame center x=880 (from y=150 to 824)
    const fx = 900, fw = 300, topY = 150, botY = 820;
    out += `<rect x="${fx - fw / 2 - 24}" y="${topY - 22}" width="${fw + 48}" height="${botY - topY + 44}" fill="none" stroke="#536882" stroke-width="8" stroke-linecap="round"/>`;
    out += `<rect x="${fx - fw / 2 - 60}" y="${botY + 22}" width="${fw + 120}" height="20" rx="4" fill="#3E4F68"/>`;
    // Cross braces on frame sides
    for (let k = 0; k < 11; k++) {
      const yy = lerp(botY - 24, topY + 18, k / 10);
      out += ln(fx - fw / 2 - 22, yy, fx - fw / 2 - 46, yy + 48, '#3A4B64', 3);
      out += ln(fx + fw / 2 + 22, yy, fx + fw / 2 + 46, yy + 48, '#3A4B64', 3);
    }

    let placed = 0;
    for (let k = 0; k < 11; k++) {
      const tPlace = pTimes[k];
      if (t < tPlace - 0.18) continue;
      // module drops into its slot (slot 0 at bottom, slot 10 at top)
      const slotY = lerp(botY - 42, topY + 28, k / 10);
      const dp = easeOut((t - (tPlace - 0.14)) / 0.14);
      const yy = lerp(slotY - 120, slotY, dp);
      const lit = t >= tPlace ? easeOut((t - tPlace) / 0.08) : 0.3;
      if (t >= tPlace - 0.01) placed++;
      out += `<g opacity="${(0.4 + 0.6 * dp).toFixed(2)}">`;
      out += rr(fx - fw / 2, yy - 24, fw, 48, '#102B3D', C.pe, 2.5, 6, lit > 0.6 ? 'filter="url(#glowSoft)"' : '');
      out += rr(fx - fw / 2 + 12, yy - 5, (fw - 24) * (0.3 + 0.7 * lit), 10, C.pe, 'none', 0, 4, `opacity="${lit.toFixed(2)}"`);
      out += `</g>`;
    }

    // Right side counter & title
    out += panel(1260, 220, 560, 480, C.pe);
    out += txt(1540, 288, '特高压换流阀塔吊装', 'sans', 32, C.text, 'font-weight="700"');
    out += txt(1540, 392, String(placed), 'mono', 96, C.pe, 'font-weight="500" filter="url(#glowStrong)"');
    out += txt(1540, 474, '已落位层数（共 11 层）', 'sans', 26, C.dim, 'font-weight="700"');
    out += txt(1540, 544, placed >= 11 ? '阀塔封顶 · 每一层都是青色' : '11 层阀塔模块逐层落位', 'sans', 30, placed >= 11 ? C.fusion : C.pe, 'font-weight="700"');
    out += txt(1540, 612, '株洲时代电气 · 2008年10月通过样品验收', 'sans', 24, C.dim, 'font-weight="500"');
    out += txt(1540, 650, '来源：湖南省科技厅验收报道', 'sans', 24, C.dim, 'font-weight="500"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J29 锦苏双极闭锁与频率跳水 ---------------- */
  S.J29 = function (t) {
    const dt = t - 110.4151;
    const holdDur = 1.05;
    if (dt < holdDur) {
      const fx = 900, fw = 300, topY = 150, botY = 820;
      const sp = clamp(dt / holdDur);
      const padX = lerp(10, 140, easeOut(sp));
      const haloW = 2 * (fw / 2 + 24 + padX), haloY = 118, haloH = lerp(858, 880, easeOut(sp)) - haloY;
      const ringOp = 0.9 * Math.pow(1 - sp, 1.3);
      let out = baseBg(false);
      out += `<rect width="1920" height="1080" fill="#05070E" opacity="0.5"/>`;
      out += `<ellipse cx="${fx}" cy="485" rx="250" ry="385" fill="url(#mapRedGlow)" opacity="${(0.32 * (1 - sp)).toFixed(3)}"/>`;
      out += rr(fx - fw / 2 - 24, topY - 22, fw + 48, botY - topY + 44, 'none', '#4B586A', 8, 6);
      for (let k = 0; k < 11; k++) {
        const yy = lerp(botY - 42, topY + 28, k / 10);
        out += rr(fx - fw / 2, yy - 24, fw, 48, '#141A24', '#475467', 2, 6);
      }
      // Outward-expanding rounded halo frame parallel to valve tower: strictly outside frame borders & clear of title/subtitle
      if (ringOp > 0.01) {
        out += `<rect x="${(fx - haloW / 2).toFixed(1)}" y="${haloY}" width="${haloW.toFixed(1)}" height="${haloH.toFixed(1)}" rx="18" fill="none" stroke="${C.fault}" stroke-width="${lerp(9, 3, sp).toFixed(2)}" opacity="${ringOp.toFixed(3)}" filter="url(#glowSoft)" data-j29-shock-halo="1"/>`;
      }
      out += txt(fx, 90, '阀塔跳闸 · 灯光熄灭', 'sans', 32, C.fault, 'font-weight="700"');
      return out + finishOverlay();
    }

    // Topology view (shifted by holdDur so topology beat lands cleanly after 1.05s match cut)
    let out = baseBg(true);
    const pull = easeOut((dt - holdDur) / 0.8);
    const xL = 260, xR = 900, cyL = 430;
    out += ln(xL + 120, cyL, xR - 120, cyL, '#4A5568', 24, 'stroke-linecap="round"');
    out += `<line x1="${xL + 120}" y1="${cyL}" x2="${xR - 120}" y2="${cyL}" stroke="${C.uhv}" stroke-width="10" stroke-dasharray="24 16" opacity="${(0.35 * (1 - pull)).toFixed(2)}"/>`;
    out += chip((xL + xR) / 2, cyL - 78, 360, 52, '锦苏 ±800 kV 直流', C.text, C.neutral, '#0B1220', 26);

    out += panel(xL - 120, cyL - 90, 240, 180, C.neutral);
    out += txt(xL, cyL - 12, '送端换流站', 'sans', 28, C.text, 'font-weight="700"');
    out += txt(xL, cyL + 42, '四川锦屏', 'sans', 26, C.dim, 'font-weight="500"');

    out += panel(xR - 120, cyL - 90, 240, 180, C.fault);
    out += txt(xR, cyL - 12, '受端华东', 'sans', 30, C.fusion, 'font-weight="700"');
    out += txt(xR, cyL + 42, '江苏苏州', 'sans', 26, C.dim, 'font-weight="500"');

    const stampP = easeOut((dt - holdDur) / 0.22);
    out += `<g transform="translate(${(xL + xR) / 2} ${cyL + 50}) rotate(-10) scale(${lerp(1.4, 1, stampP).toFixed(2)})" opacity="${stampP.toFixed(2)}">`;
    out += rr(-200, -64, 400, 128, 'rgba(11,18,32,0.95)', C.fault, 6, 16, 'filter="url(#glowStrong)"');
    out += ln(-150, -40, -102, 12, C.fault, 9, 'stroke-linecap="round"') + ln(-102, -40, -150, 12, C.fault, 9, 'stroke-linecap="round"');
    out += txt(40, 16, '双极闭锁', 'serif', 56, C.fault, 'font-weight="900" letter-spacing="4"');
    out += `</g>`;

    for (let k = 0; k < 3; k++) {
      const yy = 640 + k * 56;
      out += `<path d="M${xL - 60},${cyL + 90} Q480,${yy - 40} ${xR - 40},${yy}" fill="none" stroke="${C.ps}" stroke-width="5" opacity="0.85"/>`;
      out += `<path d="M${xL - 60},${cyL + 90} Q480,${yy - 40} ${xR - 40},${yy}" fill="none" stroke="${C.fault}" stroke-width="4" stroke-dasharray="30 26" stroke-dashoffset="${(-t * (160 + k * 30)).toFixed(1)}"/>`;
    }
    out += txt(520, 812, '直流功率改道涌入交流联络线（局部过载）', 'sans', 26, C.fault, 'font-weight="700"');

    // Frequency falls from 49.97 to exact 49.56 by t=114.565 so cut into J30 49.56 is seamless
    const f = t < 111.665 ? 49.97 : (49.97 - 0.41 * easeInOut((t - 111.665) / 2.9));
    out += freqDial(1380, 404, 210, f, f < 49.65 ? C.fault : C.ps, '', { warn: true, readSize: 56, readoutPos: 'outside', bounds: [40, 36, 1880, 852], forbidden: [{x0:1200,y0:78,x1:1560,y1:130}, {x0:1200,y0:741,x1:1560,y1:795}, {x0:780,y0:340,x1:1020,y1:520}], forbidGap: 14 });
    out += chip(1380, 104, 360, 52, '故障前 49.97 Hz', C.text, C.neutral, '#0B1220', 26);
    out += chip(1380, 768, 360, 54, '最低 49.56 Hz', C.fault, C.fault, '#0B1220', 28);

    out += finishOverlay();
    return out;
  };
  /* ---------------- J30 频率触底的 4.25 秒 ---------------- */
  S.J30 = function (t) {
    const recP = easeInOut((t - 117.4) / 1.5); // last 1.5s recovery
    let out = baseBg(true);
    out += `<ellipse cx="960" cy="400" rx="520" ry="380" fill="url(#goldBloom)" opacity="${(recP * 0.5).toFixed(3)}"/>`;

    // Frequency dial centered slightly high so book can rise below
    out += freqDial(940, 368, 172, 49.56 + 0.18 * recP, recP > 0.4 ? C.ps : C.fault, '', { warn: recP < 0.5, readSize: 56, readoutPos: 'outside', bounds: [40, 36, 1880, 856], forbidden: [{x0:1440,y0:300,x1:1860,y1:800}, {x0:60,y0:300,x1:460,y1:800}, {x0:64,y0:56,x1:484,y1:236}, {x0:760,y0:638,x1:1160,y1:990}], forbidGap: 14 });

    // Frequency recovery trend curve at top-right / bottom-left? Place small curve panel top-left
    out += panel(64, 56, 420, 180, recP > 0.4 ? C.ps : C.fault);
    out += txt(88, 102, '电网频率轨迹（示意）', 'sans', 24, C.dim, 'text-anchor="start" font-weight="700"');
    let fd = '';
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const tSim = lerp(110.6, t, u);
      const fv = tSim < 117.4 ? (tSim < 111.665 ? 49.97 : 49.97 - 0.41 * easeInOut(clamp((tSim - 111.665) / 2.9))) : (49.56 + 0.18 * easeInOut((tSim - 117.4) / 1.5));
      const xx = lerp(92, 456, u), yy = lerp(138, 212, (49.99 - fv) / 0.47);
      fd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${fd}" fill="none" stroke="${recP > 0.4 ? C.ps : C.fault}" stroke-width="4"/>`;

    // Left: crowded crimson overload arrows on AC corridor (thinning as recovery proceeds)
    out += rr(60, 300, 400, 500, '#0B1322', '#2B3B54', 2, 16);
    out += txt(260, 350, '交流联络线走廊', 'sans', 28, C.text, 'font-weight="700"');
    for (let k = 0; k < 5; k++) {
      const yy = 410 + k * 70;
      out += ln(100, yy, 420, yy, C.ps, 6, 'opacity="0.45"');
      const nArrows = 4;
      const op = (1 - 0.7 * recP) * (0.75 + 0.25 * Math.sin(t * 12 + k));
      for (let a = 0; a < nArrows; a++) {
        const xx = lerp(108, 392, ((t * (0.9 + k * 0.1) + a / nArrows) % 1));
        out += arrowHead(xx - 18, yy, xx + 14, yy, C.fault, 7, 16, `opacity="${op.toFixed(2)}"`);
      }
    }
    out += txt(260, 782, '过载潮流拥挤', 'sans', 26, C.fault, 'font-weight="700"');

    // Right: governor unit boosting output + UFLS switches steadying
    out += rr(1440, 300, 420, 500, '#0B1322', '#2B3B54', 2, 16);
    out += txt(1650, 350, '调频机组加力', 'sans', 28, C.text, 'font-weight="700"');
    // turbine icon
    out += circ(1540, 462, 46, '#132238', C.ps, 3);
    for (let b = 0; b < 4; b++) {
      const a = t * 4 + b * Math.PI / 2;
      out += `<ellipse cx="${1540 + 20 * Math.cos(a)}" cy="${462 + 20 * Math.sin(a)}" rx="14" ry="6" fill="${C.ps}" transform="rotate(${a * 180 / Math.PI} ${1540 + 20 * Math.cos(a)} ${462 + 20 * Math.sin(a)})"/>`;
    }
    // rising output bar (top stays >=392px, >=36px below title glyph bottom)
    const outBarH = 72 + 96 * easeOut((t - 114.8) / 1.6);
    out += rr(1640, 560 - outBarH, 70, outBarH, C.ps, C.fusion, 1.5, 6, 'data-qc-fg="j30-bar"');
    out += txt(1675, 598, '出力上调', 'sans', 24, C.ps, 'font-weight="700"');
    // UFLS switches icons (3 switches trembling then steady)
    for (let s = 0; s < 3; s++) {
      const sx = 1510 + s * 96, sy = 690;
      const jit = (1 - recP) * Math.sin(t * 40 + s) * 3;
      out += `<g transform="translate(${jit.toFixed(2)} 0)">`;
      out += ln(sx - 28, sy, sx - 8, sy, C.neutral, 3) + ln(sx + 8, sy, sx + 28, sy, C.neutral, 3);
      out += ln(sx - 8, sy, sx + 8, sy - 16, C.neutral, 3.5);
      out += circ(sx - 8, sy, 4, C.neutral) + circ(sx + 8, sy, 4, C.neutral);
      out += `</g>`;
    }
    out += txt(1650, 754, '低频减载稳住', 'sans', 24, C.dim, 'font-weight="500"');

    // Center standard book silhouette rising in last 1.5s
    const bookP = easeOut((t - 117.45) / 0.6);
    if (bookP > 0.01) {
      const by = lerp(850, 712, bookP);
      out += `<g opacity="${bookP.toFixed(3)}">`;
      out += rr(760, by - 74, 400, 148, '#1A2538', C.ps, 3, 10, 'filter="url(#glowSoft)"');
      out += rr(772, by - 64, 14, 128, C.ps, 'none', 0, 4);
      out += ln(810, by - 30, 1110, by - 30, C.ps, 1.5, 'opacity="0.5"');
      out += txt(975, by + 20, '安全导则', 'serif', 40, C.ps, 'font-weight="900" letter-spacing="6"');
      out += `</g>`;
    }

    out += finishOverlay();
    return out;
  };

  /* ---------------- J31 GB 38755—2019 代替 DL 755—2001 ---------------- */
  S.J31 = function (t) {
    const openP = easeInOut((t - 120.4) / 0.65);
    const hlP = easeInOut((t - 121.2) / 0.6);
    let out = baseBg(true);

    // Persistent top standard info banner (all key standard info always visible)
    out += rr(150, 44, 1620, 134, '#0B1322', C.ps, 2.2, 14);
    out += txt(192, 112, 'GB 38755—2019', 'mono', 42, C.ps, 'text-anchor="start" font-weight="500"');
    out += txt(720, 112, '代替 DL 755—2001', 'sans', 30, C.neutral, 'text-anchor="start" font-weight="700"');
    out += txt(192, 158, '《电力系统安全稳定导则》 · 国家标准公告 2019 年第 17 号', 'sans', 24, C.dim, 'text-anchor="start" font-weight="500"');
    out += txt(1728, 112, '2020-07-01 实施', 'mono', 26, C.text, 'text-anchor="end" font-weight="500"');
    out += txt(1728, 158, '2019-12-31 发布', 'mono', 24, C.dim, 'text-anchor="end" font-weight="500"');

    if (openP < 0.5) {
      // Closed hardcover standard book (no emblem, no red official header)
      const cx = 960, topY = 228, w = 660, h = 596;
      out += `<polygon points="${cx + w / 2},${topY + 16} ${cx + w / 2 + 32},${topY - 4} ${cx + w / 2 + 32},${topY + h - 10} ${cx + w / 2},${topY + h}" fill="#D8CFBA"/>`;
      out += rr(cx - w / 2, topY, w, h, '#1A263B', C.ps, 3.5, 16, 'filter="url(#glowSoft)"');
      // cloth weave texture lines
      for (let yy = topY + 16; yy < topY + h - 10; yy += 14) out += ln(cx - w / 2 + 16, yy, cx + w / 2 - 16, yy, '#24334E', 1);
      out += rr(cx - w / 2 + 28, topY + 28, w - 56, h - 56, 'none', C.ps, 1.8, 8, 'stroke-opacity="0.55"');
      out += rr(cx - w / 2, topY, 34, h, '#141E30', C.ps, 2, 10);
      out += txt(cx + 12, topY + 186, '电力系统安全稳定导则', 'serif', 46, C.ps, 'font-weight="900" letter-spacing="3"');
      out += ln(cx - 220, topY + 232, cx + 220, topY + 232, C.ps, 2);
      out += txt(cx + 12, topY + 322, 'GB 38755—2019', 'mono', 46, C.fusion, 'font-weight="500"');
      out += txt(cx + 12, topY + 404, '代替 DL 755—2001', 'sans', 32, C.neutral, 'font-weight="500"');
      out += txt(cx + 12, topY + 492, '中华人民共和国国家标准', 'sans', 26, C.dim, 'font-weight="500"');
      out += txt(cx + 12, topY + 534, '国家市场监督管理总局 · 国家标准化管理委员会', 'sans', 24, C.text, 'font-weight="500"');
      out += txt(cx + 12, topY + 568, '国家能源局（归口）', 'sans', 24, C.dim, 'font-weight="500"');
    } else {
      // Open clean standard pages
      const bx = 120, by = 206, bw = 1680, bh = 630;
      out += `<g opacity="${openP.toFixed(3)}">`;
      out += rr(bx - 16, by - 12, bw + 32, bh + 24, '#2A3A54', C.ps, 2.5, 18);
      out += `<polygon points="${bx},${by} ${bx + bw / 2 - 6},${by + 10} ${bx + bw / 2 - 6},${by + bh - 6} ${bx},${by + bh - 10}" fill="#EDE5D2"/>`;
      out += `<polygon points="${bx + bw},${by} ${bx + bw / 2 + 6},${by + 10} ${bx + bw / 2 + 6},${by + bh - 6} ${bx + bw},${by + bh - 10}" fill="#F3ECDC"/>`;
      out += rr(bx + bw / 2 - 5, by + 8, 10, bh - 16, '#8E7E62', 'none', 0, 4, 'opacity="0.5"');

      // Left page: concise three-defense-lines hierarchy points (replacing blank placeholder bars)
      out += txt(bx + 80, by + 48, '国家市场监督管理总局 · 国家标准化管理委员会发布', 'sans', 24, '#6B593F', 'text-anchor="start" font-weight="500"');
      out += txt(bx + 80, by + 98, '三道防线 · 层级要点', 'sans', 28, '#4A3D2C', 'text-anchor="start" font-weight="700"');
      const defPoints = [
        { t: '第1道 · 继电保护切除故障', c: '#8C5A1E' },
        { t: '第2道 · 安控措施平衡功率', c: '#8C5A1E' },
        { t: '第3道 · 解列与紧急控制防崩溃', c: '#8C5A1E' }
      ];
      defPoints.forEach((d, i) => {
        const ly = by + 172 + i * 58;
        out += rr(bx + 76, ly - 24, 6, 32, '#B58A35', 'none', 0, 2);
        out += txt(bx + 98, ly, d.t, 'sans', 26, '#3D2F20', 'text-anchor="start" font-weight="700"');
      });
      // Three defense lines rings on left page bottom-left (rings rightmost x=552)
      [62, 92, 122].forEach(r => out += circ(bx + 310, by + 470, r, 'none', '#B58A35', 2.5, 'stroke-opacity="0.65"'));
      out += txt(bx + 480, by + 450, '三道防线安全体系', 'sans', 30, '#4A3D2C', 'text-anchor="start" font-weight="700"');
      out += txt(bx + 480, by + 504, '第一级标准 → 金盾承接冲击', 'sans', 26, '#5C4C36', 'text-anchor="start" font-weight="500"');

      // Right page: highlighted core clause box (荧光笔横扫), frame kept inside paper margins
      const tx = bx + bw / 2 + 60;
      out += txt(tx, by + 88, '核心安全标准条文', 'sans', 28, '#4A3D2C', 'text-anchor="start" font-weight="700"');
      for (let r = 0; r < 3; r++) {
        const ly = by + 146 + r * 44;
        out += ln(tx, ly, tx + bw * 0.28, ly, '#C5B99F', 5, 'stroke-linecap="round"');
      }
      // Highlight background sweeping width
      const boxW = 700, boxH = 92;
      const boxX = tx, boxY = by + 318;
      out += rr(boxX - 16, boxY - 10, boxW + 32, boxH + 20, '#E4D8BA', '#B58A35', 2, 12, 'data-qc-box="j31-hlbox"');
      if (hlP > 0) {
        out += `<rect x="${boxX}" y="${boxY}" width="${boxW * hlP}" height="${boxH}" fill="#F3CF6A" opacity="0.92"/>`;
      }
      out += txt(boxX + 24, boxY + 60, '特高压直流单换流器闭锁纳入第一级标准', 'sans', 30, '#1B2536', `text-anchor="start" font-weight="700" opacity="${clamp(hlP * 2).toFixed(2)}"`);

      // Gold shield seal in independent zone below highlight box (never overlaps box or text at any frame)
      const shP = easeOut((t - 122.0) / 0.5);
      if (shP > 0.01) {
        const scx = boxX + boxW / 2, scy = lerp(730, 724, shP);
        out += `<g transform="translate(${scx.toFixed(1)} ${scy.toFixed(2)}) scale(${lerp(0.42, 0.68, shP).toFixed(3)})" opacity="${shP.toFixed(3)}" data-qc-fg="j31-shield">`;
        out += `<circle cx="0" cy="16" r="106" fill="#E4D6B6" stroke="#B58A35" stroke-width="2.5" opacity="0.7"/>`;
        out += `<path d="M0,-88 L96,-56 L96,16 C96,74 42,112 0,132 C-42,112 -96,74 -96,16 L-96,-56 Z" fill="#D9AE62" stroke="#8C6420" stroke-width="4.5"/>`;
        out += `<polyline points="-34,12 -8,38 42,-24" fill="none" stroke="#1B2536" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
        out += `</g>`;
      }
      out += `</g>`;
    }

    out += finishOverlay();
    return out;
  };

  /* ---------------- J32 直流偏磁 ---------------- */
  S.J32 = function (t) {
    let out = baseBg(true);
    const groundY = 282;
    // Soil cross-section
    out += `<rect x="0" y="${groundY}" width="1920" height="780" fill="#121A29"/>`;
    for (let k = 0; k < 4; k++) {
      const sy = groundY + 90 + k * 130;
      out += `<path d="M0,${sy} Q480,${sy - 20} 960,${sy + 10} T1920,${sy - 6}" fill="none" stroke="#1A2538" stroke-width="3"/>`;
    }
    out += `<line x1="0" y1="${groundY}" x2="1920" y2="${groundY}" stroke="#4A5B74" stroke-width="4"/>`;
    // Converter station left above ground
    out += panel(80, 104, 250, 168, C.pe);
    out += txt(205, 160, '换流站', 'sans', 30, C.pe, 'font-weight="700"');
    out += txt(205, 212, '接地极', 'sans', 26, C.dim, 'font-weight="500"');
    out += txt(48, 326, '地面', 'sans', 24, C.dim, 'text-anchor="start" font-weight="700"');
    out += ln(205, 272, 205, 420, C.pe, 8);

    // Soil radial DC current paths from left electrode (205, 420) spreading toward right neutral point (1050, 380)
    const paths = [
      `M205,420 C480,${lerp(420, 340, 1)} 760,340 1040,380`,
      `M205,430 C460,480 740,500 1040,390`,
      `M205,436 C430,560 720,610 1040,396`,
      `M205,414 C470,330 760,300 1040,370`,
      `M205,445 C420,680 700,720 1040,404`
    ];
    out += paths.map((d, i) => `<path d="${d}" fill="none" stroke="${C.pe}" stroke-width="${i === 1 ? 7 : 4}" stroke-dasharray="16 14" stroke-dashoffset="${(-t * 120 - i * 20).toFixed(1)}" opacity="${i === 1 ? 0.95 : 0.65}" filter="url(#glowSoft)"/>`).join('');

    // Right transformer with neutral grounding lead climbing into winding
    // Neutral grounding lead from bottom of transformer down into soil at x=1060
    out += `<path d="M1080,470 L1080,540 L1040,540 L1040,398" fill="none" stroke="${C.pe}" stroke-width="6" stroke-linecap="round"/>`;
    out += arrowHead(1040, 444, 1040, 396, C.pe, 5, 20);
    out += txt(1116, 430, '中性点接地线', 'sans', 24, C.pe, 'text-anchor="start" font-weight="700"');

    // Transformer tank & iron core cutaway (above ground right, x=1180..1620)
    out += panel(1190, 84, 680, 440, C.ps);
    out += txt(1530, 140, '交流变压器铁芯', 'sans', 30, C.text, 'font-weight="700"');
    // closed rectangular iron core loop
    const icx = 1380, icy = 300, iw = 220, ih = 200, th = 36;
    out += `<path d="M${icx},${icy} h${iw} v${ih} h-${iw} Z M${icx + th},${icy + th} v${ih - 2 * th} h${iw - 2 * th} v-${ih - 2 * th} Z" fill="#36455C" fill-rule="evenodd" stroke="#7E90A8" stroke-width="2"/>`;
    // windings on left leg
    for (let k = 0; k < 5; k++) out += rr(icx - 12, icy + 36 + k * 28, th + 24, 18, 'none', C.ps, 3, 4);
    // connection from transformer neutral to ground lead
    out += `<path d="M1310,${icy + 150} L1080,470" fill="none" stroke="${C.pe}" stroke-width="5" opacity="0.8"/>`;

    // Flux waveform plot on right half of top panel (x=1600..? panel width limited) -> place dedicated flux waveform card below ground right!
    out += rr(1160, 566, 710, 282, '#0D1626', '#2B3D58', 2, 14, 'data-j32-wave-card="1"');
    out += txt(1188, 604, '铁芯磁通与励磁电流畸变', 'sans', 26, C.text, 'text-anchor="start" font-weight="700" data-j32-wave-title="1"');
    const wx0 = 1200, wx1 = 1640;
    const yZero = 702, phiAmp = 36, phiDc = 15, satFlux = 32;
    const ySat = yZero - satFlux; // 670: positive saturation ceiling on screen
    const iBaseY = 780, iSpikeH = 40; // current spikes rise upward from 780 to 740 (>=16px clear of gold min 723)
    const satSinThresh = (satFlux - phiDc) / phiAmp;
    out += ln(wx0, yZero, wx1, yZero, '#3B4E6B', 1.8, 'stroke-dasharray="6 6" data-j32-zero-axis="1"');
    out += ln(wx0, iBaseY, wx1, iBaseY, '#3B4E6B', 1.4, 'stroke-dasharray="4 6" opacity="0.8" data-j32-i-base="1"');
    out += ln(wx0, ySat, wx1, ySat, C.fault, 1.6, 'stroke-dasharray="8 6" opacity="0.75" data-j32-sat-line="1"');
    let fd = '', cd = '';
    const NW = 360;
    for (let i = 0; i <= NW; i++) {
      const u = i / NW;
      const ph = u * 3.0 * Math.PI - t * 4;
      const sPh = Math.sin(ph);
      // Flux in physical up-positive units: DC bias lifts mean above 0; positive peaks saturate at satFlux.
      const phiPhys = Math.min(satFlux, phiAmp * sPh + phiDc);
      const yPhi = yZero - phiPhys;
      // Magnetizing current positive spikes sit strictly inside positive-half saturation intervals (|d|<0.62 < arccos(thresh)).
      const dWrap = Math.atan2(Math.sin(ph - Math.PI / 2), Math.cos(ph - Math.PI / 2));
      const spike = Math.max(0, 1 - Math.abs(dWrap) / 0.62);
      const yI = iBaseY - iSpikeH * spike;
      const xx = lerp(wx0, wx1, u);
      fd += (i === 0 ? 'M' : 'L') + xx.toFixed(2) + ',' + yPhi.toFixed(2);
      cd += (i === 0 ? 'M' : 'L') + xx.toFixed(2) + ',' + yI.toFixed(2);
    }
    out += `<path d="${fd}" fill="none" stroke="${C.ps}" stroke-width="4.5" stroke-linejoin="round" data-j32-phi="1" data-y-sat="${ySat}" data-y-zero="${yZero}"/>`;
    out += `<path d="${cd}" fill="none" stroke="${C.fault}" stroke-width="3.5" stroke-linejoin="round" data-j32-iexc="1" data-y-base="${iBaseY}"/>`;
    out += placeTxt('磁场饱和线', 'sans', 24, C.fault, 'font-weight="700" text-anchor="start" data-j32-sat-lbl="1"', { left: wx1 + 16, bottom: ySat - 12 }).svg;
    out += placeTxt('金色：磁通整体上移', 'sans', 24, C.ps, 'font-weight="700" text-anchor="start" data-j32-leg-gold="1"', { left: 1192, top: 796 }).svg;
    out += placeTxt('绯红：励磁电流尖刺', 'sans', 24, C.fault, 'font-weight="700" text-anchor="end" data-j32-leg-red="1"', { right: 1840, top: 796 }).svg;

    // Big title badge top-left/mid (clear of transformer)
    out += chip(720, 148, 380, 84, '直流偏磁', C.ps, C.ps, '#0B1220', 48);
    out += txt(720, 218, '直流分量偏移零轴', 'sans', 28, C.fusion, 'font-weight="700"');

    out += finishOverlay();
    return out;
  };

  /* ---------------- J33 MMC 叠出光滑正弦 ---------------- */
  S.J33 = function (t) {
    const w = (t - 127.4201) * 3.2;
    const N = 16;
    const levelCount = Math.round(N * (0.5 + 0.5 * Math.sin(w)));
    let out = baseBg(true);

    // Left 22% grey LCC contrast (quiet background)
    out += rr(40, 140, 380, 650, '#0B1322', '#263449', 2, 18);
    out += txt(230, 196, '传统 LCC', 'sans', 28, '#8E9BAE', 'font-weight="700"');
    out += scrSymbol(230, 286, '#4A5568', 1.35);
    out += txt(230, 386, '少数大阶梯', 'sans', 24, '#7B889C', 'font-weight="500"');
    // coarse 6-step waveform
    let ld = '';
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const val = Math.round(Math.sin(u * 2 * Math.PI) * 3) / 3;
      const xx = lerp(78, 382, u), yy = 580 - val * 105;
      ld += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${ld}" fill="none" stroke="#6B7B91" stroke-width="4" stroke-linejoin="round"/>`;
    out += txt(230, 748, '灰色陪衬', 'sans', 24, '#5E6B7E', 'font-weight="500"');

    // Right main area: 16 submodule drawers column (left of main right block)
    out += txt(640, 72, 'MMC 桥臂子模块（16 个抽屉示意）', 'sans', 28, C.pe, 'font-weight="700"');
    const dx = 500, dw = 360, dh = 40, dg = 6, dy0 = 96;
    for (let k = 0; k < N; k++) {
      // bottom modules inserted first (k from bottom: index from bottom = N-1-k)
      const fromBottom = N - 1 - k;
      const inserted = fromBottom < levelCount;
      const y = dy0 + k * (dh + dg);
      out += `<g data-j33-drawer="${k}">`;
      out += rr(dx, y, dw, dh, inserted ? 'rgba(62,198,243,0.24)' : '#0F1B2C', C.pe, 2, 8, `opacity="${inserted ? 1 : 0.42}"`);
      out += circ(dx + 20, y + dh / 2, 6.5, inserted ? C.fusion : '#334155');
      out += txt(dx + 40, y + 29, 'I | C', 'mono', 24, C.fusion, 'font-weight="500" text-anchor="start" data-j33-ic="1"');
      out += rr(dx + 132, y + 11, 38, dh - 22, 'none', C.pe, 2, 4, 'data-j33-swbox="1"');
      out += rr(dx + 180, y + 11, 38, dh - 22, 'none', C.pe, 2, 4, 'data-j33-swbox="1"');
      out += ln(dx + 254, y + 28, dx + 338, y + 28, C.neutral, 2, 'opacity="0.5"');
      out += rr(dx + 260, y + 18, 72, 8, C.pe, 'none', 0, 3);
      out += `</g>`;
    }

    // Right oscilloscope panel: real-time quantized voltage matching levelCount & sine reference
    out += panel(904, 96, 976, 690, C.pe);
    out += txt(948, 152, 'MMC 输出电压（多级合成）', 'sans', 30, C.pe, 'text-anchor="start" font-weight="700"');
    out += txt(1840, 152, '正弦参考', 'sans', 24, C.ps, 'text-anchor="end" font-weight="700"');

    const gx0 = 956, gx1 = 1836, gyMid = 432, amp = 210;
    out += ln(gx0, gyMid, gx1, gyMid, '#253854', 2);
    // Gold reference sine
    let rd = '';
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const yy = gyMid - amp * Math.sin(u * 2 * Math.PI - t * 3.2);
      rd += (i === 0 ? 'M' : 'L') + lerp(gx0, gx1, u).toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${rd}" fill="none" stroke="${C.ps}" stroke-width="3" stroke-dasharray="10 8" opacity="0.9"/>`;
    // Quantized staircase with N=16 levels computed from exact same function
    const steps = 160;
    let qd = '';
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const s = Math.sin(u * 2 * Math.PI - t * 3.2);
      const q = Math.round(N * (0.5 + 0.5 * s)) / (N / 2) - 1; // quantized in [-1,1]
      const xx = lerp(gx0, gx1, u), yy = gyMid - amp * q;
      qd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
      if (i < steps) {
        const uNext = (i + 1) / steps;
        const qNext = Math.round(N * (0.5 + 0.5 * Math.sin(uNext * 2 * Math.PI - t * 3.2))) / (N / 2) - 1;
        if (qNext !== q) qd += `L${lerp(gx0, gx1, uNext).toFixed(1)},${yy.toFixed(1)}`;
      }
    }
    out += `<path d="${qd}" fill="none" stroke="${C.pe}" stroke-width="4.5" filter="url(#glowSoft)"/>`;
    out += txt(gx0, 728, '子模块电容逐个投入/旁路 → 电平逼近正弦', 'sans', 26, C.text, 'text-anchor="start" font-weight="500"');

    out += txt(64, 846, 'MMC 模块化多电平换流器', 'sans', 30, C.pe, 'text-anchor="start" font-weight="700"');
    out += txt(1840, 38, 'Lesnicar & Marquardt (IEEE Power Tech 2003)', 'sans', 24, C.text, 'text-anchor="end" font-weight="500" data-j33-paper="1"');
    out += txt(1840, 78, 'Universität der Bundeswehr München', 'sans', 24, C.pe, 'text-anchor="end" font-weight="500" data-j33-affil="1"');
    out += txt(1856, 846, '慕尼黑联邦国防军大学 · IEEE Power Tech 2003', 'sans', 24, C.dim, 'text-anchor="end" font-weight="500"');

    out += finishOverlay();
    return out;
  };

  // Textbook half-bridge MMC submodule: C branch parallel to two series full-control switches with antiparallel diodes
  function halfBridgeSmSymbol(col) {
    const xCap = 1124, xD = 1180, xLeg = 1224;
    const yTop = 286, yBot = 444, yMid = 365;
    const yc1 = 323, yc2 = 407;
    let g = `<g data-j34-halfbridge="1">`;
    // Top & bottom DC rails
    g += ln(xCap, yTop, xLeg, yTop, col, 3.6) + ln(xCap, yBot, xLeg, yBot, col, 3.6);
    // Capacitor branch with plates and italic C
    g += `<g data-hbsm-cap="1">`;
    g += ln(xCap, yTop, xCap, 356, col, 3.4) + ln(xCap, 374, xCap, yBot, col, 3.4);
    g += ln(xCap - 14, 356, xCap + 14, 356, C.fusion, 4.2, 'stroke-linecap="round"') + ln(xCap - 14, 374, xCap + 14, 374, C.fusion, 4.2, 'stroke-linecap="round"');
    g += `</g>`;
    // Switch leg vertical trunk segments
    g += ln(xLeg, yTop, xLeg, yc1 - 22, col, 3.4) + ln(xLeg, yc1 + 22, xLeg, yc2 - 22, col, 3.4) + ln(xLeg, yc2 + 22, xLeg, yBot, col, 3.4);

    const drawIgt = (yc, si) => {
      let s = `<g data-hbsm-switch="1" data-switch-idx="${si}">`;
      // 3-segment channel bar at xLeg-4, vertical gate bar at xLeg-11
      s += ln(xLeg - 4, yc - 13, xLeg - 4, yc - 5, col, 3.2) + ln(xLeg - 4, yc - 3, xLeg - 4, yc + 3, col, 3.2) + ln(xLeg - 4, yc + 5, xLeg - 4, yc + 13, col, 3.2);
      s += ln(xLeg - 11, yc - 14, xLeg - 11, yc + 14, col, 3);
      // Collector & emitter L-terminals to main leg xLeg
      s += `<polyline points="${xLeg},${yc - 22} ${xLeg},${yc - 13} ${xLeg - 4},${yc - 13}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<polyline points="${xLeg},${yc + 22} ${xLeg},${yc + 13} ${xLeg - 4},${yc + 13}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      // Gate lead out to left gate terminal dot (stays clear of diode branch xD)
      s += ln(xLeg - 11, yc + 5, xLeg - 26, yc + 5, col, 2.6) + circ(xLeg - 26, yc + 5, 2.5, col);
      s += `</g>`;
      return s;
    };
    g += drawIgt(yc1, 0) + drawIgt(yc2, 1);

    // Antiparallel diode branches on xD: cathode toward upper potential of each half (pointing upward opposite IGBT)
    const drawDiode = (yd, dTop, dBot, di) => {
      let d = `<g data-hbsm-diode="1" data-diode-idx="${di}">`;
      d += ln(xD, dTop, xD, yd - 10, C.fusion, 3) + ln(xD, yd + 8, xD, dBot, C.fusion, 3);
      d += `<polygon points="${xD},${yd - 10} ${xD - 10},${yd + 8} ${xD + 10},${yd + 8}" fill="#102B3D" stroke="${C.fusion}" stroke-width="2.8" stroke-linejoin="round"/>`;
      d += ln(xD - 11, yd - 10, xD + 11, yd - 10, C.fusion, 3.2);
      d += `</g>`;
      return d;
    };
    g += drawDiode(yc1, yTop, yMid, 0) + drawDiode(yc2, yMid, yBot, 1);

    // Midpoint node joining switch midpoint and diode divider midpoint; runs to AC external terminal
    g += ln(xD, yMid, 1372, yMid, col, 3.6) + circ(xD, yMid, 3.5, col) + circ(xLeg, yMid, 4, col);
    // Bottom rail external lower terminal stub
    g += ln(xLeg, yBot, 1268, yBot, col, 3.4) + circ(1268, yBot, 5, C.fusion, col, 2, 'data-hbsm-term-low="1"');
    g += circ(1372, yMid, 5.5, C.fusion, col, 2, 'data-hbsm-term-mid="1"');
    g += placeTxt('C', 'en-it', 26, C.fusion, 'font-weight="700" text-anchor="start" data-hbsm-c-lbl="1"', { left: 1146, cy: 365 }).svg;
    g += `</g>`;
    return g;
  }

  /* ---------------- J34 柔直双向无功稳压 ---------------- */
  S.J34 = function (t) {
    let out = baseBg(true);
    out += txt(960, 90, '自换相 · 双向无功支撑', 'sans', 34, C.text, 'font-weight="700" letter-spacing="2"');

    // Left: weak AC grid + LCC failure risk
    out += panel(56, 136, 840, 704, C.neutral);
    out += txt(96, 196, '弱交流电网 + LCC', 'sans', 30, C.dim, 'text-anchor="start" font-weight="700"');
    // weak bus bar
    out += rr(126, 256, 20, 300, '#6B7B91', 'none', 0, 4);
    // jittery weak voltage sine
    let wd = '';
    for (let i = 0; i <= 160; i++) {
      const u = i / 160;
      const jitter = 1 + 0.35 * Math.sin(t * 23 + u * 31) * Math.sin(t * 13);
      const xx = lerp(170, 830, u), yy = 410 - 85 * jitter * Math.sin(u * 4 * Math.PI - t * 5);
      wd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${wd}" fill="none" stroke="${C.fault}" stroke-width="4" opacity="0.85"/>`;
    out += txt(496, 282, '弱网电压剧烈波动', 'sans', 26, C.fault, 'font-weight="700"');
    // small grey LCC valve with crimson X
    out += rr(220, 550, 220, 150, '#151E2E', '#6B7B91', 2.5, 14);
    out += scrSymbol(330, 625, '#6B7B91', 1.2);
    out += ln(222, 554, 438, 696, C.fault, 10, 'stroke-linecap="round"') + ln(438, 554, 222, 696, C.fault, 10, 'stroke-linecap="round"');
    out += chip(650, 625, 280, 64, '易换相失败', C.fault, C.fault, '#0B1220', 30);

    // Right: cyan VSC/MMC feeding island + bidirectional Q arrow
    out += panel(1024, 136, 840, 704, C.pe);
    out += txt(1064, 196, '柔性直流 VSC / MMC', 'sans', 30, C.pe, 'text-anchor="start" font-weight="700"');
    // VSC converter block: standard half-bridge submodule (2 full-control switches + antiparallel diodes + C)
    out += rr(1100, 260, 260, 210, '#102B3D', C.pe, 3, 16, 'filter="url(#glowSoft)" data-j34-conv-box="1"');
    out += halfBridgeSmSymbol(C.pe);
    out += placeTxt('全控型自换相桥', 'sans', 26, C.pe, 'font-weight="700" text-anchor="middle" data-j34-conv-cap="1"', { cx: 1230, top: 484 }).svg;

    // Smooth sine output to island
    let sd = '';
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const xx = lerp(1390, 1816, u), yy = 360 - 68 * Math.sin(u * 3 * Math.PI - t * 5);
      sd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${sd}" fill="none" stroke="${C.pe}" stroke-width="5" filter="url(#glowSoft)" data-j34-sine-out="1"/>`;
    const yy0Wave = 360 - 68 * Math.sin(-t * 5);
    out += `<line x1="1372" y1="365" x2="1390" y2="${yy0Wave.toFixed(2)}" stroke="${C.pe}" stroke-width="4.5" data-j34-ac-link="1"/>`;
    // Island load silhouette
    out += `<path d="M1440,528 Q1610,486 1780,528 Z" fill="#23354E" stroke="${C.neutral}" stroke-width="2"/>`;
    out += rr(1520, 470, 64, 52, '#1B2C44', C.fusion, 1.5, 4);
    out += rr(1610, 452, 78, 70, '#1B2C44', C.fusion, 1.5, 4);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) out += rr(1620 + c * 22, 462 + r * 26, 12, 14, C.fusion, 'none', 0, 2);
    // island label positioned below via measured stack

    // Gold-outlined BIDIRECTIONAL reactive arrow Q with measured >=14px text clearances
    const qy = 664, arrowTop = qy - 14, arrowBot = qy + 14;
    const qRuns = [{ t: '双向无功 ', italic: false, role: 'label' }, { t: 'Q', italic: true, role: 'var' }];
    const mQ = measureRuns(qRuns, 30, 'sans', C.ps, 'text-anchor="middle"');
    let islTop = 538;
    let islP = placeTxt('海岛稳定供电', 'sans', 26, C.fusion, 'font-weight="700" text-anchor="middle"', { cx: 1610, top: islTop });
    for (let it = 0; it < 4; it++) {
      const qTopCand = islP.m.y1 + 16;
      if (qTopCand + mQ.h <= arrowTop - 16) break;
      islTop -= (qTopCand + mQ.h - (arrowTop - 16));
      islP = placeTxt('海岛稳定供电', 'sans', 26, C.fusion, 'font-weight="700" text-anchor="middle"', { cx: 1610, top: islTop });
    }
    const qTopFinal = Math.max(islP.m.y1 + 16, arrowTop - 16 - mQ.h);
    const qP = placeRuns(qRuns, 30, 'sans', C.ps, 'text-anchor="middle" data-j34-q-label="1"', { cx: 1570, top: qTopFinal });
    const belowP = placeTxt('电压波动时向电网注入 / 吸收', 'sans', 26, C.text, 'font-weight="700" text-anchor="middle" data-j34-q-sub="1"', { cx: 1570, top: arrowBot + 20 });
    out += islP.svg;
    out += `<g data-j34-q-arrow="1">`;
    out += arrowHead(1360, qy, 1780, qy, C.ps, 18, 34);
    out += arrowHead(1780, qy, 1360, qy, C.ps, 18, 34);
    out += ln(1396, qy, 1744, qy, C.pe, 5);
    out += `</g>`;
    out += qP.svg + belowP.svg;

    // Balance pointer gauge stabilizing at bottom-left panel? Add small gauge center-bottom between panels? Place under VSC at (1230, 725)
    out += `<g transform="translate(1230 730)">`;
    out += `<path d="M-70,20 A72,72 0 0 1 70,20" fill="none" stroke="${C.neutral}" stroke-width="3"/>`;
    const pDef = lerp(-0.9, 0, easeInOut((t - 131.7) / 2.2));
    out += ln(0, 20, 58 * Math.sin(pDef), 20 - 58 * Math.cos(pDef), C.pe, 5, 'stroke-linecap="round"');
    out += txt(0, 52, '支撑调节平衡', 'sans', 24, C.pe, 'font-weight="700"');
    out += `</g>`;

    out += finishOverlay();
    return out;
  };

  /* ---------------- J35 柔直星点连亮与混合级联徽章 ---------------- */
  S.J35 = function (t) {
    const splitT = B(66); // 138.04828
    const lockT = splitT + 14 * SIX; // 139.9082
    const mapFadeStart = 138.32;
    const phaseAEnd = 138.385, phaseBStart = 138.38;
    const mapFade = t <= mapFadeStart ? 1 : clamp((phaseAEnd - t) / (phaseAEnd - mapFadeStart));
    const badgeP = easeInOut((t - splitT) / (lockT - splitT)); // block landing motion locked on p=14 roll end
    const badgeOp = clamp((t - phaseBStart) / 0.05);
    const titleP = clamp((t - phaseBStart) / 0.08); // 100% full bright from 138.46s across 138.50–139.50s

    let out = baseBg(true);

    if (t < phaseAEnd) {
      const cb = chinaBase({ mapH: 606, cx: 950, topY: 166, insetPos: [1636, 574], insetW: 188, insetH: 232 });
      out += `<g opacity="${mapFade.toFixed(3)}">`;
      out += cb.svg;
      out += rr(250, 44, 1420, 84, 'rgba(11,18,32,0.96)', C.pe, 2.4, 14);
      out += txt(960, 100, '2011–2015 南汇 · 南澳 · 舟山 · 厦门：柔直多点突破', 'sans', 30, C.fusion, 'font-weight="700" letter-spacing="1"');

      const stars = [
        { name: '南汇', ll: [121.92, 30.90], t0: 135.923, ox: -34, oy: -30, anc: 'end', ldx: -20 },
        { name: '南澳', ll: [117.02, 23.42], t0: 136.25, ox: -36, oy: 30, anc: 'end', ldx: -20 },
        { name: '舟山', ll: [122.20, 29.99], t0: 136.575, ox: 42, oy: -28, anc: 'start', ldx: 20 },
        { name: '厦门', ll: [118.09, 24.48], t0: 136.9, ox: -38, oy: -38, anc: 'middle', ldx: 0, ldy: -32 }
      ];
      const sps = stars.map(s => t < s.t0 ? 0 : easeOut((t - s.t0) / 0.03));

      // Coastal soft cyan area glows synchronized with star ignitions (drawn beneath lines/stars/labels)
      out += `<g data-j35-coastal-glows="1">`;
      const nhPos = cb.toS(121.92, 30.90), zsPos = cb.toS(122.20, 29.99), naPos = cb.toS(117.02, 23.42), xmPos = cb.toS(118.09, 24.48);
      const deltaSp = (sps[0] + sps[2]) / 2, minnanSp = (sps[1] + sps[3]) / 2;
      if (deltaSp > 0.01) out += `<ellipse cx="${((nhPos[0] + zsPos[0]) / 2).toFixed(1)}" cy="${((nhPos[1] + zsPos[1]) / 2).toFixed(1)}" rx="86" ry="68" fill="url(#mapCyanGlow)" opacity="${(0.24 * deltaSp).toFixed(3)}"/>`;
      if (minnanSp > 0.01) out += `<ellipse cx="${((naPos[0] + xmPos[0]) / 2).toFixed(1)}" cy="${((naPos[1] + xmPos[1]) / 2).toFixed(1)}" rx="92" ry="72" fill="url(#mapCyanGlow)" opacity="${(0.24 * minnanSp).toFixed(3)}"/>`;
      stars.forEach((s, i) => {
        if (sps[i] <= 0.01) return;
        const [x, y] = cb.toS(s.ll[0], s.ll[1]);
        out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="44" ry="40" fill="url(#mapCyanGlow)" opacity="${(0.24 * sps[i]).toFixed(3)}"/>`;
      });
      out += `</g>`;

      const connP = easeOut((t - stars[3].t0) / 0.35);
      if (connP > 0.01) {
        const pts = stars.map(s => cb.toS(s.ll[0], s.ll[1]));
        let d = `M${pts[0][0]},${pts[0][1]}`;
        pts.slice(1).forEach(p => { d += `L${p[0]},${p[1]}`; });
        out += `<path d="${d}" fill="none" stroke="${C.pe}" stroke-width="2.5" stroke-dasharray="8 10" opacity="${(0.45 * connP).toFixed(2)}"/>`;
      }

      stars.forEach((s, i) => {
        if (t < s.t0) return;
        const sp = sps[i];
        const [x, y] = cb.toS(s.ll[0], s.ll[1]);
        const stX = x + s.ox, stY = y + s.oy;
        const lbX = stX + s.ldx, lbY = stY + (s.ldy !== undefined ? s.ldy : 9);
        out += `<g opacity="${sp.toFixed(3)}" data-vsc-star="${s.name}" data-star-t0="${s.t0}" data-star-op="${sp.toFixed(4)}">`;
        // Exact geographic anchor dot + thin short leader line to staggered star badge & label
        out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${stX.toFixed(1)}" y2="${stY.toFixed(1)}" stroke="${C.pe}" stroke-width="2" opacity="0.88"/>`;
        out += circ(x, y, 4.5, C.fusion);
        out += star5(stX, stY, 16, 7, C.pe, C.fusion, 1.8);
        out += txt(lbX, lbY, s.name, 'sans', 26, C.fusion, `text-anchor="${s.anc}" font-weight="700" style="paint-order:stroke;stroke:#0B1220;stroke-width:6px;"`);
        out += `</g>`;
      });
      out += `</g>`;
    }

    // Phase B: Baihetan–Jiangsu hybrid cascade topology badge + verified MMC half-bridge icon
    if (t >= phaseBStart) {
      const offX = (1 - badgeP) * -220;
      out += `<g opacity="${badgeOp.toFixed(3)}" data-j35-phase-b="1" data-off-x="${offX.toFixed(3)}" data-badge-p="${badgeP.toFixed(5)}" data-lock-t="${lockT.toFixed(6)}">`;
      out += `<ellipse cx="960" cy="500" rx="560" ry="420" fill="url(#cyanBloom)" opacity="0.28"/>`;
      out += `<g transform="rotate(${(t * 18).toFixed(1)} 960 500)">`;
      out += `<circle cx="960" cy="500" r="332" fill="none" stroke="${C.pe}" stroke-width="3" stroke-dasharray="180 90" opacity="0.7"/>`;
      out += `</g>`;

      // Two stacked converter blocks (LCC top, MMC bottom)
      const bx = 790, bw = 340;
      out += `<g transform="translate(${offX.toFixed(1)} 0)">`;
      out += rr(bx, 236, bw, 200, '#10263A', C.pe, 3, 16, 'filter="url(#glowSoft)"');
      out += txt(bx - 42, 344, 'LCC', 'mono', 34, C.pe, 'text-anchor="end" font-weight="500"');
      out += scrSymbol(bx + 100, 326, C.pe, 0.82) + scrSymbol(bx + 236, 326, C.pe, 0.82);
      out += txt(bx + bw / 2, 408, '常规晶闸管阀（整流侧）', 'sans', 24, C.text, 'font-weight="500"');
      out += `</g>`;

      out += `<g transform="translate(${(-offX).toFixed(1)} 0)">`;
      out += rr(bx, 556, bw, 200, '#10263A', C.pe, 3, 16, 'filter="url(#glowSoft)"');
      out += txt(bx - 42, 664, 'MMC', 'mono', 34, C.pe, 'text-anchor="end" font-weight="500"');
      // Enlarged clear MMC half-bridge submodule schematic (capacitor + 2 IGBT switches + AC midpoint)
      out += halfBridgeIcon(972, 626, C.pe, 1.06) + txt(906, 634, 'C', 'mono', 24, C.fusion, 'text-anchor="end" font-weight="500"');
      out += txt(bx + bw / 2, 730, '全控子模块阀（逆变侧）', 'sans', 24, C.text, 'font-weight="500"');
      out += `</g>`;

      const lccMidX = 960 + offX, mmcMidX = 960 - offX;
      out += `<g data-j35-dc-link="1">`;
      out += `<line x1="${lccMidX.toFixed(2)}" y1="436" x2="${mmcMidX.toFixed(2)}" y2="556" stroke="${C.uhv}" stroke-width="20" stroke-linecap="round"/>`;
      out += `<line x1="${lccMidX.toFixed(2)}" y1="436" x2="${mmcMidX.toFixed(2)}" y2="556" stroke="${C.pe}" stroke-width="5" stroke-dasharray="14 10" stroke-dashoffset="${(-t * 90).toFixed(1)}"/>`;
      [ [176, 236, lccMidX, lccMidX], [756, 812, mmcMidX, mmcMidX] ].forEach(([y1, y2, x1, x2]) => {
        out += ln(x1, y1, x2, y2, C.uhv, 18, 'stroke-linecap="round"');
        out += `<line x1="${x1.toFixed(2)}" y1="${y1}" x2="${x2.toFixed(2)}" y2="${y2}" stroke="${C.pe}" stroke-width="4" stroke-dasharray="14 10" stroke-dashoffset="${(-t * 90).toFixed(1)}"/>`;
      });
      out += `</g>`;

      // Zhangbei 4-station ring icon with context short note
      const zx = 1630, zy = 256, zr = 88;
      out += `<g>`;
      out += `<circle cx="${zx}" cy="${zy}" r="${zr}" fill="none" stroke="${C.pe}" stroke-width="4" stroke-dasharray="20 14" stroke-dashoffset="${(-t * 30).toFixed(1)}" opacity="0.9"/>`;
      [0, 1, 2, 3].forEach(k => {
        const a = -Math.PI / 2 + k * Math.PI / 2;
        out += circ(zx + zr * Math.cos(a), zy + zr * Math.sin(a), 10, C.pe, C.fusion, 2);
      });
      out += txt(zx, zy + zr + 42, '张北柔直电网 2020', 'sans', 26, C.pe, 'font-weight="700"');
      out += txt(zx, zy + zr + 84, '四端 ±500 kV 柔直环网', 'sans', 24, C.dim, 'font-weight="500"');
      out += `</g>`;
      out += `</g>`;

      // Route label banner with independent clean fade reaching 100% before 02:18.5
      out += `<g opacity="${titleP.toFixed(3)}" data-j35-route-banner="1">`;
      out += rr(575, 84, 770, 74, '#0B1220', C.ps, 2.5, 14, 'filter="url(#glowSoft)"');
      out += txt(960, 132, '四川白鹤滩（LCC 整流）→ 江苏（LCC+MMC 混合级联）', 'sans', 28, C.ps, 'font-weight="700"');
      out += `</g>`;
    }

    out += finishOverlay();
    return out;
  };
  /* ---------------- J36 「双高」惯量天平 ---------------- */
  S.J36 = function (t) {
    const u = (t - 140.1739) / (144.4252 - 140.1739);
    const inertia = lerp(1.0, 0.36, easeInOut(u));
    const beamAng = (0.03 + 0.13 * u) * Math.sin((t - 140.17) * 5.2);
    const pivotX = 860, pivotY = 360, halfL = 460;

    let out = baseBg(true);

    // Fulcrum pillar
    out += `<polygon points="${pivotX},${pivotY} ${pivotX - 90},810 ${pivotX + 90},810" fill="#18253A" stroke="${C.ps}" stroke-width="3"/>`;
    out += rr(pivotX - 150, 810, 300, 24, C.ps, 'none', 0, 6);

    const lx = pivotX - halfL * Math.cos(beamAng), ly = pivotY - halfL * Math.sin(beamAng);
    const rx = pivotX + halfL * Math.cos(beamAng), ry = pivotY + halfL * Math.sin(beamAng);
    out += ln(lx, ly, rx, ry, C.ps, 14, 'stroke-linecap="round" filter="url(#glowSoft)"');
    out += circ(pivotX, pivotY, 22, C.ps, C.fusion, 4);

    // Left pan: synchronous generator rotor with gold inertia ring
    const lPanY = ly + 230;
    out += `<line x1="${lx}" y1="${ly}" x2="${lx - 130}" y2="${lPanY}" stroke="${C.neutral}" stroke-width="3"/>`;
    out += `<line x1="${lx}" y1="${ly}" x2="${lx + 130}" y2="${lPanY}" stroke="${C.neutral}" stroke-width="3"/>`;
    out += `<path d="M${lx - 180},${lPanY} L${lx + 180},${lPanY} L${lx + 130},${lPanY + 44} L${lx - 130},${lPanY + 44} Z" fill="#1B293E" stroke="${C.ps}" stroke-width="3"/>`;
    out += circ(lx, lPanY - 58, 108 * inertia + 26, 'none', C.ps, 14 * inertia + 4, `opacity="${(0.35 + 0.65 * inertia).toFixed(2)}" filter="url(#glowSoft)" data-j36-ring="1"`);
    out += circ(lx, lPanY - 58, 72 * inertia + 20, 'url(#metalBody)', C.fusion, 2.5);
    for (let k = 0; k < 6; k++) {
      const a = t * 1.5 + k * Math.PI / 3;
      out += ln(lx, lPanY - 58, lx + (64 * inertia + 18) * Math.cos(a), lPanY - 58 + (64 * inertia + 18) * Math.sin(a), '#26354B', 4);
    }
    // Fixed screen-position caption placed below the global minimum-envelope of pan & ring (never moves with tray)
    out += txt(405.9, 797, '同步机惯量环', 'sans', 28, C.ps, 'font-weight="700" data-j36-left-lbl="1"');
    out += txt(405.9, 840, inertia < 0.6 ? '惯量占比变小' : '厚重旋转惯量', 'sans', 26, C.dim, `font-weight="500" data-j36-left-sub="1"`);

    // Right pan: PV + wind turbine + inverter
    const rPanY = ry + 230;
    out += `<line x1="${rx}" y1="${ry}" x2="${rx - 130}" y2="${rPanY}" stroke="${C.neutral}" stroke-width="3"/>`;
    out += `<line x1="${rx}" y1="${ry}" x2="${rx + 130}" y2="${rPanY}" stroke="${C.neutral}" stroke-width="3"/>`;
    out += `<path d="M${rx - 180},${rPanY} L${rx + 180},${rPanY} L${rx + 130},${rPanY + 44} L${rx - 130},${rPanY + 44} Z" fill="#14293A" stroke="${C.pe}" stroke-width="3"/>`;
    out += `<polygon points="${rx - 120},${rPanY - 20} ${rx - 20},${rPanY - 52} ${rx - 4},${rPanY - 20} ${rx - 104},${rPanY}" fill="#133A5C" stroke="${C.pe}" stroke-width="3"/>`;
    const wbx = rx + 70, wby = rPanY - 8;
    out += ln(wbx, wby, wbx, wby - 118, C.pe, 5);
    for (let b = 0; b < 3; b++) {
      const a = t * 2.4 + b * 2 * Math.PI / 3;
      out += ln(wbx, wby - 118, wbx + 62 * Math.cos(a), wby - 118 + 62 * Math.sin(a), C.fusion, 5, 'stroke-linecap="round"');
    }
    out += rr(rx - 16, rPanY - 58, 58, 50, '#102B3D', C.pe, 2.5, 6);
    out += txt(rx, rPanY + 92, '风光 + 逆变器', 'sans', 28, C.pe, 'font-weight="700"');

    // Falling wind/solar icons (kept left of right-top card stack, drawn beneath cards)
    for (let k = 0; k < 4; k++) {
      const cyc = ((t * 0.65 + k * 0.25) % 1);
      const ix = rx - 150 + k * 44 + Math.sin(k * 7) * 10;
      const iy = lerp(ry - 170, rPanY - 40, cyc);
      out += `<g opacity="${(0.35 + 0.65 * Math.sin(cyc * Math.PI)).toFixed(2)}" transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)})">`;
      out += rr(-18, -12, 36, 24, '#133A5C', C.pe, 2.5, 4);
      out += `</g>`;
    }

    // Frequency swing pointer meter on left top
    const mcx = 282, mcy = 202;
    out += circ(mcx, mcy, 114, '#0B1322', C.neutral, 2.5);
    out += `<path d="M${mcx - 82},${mcy + 50} A96,96 0 0 1 ${mcx + 82},${mcy + 50}" fill="none" stroke="${C.ps}" stroke-width="5"/>`;
    const nAng = beamAng * 4.2;
    out += ln(mcx, mcy + 30, mcx + 92 * Math.sin(nAng), mcy + 30 - 92 * Math.cos(nAng), u > 0.5 ? C.fault : C.pe, 6, 'stroke-linecap="round"');
    out += txt(mcx, mcy + 154, '频率指针摆动加剧', 'sans', 26, u > 0.5 ? C.fault : C.dim, 'font-weight="700"');

    // Top-right header + verified CEPRI author affiliation + capsules (drawn last on right so clean on top)
    out += txt(1836, 88, '2018 周孝信等 ·「双高」特征', 'sans', 28, C.text, 'text-anchor="end" font-weight="700"');
    out += txt(1836, 128, '中国电力科学研究院（周孝信院士）', 'sans', 24, C.dim, 'text-anchor="end" font-weight="500" data-j36-cepri="1"');
    out += chip(1552, 178, 260, 50, '高比例新能源', C.pe, C.pe, '#0B1220', 26);
    out += chip(1560, 242, 276, 50, '高比例电力电子', C.pe, C.pe, '#0B1220', 26);

    out += finishOverlay();
    return out;
  };
  /* ---------------- J37 构网型逆变器 GFM ---------------- */
  S.J37 = function (t) {
    const tSwitch = 145.50, convDur = 0.50, tLock = tSwitch + convDur; // 145.50 -> 146.00 convergence
    const dtC = t - tSwitch;
    const mode = t < tSwitch ? 'gfl' : (t < tLock ? 'converging' : 'locked');
    const convP = mode === 'gfl' ? 0 : (mode === 'locked' ? 1 : easeInOut(clamp(dtC / convDur)));
    const wWeight = 1 - convP; // strictly monotonic non-increasing convergence weight 1 -> 0

    let out = baseBg(true);
    const topTitle = mode === 'gfl' ? '跟网 GFL（被动追随外部电网）' : (mode === 'converging' ? '构网 GFM 切换中 · 频率收敛' : '构网 GFM / 虚拟同步机');
    const topCol = mode === 'gfl' ? C.neutral : (mode === 'locked' ? C.pe : mixColor(C.neutral, C.pe, convP));
    out += txt(960, 86, topTitle, 'sans', 34, topCol, `font-weight="700" text-anchor="middle" data-j37-mode="${mode}" data-j37-top-title="1"`);

    // Inverter cabinet and measured vertical budget for core label / star glow / inner core box
    const ix = 460, iy = 420, iw = 300, ih = 390;
    const cabX = ix - iw / 2, cabY = iy - ih / 2;
    const cabCol = convP <= 0 ? C.neutral : mixColor(C.neutral, C.pe, convP);
    out += rr(cabX, cabY, iw, ih, '#102236', cabCol, 3, 18, 'filter="url(#glowSoft)" data-j37-cabinet="1"');

    const coreBoxLabel = mode === 'gfl' ? '跟随控制' : (mode === 'converging' ? '同步收敛' : '闭环控制');
    const coreLabelTxt = mode === 'gfl' ? 'PLL 被动同步' : (mode === 'converging' ? '内电势建立中' : '内电势 E∠θ');
    const eRuns = [{ t: '内电势 ', italic: false, role: 'label' }, { t: 'E', italic: true, role: 'var' }, { t: '∠', italic: false, role: 'op' }, { t: 'θ', italic: true, role: 'var' }];
    const mCoreLbl = mode === 'locked'
      ? measureRuns(eRuns, 26, 'sans', C.fusion, 'text-anchor="middle"')
      : measureTxt(coreLabelTxt, 'sans', 26, C.fusion, 'font-weight="700" text-anchor="middle"');
    const cabInnerTop = cabY + 1.5, cabInnerBot = (iy + ih / 2) - 1.5;
    const lblTop = cabInnerTop + 15; // >=14px clear of cabinet top border
    const lblBot = lblTop + mCoreLbl.h;
    const glowPad = 21; // 3 sigma of glowSoft (stdDeviation = 7)
    const tickOuterR = 71.5;
    const syStar = lblBot + 15 + glowPad + tickOuterR; // >=15px from conservative star glow top to label bottom
    const coreBoxY = +(syStar + tickOuterR + glowPad + 15).toFixed(1); // >=15px below star glow envelope
    const coreBoxH = +((cabInnerBot - 24) - coreBoxY).toFixed(1);

    const coreFill = mixColor('#1D3046', '#164E6B', convP);
    out += rr(ix - 78, coreBoxY, 156, coreBoxH, coreFill, mixColor(C.neutral, C.pe, convP), 2.5, 12, `filter="url(#glowSoft)" data-j37-core-box="1"`);
    out += placeTxt(coreBoxLabel, 'sans', 28, C.fusion, 'font-weight="700" text-anchor="middle"', { cx: ix, cy: coreBoxY + coreBoxH / 2 }).svg;

    // GFL PLL phasor ring vs GFM internal EMF star at common center syStar; star reaches full opacity at tLock
    const gflVis = mode === 'locked' ? 0 : (mode === 'gfl' ? 1 : 1 - convP);
    if (gflVis > 0.001) {
      out += `<g opacity="${gflVis.toFixed(3)}" data-j37-pll-group="1">`;
      out += circ(ix, syStar, 56, 'none', C.neutral, 3, 'stroke-dasharray="9 8"');
      out += circ(ix, syStar, 44, 'none', '#5D6E88', 1.5, 'stroke-dasharray="3 6" opacity="0.7"');
      const aPh = -1.05 + 0.24 * Math.sin(t * 14);
      const ex = ix + 44 * Math.cos(aPh), ey = syStar + 44 * Math.sin(aPh);
      out += ln(ix, syStar, ex, ey, C.neutral, 5, 'stroke-linecap="round"');
      const ah = Math.atan2(ey - syStar, ex - ix), hl = 12;
      const bxA = ex - hl * Math.cos(ah), byA = ey - hl * Math.sin(ah), pxA = 6.5 * Math.sin(ah), pyA = -6.5 * Math.cos(ah);
      out += `<polygon points="${ex.toFixed(1)},${ey.toFixed(1)} ${(bxA + pxA).toFixed(1)},${(byA + pyA).toFixed(1)} ${(bxA - pxA).toFixed(1)},${(byA - pyA).toFixed(1)}" fill="${C.neutral}"/>`;
      out += circ(ix, syStar, 5, C.neutral);
      out += `</g>`;
    }
    const gfmVis = mode === 'gfl' ? 0 : (mode === 'locked' ? 1 : convP);
    if (gfmVis > 0.001) {
      out += `<g opacity="${gfmVis.toFixed(3)}" data-j37-star-group="1">`;
      out += circ(ix, syStar, 64, 'none', C.ps, 5, 'filter="url(#glowSoft)"');
      for (let k = 0; k < 12; k++) {
        const a = t * 0.8 + k * Math.PI / 6;
        out += ln(ix + 58 * Math.cos(a), syStar + 58 * Math.sin(a), ix + 70 * Math.cos(a), syStar + 70 * Math.sin(a), C.ps, 3);
      }
      out += star5(ix, syStar, 32, 13, C.pe, C.fusion, 2);
      out += `</g>`;
    }
    if (mode === 'locked') {
      out += placeRuns(eRuns, 26, 'sans', C.fusion, 'text-anchor="middle" data-j37-core-label="1"', { cx: ix, top: lblTop }).svg;
    } else {
      out += placeTxt(coreLabelTxt, 'sans', 26, mode === 'gfl' ? C.neutral : C.fusion, 'font-weight="700" text-anchor="middle" data-j37-core-label="1"', { cx: ix, top: lblTop }).svg;
    }

    // External follow dashed Bezier link disconnects over convergence and is fully open at lock
    const linkOp = 1 - convP;
    if (linkOp > 0.001) {
      const p0 = [ix + iw / 2, 350], c1 = [760, 236], c2 = [888, 236], p3 = [1030, 350];
      const dLink = `M${p0[0]},${p0[1]} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p3[0]},${p3[1]}`;
      const tx = 3 * (p3[0] - c2[0]), ty = 3 * (p3[1] - c2[1]);
      const ang = Math.atan2(ty, tx);
      const hl = 19, hw = 8.5;
      const bx2 = p3[0] - hl * Math.cos(ang), by2 = p3[1] - hl * Math.sin(ang);
      const px2 = hw * Math.sin(ang), py2 = -hw * Math.cos(ang);
      out += `<g opacity="${linkOp.toFixed(3)}" data-j37-link-group="1">`;
      out += `<path d="${dLink}" fill="none" stroke="${mixColor(C.neutral, C.pe, convP * 0.5)}" stroke-width="3.2" stroke-dasharray="11 9" stroke-dashoffset="${(-t * 22).toFixed(1)}" data-j37-bezier="1"/>`;
      out += `<polygon points="${p3[0].toFixed(2)},${p3[1].toFixed(2)} ${(bx2 + px2).toFixed(2)},${(by2 + py2).toFixed(2)} ${(bx2 - px2).toFixed(2)},${(by2 - py2).toFixed(2)}" fill="${C.neutral}" stroke="none" stroke-dasharray="none" data-j37-tangent-arrow="1" data-tangent-deg="${(ang * 180 / Math.PI).toFixed(2)}"/>`;
      out += `</g>`;
    }

    // External voltage waveform scope: wobble weight and color share exact same convP
    const panelAcc = mixColor(C.neutral, C.pe, convP);
    out += panel(1040, 196, 820, 470, panelAcc);
    out += txt(1080, 254, '电网电压波形', 'sans', 28, C.text, 'text-anchor="start" font-weight="700"');
    const gx0 = 1084, gx1 = 1816, gy = 440, amp = 112;
    out += ln(gx0, gy, gx1, gy, '#23344E', 2);
    const waveCol = mode === 'gfl' ? C.fault : (mode === 'locked' ? C.pe : mixColor(C.fault, C.pe, Math.min(convP, 0.985)));
    let vd = '';
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const clean = Math.sin(u * 4 * Math.PI - t * 6);
      const wobble = (1 + 0.38 * Math.sin(t * 19 + u * 27)) * Math.sin(u * 4 * Math.PI - t * 6 + 0.6 * Math.sin(t * 15 + u * 12));
      const val = wWeight * wobble + (1 - wWeight) * clean;
      const xx = lerp(gx0, gx1, u), yy = gy - amp * val;
      vd += (i === 0 ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1);
    }
    out += `<path d="${vd}" fill="none" stroke="${waveCol}" stroke-width="5" filter="url(#glowSoft)" data-j37-wave="1" data-wobble-weight="${wWeight.toFixed(4)}"/>`;
    const capTxt = mode === 'gfl' ? '外部电网扰动中 · 被动跟随' : (mode === 'converging' ? '外部电网扰动衰减中 · 波形收敛' : '稳定正弦输出 · 主动撑压');
    const capCol = mode === 'gfl' ? C.fault : (mode === 'locked' ? C.pe : mixColor(C.fault, C.pe, convP));
    out += txt(gx0, 634, capTxt, 'sans', 26, capCol, 'text-anchor="start" font-weight="700" data-j37-scope-cap="1"');

    // Bottom-left synergy / mode card (state text switches with unified mode)
    const cardBorder = mixColor(C.neutral, C.ps, convP);
    out += rr(96, 678, 884, 164, '#0B1322', cardBorder, 2, 16);
    out += circ(190, 760, 46, '#1A2638', cardBorder, 3);
    out += txt(190, 772, 'G', 'mono', 32, cardBorder, 'font-weight="500"');
    const blTitle = mode === 'gfl' ? '外部电网 + 跟网逆变器' : (mode === 'converging' ? '电网 + 逆变器协同收敛' : '同步机 + 构网逆变器');
    const blSub = mode === 'gfl' ? '锁相环 PLL 被动同步外部电压' : (mode === 'converging' ? '相位与频率同步建立中' : '协同支撑电网稳定');
    out += txt(262, 752, blTitle, 'sans', 28, C.text, 'text-anchor="start" font-weight="700"');
    out += txt(262, 800, blSub, 'sans', 26, C.dim, 'text-anchor="start" font-weight="500"');

    // Frequency badge locks at exact tLock frame with all GFM labels and clean wave
    const fGfl = 49.95 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 17.1);
    const fVal = 50.00 + (fGfl - 50.00) * wWeight;
    let fNum = mode === 'locked' ? '50.00' : fVal.toFixed(2);
    if (mode !== 'locked' && fNum === '50.00') fNum = fVal >= 50 ? '50.01' : '49.99';
    const isLock = mode === 'locked';
    const fCol = isLock ? C.ps : '#F5A623';
    out += `<g data-j37-freq-badge="1" data-j37-mode="${mode}">`;
    out += rr(1040, 692, 820, 150, '#0B1322', fCol, 2.5, 16);
    out += txt(1380, 786, fNum + ' Hz', 'mono', 56, fCol, 'font-weight="500" filter="url(#glowSoft)" data-j37-freq-num="1"');
    out += txt(1820, 782, isLock ? '频率稳定' : (mode === 'converging' ? '收敛稳频中' : '跟随外部波动'), 'sans', 30, isLock ? C.fusion : '#F5A623', 'text-anchor="end" font-weight="700" data-j37-freq-status="1"');
    out += `</g>`;

    out += finishOverlay();
    return out;
  };

  /* ---------------- J38 2021 稳定分类演化树 ---------------- */
  S.J38 = function (t) {
    const u = t - 148.6764;
    const newP = easeInOut((t - 150.2) / 1.15);
    const yrVal = Math.round(lerp(2004, 2021, easeInOut(u / 1.85)));
    let out = baseBg(true);

    out += txt(960, 72, '电力系统稳定性定义与分类 · 演化', 'sans', 32, C.text, 'font-weight="700" letter-spacing="2"');
    out += txt(1840, 52, 'IEEE/CIGRE 修订版 · IEEE TPWRS', 'sans', 24, C.dim, 'text-anchor="end" font-weight="500"');
    out += txt(1840, 92, '国际联合修订（IEEE / CIGRE）', 'sans', 24, C.dim, 'text-anchor="end" font-weight="500"');

    const drawBranch = (x1, y1, cx, cy, x2, y2, col, w, p) =>
      `<path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - p)}"/>`;

    const trP = easeOut(u / 0.6);
    out += drawBranch(960, 664, 960, 580, 960, 430, C.ps, 14, trP);

    const goldBranches = [
      { end: [320, 290], ctrl: [600, 590], label: '功角稳定', en: 'Rotor Angle Stability', cx: 320, cy: 290 },
      { end: [960, 226], ctrl: [960, 320], label: '频率稳定', en: 'Frequency Stability', cx: 960, cy: 226 },
      { end: [1600, 290], ctrl: [1320, 590], label: '电压稳定', en: 'Voltage Stability', cx: 1600, cy: 290 }
    ];
    goldBranches.forEach((gb, i) => {
      const bp = easeOut((u - 0.25 - i * 0.14) / 0.7);
      out += drawBranch(960, 630, gb.ctrl[0], gb.ctrl[1], gb.end[0], gb.end[1], C.ps, 11, bp);
      out += `<path d="M960,630 Q${gb.ctrl[0]},${gb.ctrl[1]} ${gb.end[0]},${gb.end[1]}" fill="none" stroke="${C.uhv}" stroke-width="2.5" stroke-dasharray="14 18" stroke-dashoffset="${(-t * 40).toFixed(1)}" opacity="${(0.65 * bp).toFixed(2)}"/>`;
      const cp = easeOut((u - 0.55 - i * 0.14) / 0.5);
      if (cp > 0.01) {
        out += `<g opacity="${cp.toFixed(3)}">`;
        out += circ(gb.cx, gb.cy, 134, '#142033', C.ps, 4, 'filter="url(#glowSoft)"');
        out += txt(gb.cx, gb.cy - 10, gb.label, 'sans', 34, C.fusion, 'font-weight="700" letter-spacing="2"');
        out += txt(gb.cx, gb.cy + 36, gb.en, 'sans', 24, C.ps, 'font-weight="500" data-j38-classic-en="1"');
        out += `</g>`;
      }
    });

    if (newP > 0.001) {
      const cBr = [
        { end: [600, 512], ctrl: [780, 610], cx: 566, cy: 502, zh: '变流器驱动稳定', en: 'Converter-driven', w: 396 },
        { end: [1320, 512], ctrl: [1140, 610], cx: 1354, cy: 502, zh: '谐振稳定', en: 'Resonance', w: 340 }
      ];
      cBr.forEach(b => {
        out += drawBranch(960, 556, b.ctrl[0], b.ctrl[1], b.end[0], b.end[1], C.pe, 10, newP);
        out += `<path d="M960,556 Q${b.ctrl[0]},${b.ctrl[1]} ${b.end[0]},${b.end[1]}" fill="none" stroke="${C.uhv}" stroke-width="2.5" stroke-dasharray="12 16" stroke-dashoffset="${(-t * 50).toFixed(1)}" opacity="0.75"/>`;
        const x0 = b.cx - b.w / 2, y0 = b.cy - 62;
        out += rr(x0, y0, b.w, 124, '#0E1E32', C.pe, 3.5, 62, 'filter="url(#glowSoft)"');
        out += txt(b.cx, b.cy - 4, b.zh, 'sans', 34, C.fusion, 'font-weight="700" letter-spacing="1"');
        out += txt(b.cx, b.cy + 36, b.en, 'mono', 24, C.pe, 'font-weight="500"');
      });
      const dotP = clamp((t - 151.4) / 0.6);
      const breath = 1 + 0.18 * Math.sin(t * 6);
      out += circ(960, 556, 18 * breath, C.fusion, 'none', 0, `opacity="${(0.9 * dotP).toFixed(2)}" filter="url(#glowStrong)"`);
      out += `<circle cx="960" cy="556" r="${(34 * breath).toFixed(1)}" fill="none" stroke="${C.fusion}" stroke-width="2" opacity="${(0.45 * dotP).toFixed(2)}"/>`;
    }

    // Time axis: 2004 fixed at left end; 2021 slides along axis and stays pinned at right end
    out += ln(220, 672, 1700, 672, C.neutral, 3);
    out += ln(220, 658, 220, 686, C.ps, 3.5) + ln(1700, 658, 1700, 686, C.ps, 3.5);
    out += txt(220, 644, '2004', 'mono', 26, C.ps, 'font-weight="500" data-j38-yr-fixed="2004"');
    const cursorX = lerp(220, 1700, easeInOut(u / 1.85));
    out += ln(cursorX, 658, cursorX, 686, C.fusion, 4);
    out += chip(cursorX, 710, 120, 40, String(yrVal), C.fusion, C.ps, '#0B1220', 24);

    // Verified MOE first-class undergraduate course cards (no tiny text, no unverified direction claims)
    const courses = [
      { x: 36, w: 584, l1: '西安交通大学《电力电子技术》', l2: '刘进军 · 首批国家级一流本科课程', col: C.ps },
      { x: 640, w: 584, l1: '北京交通大学《电力系统分析》', l2: '郝亮亮 · 首批国家级一流本科课程', col: C.ps },
      { x: 1244, w: 640, l1: '东南大学 · 第二批国家级一流本科课程', l2: '《新能源并网的电力系统调度虚拟仿真实验》', col: C.pe }
    ];
    courses.forEach((c, i) => {
      const op = easeOut((t - (150.5 + i * 0.15)) / 0.4);
      if (op <= 0.001) return;
      const y0 = 742, h = 110;
      out += `<g opacity="${op.toFixed(3)}" data-j38-course-card="${i}">`;
      out += rr(c.x, y0, c.w, h, '#0B1322', c.col, 2.2, 14, 'opacity="0.96"');
      out += rr(c.x + 8, y0 + 18, 5, h - 36, c.col, 'none', 0, 2);
      out += txt(c.x + c.w / 2 + 4, y0 + 40, c.l1, 'sans', 26, C.text, 'font-weight="700"');
      out += txt(c.x + c.w / 2 + 4, y0 + 82, c.l2, 'sans', 24, c.col, 'font-weight="500"');
      out += `</g>`;
    });

    out += finishOverlay();
    return out;
  };
  /* ---------------- J39 三课比喻与滚奏合成电网心脏徽章 ---------------- */
  S.J39 = function (t) {
    const rollT = B(74); // 155.053336
    const lockT = rollT + 14 * SIX; // 156.9132
    const conv = easeInOut((t - rollT) / (lockT - rollT)); // 0 -> 1 by p=14, holds to end

    let out = baseBg(true);

    // --- Triptych (dissolves during convergence conv 0..1) ---
    const triOp = 1 - easeInOut(conv * 1.25);
    const capOp = 1 - clamp((t - 154.50) / 0.24); // bottom labels fully gone by 154.74s (>0.25s before 02:35 convergence)
    const pacOp = 1 - clamp((t - 154.45) / 0.30); // pacemaker pulse box & curved lead fully gone by 154.75s
    if (triOp > 0.01) {
      const panels = [
        { x: 60, w: 560, col: C.ps },
        { x: 680, w: 560, col: C.pe },
        { x: 1300, w: 560, col: C.uhv }
      ];
      out += `<g opacity="${triOp.toFixed(3)}">`;
      // connecting glowing conduits between panels
      out += ln(620, 460, 680, 460, C.fusion, 6, 'stroke-linecap="round"');
      out += ln(1240, 460, 1300, 460, C.fusion, 6, 'stroke-linecap="round"');

      // Panel 1: gold heart + ECG + phasor circle
      const p1 = panels[0], c1x = p1.x + p1.w / 2, cy1 = 410;
      out += panel(p1.x, 146, p1.w, 664, C.ps);
      out += circ(c1x, cy1, 192, 'none', C.ps, 2, 'stroke-dasharray="8 10" opacity="0.45"');
      // heart path
      const heartPath = (cx, cy, s, fill, stroke, sw) =>
        `<path d="M${cx},${cy + 88 * s} C${cx - 130 * s},${cy + 18 * s} ${cx - 122 * s},${cy - 84 * s} ${cx - 54 * s},${cy - 84 * s} C${cx - 20 * s},${cy - 84 * s} ${cx},${cy - 58 * s} ${cx},${cy - 52 * s} C${cx},${cy - 58 * s} ${cx + 20 * s},${cy - 84 * s} ${cx + 54 * s},${cy - 84 * s} C${cx + 122 * s},${cy - 84 * s} ${cx + 130 * s},${cy + 18 * s} ${cx},${cy + 88 * s} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      out += heartPath(c1x, cy1 + 10, 1.08, '#2A2114', C.ps, 5, );
      // ECG trace across heart
      out += `<path d="M${c1x - 130},${cy1 + 4} L${c1x - 62},${cy1 + 4} L${c1x - 44},${cy1 - 28} L${c1x - 22},${cy1 + 44} L${c1x - 2},${cy1 - 48} L${c1x + 16},${cy1 + 4} L${c1x + 130},${cy1 + 4}" fill="none" stroke="${C.fusion}" stroke-width="4.5" stroke-linejoin="round"/>`;
      // (orphan stethoscope U-arc removed)

      // Panel 2: pacemaker electrode pulse driving electric gate switch
      const p2 = panels[1], c2x = p2.x + p2.w / 2;
      out += panel(p2.x, 146, p2.w, 664, C.pe);
      // pacemaker pulse box + curved lead assembly: fades to zero and leaves DOM before 154.75s
      const beatPh = ((t * (1 / BEAT)) % 1);
      const dotAng = beatPh * Math.PI * 0.9;
      if (pacOp > 0.001) {
        out += `<g opacity="${pacOp.toFixed(4)}" data-qc-pacemaker="1">`;
        out += rr(c2x - 130, 214, 112, 88, '#142A3E', C.pe, 3, 18);
        out += `<path d="M${c2x - 20},258 C${c2x + 70},280 ${c2x + 90},360 ${c2x + 12},392" fill="none" stroke="${C.pe}" stroke-width="6" stroke-linecap="round"/>`;
        out += circ(c2x - 10 + 40 * Math.sin(dotAng * 1.4), 262 + beatPh * 122, 8, C.fusion, 'none', 0, 'filter="url(#glowStrong)"');
        out += `</g>`;
      }
      // Electric gate valve switch below electrode (opens/closes with beat pulse)
      const openK = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / BEAT);
      const gAng = (openK - 0.5) * 0.7;
      out += `<g transform="translate(${c2x} 500)">`;
      out += `<path d="M-120,-74 L-56,-44 L56,-44 L120,-74 L120,74 L56,44 L-56,44 L-120,74 Z" fill="#0F2333" stroke="${C.pe}" stroke-width="4"/>`;
      // two electric switch blades closing/opening
      out += ln(-52, 0, 52 * Math.cos(gAng), 52 * Math.sin(gAng) - 20, C.pe, 10, 'stroke-linecap="round"');
      out += circ(-52, 0, 10, C.fusion);
      // cyan pulse glow from electrode tip down into switch
      if (beatPh < 0.5) out += `<ellipse cx="0" cy="-64" rx="44" ry="14" fill="url(#cyanFlow)" opacity="${(1 - beatPh * 2).toFixed(2)}"/>`;
      out += `</g>`;
      // Panel 2 labels moved into shared pre-convergence fade group below

      // Panel 3: thick vermilion aorta vessel with inner corridor flow & insulator details
      const p3 = panels[2], c3x = p3.x + p3.w / 2;
      out += panel(p3.x, 146, p3.w, 664, C.uhv);
      // curved vessel outer wall & lumen
      out += `<path d="M${c3x - 50},210 C${c3x - 130},340 ${c3x + 140},420 ${c3x - 20},602 L${c3x + 74},590 C${c3x + 180},420 ${c3x - 30},300 ${c3x + 54},210 Z" fill="${C.uhv}" opacity="0.28" stroke="${C.uhv}" stroke-width="6"/>`;
      // inner flowing UHV corridor stream (vermilion shell already vessel, cyan inner light)
      out += `<path d="M${c3x + 2},220 C${c3x - 78},340 ${c3x + 154},420 ${c3x + 28},596" fill="none" stroke="${C.pe}" stroke-width="10" stroke-dasharray="26 20" stroke-dashoffset="${(-t * 150).toFixed(1)}" filter="url(#glowSoft)"/>`;
      // insulator string marks along outer vessel wall
      for (let k = 0; k < 6; k++) {
        const yy = 260 + k * 56;
        out += ln(c3x - 118, yy, c3x - 148, yy + 12, C.uhv, 4, 'stroke-linecap="round"');
      }
      out += `</g>`;
      if (capOp > 0.001) {
        // All 6 bottom caption & label-pill texts fade out together and are removed before convergence starts
        out += `<g opacity="${capOp.toFixed(4)}" data-tri-captions="1">`;
        out += txt(c1x, 646, '潮流与频率把脉全局', 'sans', 26, C.text, 'font-weight="500"');
        out += rr(p1.x + 110, 728, p1.w - 220, 60, '#141E30', C.ps, 2, 12);
        out += txt(c1x, 768, '系统分析', 'sans', 28, C.ps, 'font-weight="700" letter-spacing="3"');
        out += txt(c2x, 646, '起搏信号驱动电开关', 'sans', 26, C.text, 'font-weight="500"');
        out += rr(p2.x + 110, 728, p2.w - 220, 60, '#141E30', C.pe, 2, 12);
        out += txt(c2x, 768, '电力电子', 'sans', 28, C.pe, 'font-weight="700" letter-spacing="3"');
        out += txt(c3x, 646, '跨区输电主动脉', 'sans', 26, C.text, 'font-weight="500"');
        out += rr(p3.x + 110, 728, p3.w - 220, 60, '#141E30', C.uhv, 2, 12);
        out += txt(c3x, 768, '特高压通道', 'sans', 28, C.uhv, 'font-weight="700" letter-spacing="3"');
        out += `</g>`;
      }
    }

    // --- Convergence beams anchored from visible hub to each card's target node + composite badge ---
    const beamEndFade = easeInOut(clamp((t - (lockT - 0.32)) / 0.32));
    const beamOp = clamp((t - rollT) / 0.10) * (1 - beamEndFade);
    if (t > rollT && t < lockT && beamOp > 0.004) {
      const O = [960, 54];
      const targets = [
        { key: 'left', col: C.ps, pt: [340, 420] },
        { key: 'middle', col: C.pe, pt: [960, 198] },
        { key: 'right', col: C.uhv, pt: [1580, 430] }
      ];
      out += `<g opacity="${beamOp.toFixed(3)}" data-j39-beams="1">`;
      targets.forEach(tg => {
        out += `<line x1="${O[0]}" y1="${O[1]}" x2="${tg.pt[0]}" y2="${tg.pt[1]}" stroke="${tg.col}" stroke-width="24" stroke-linecap="round" opacity="0.16" data-j39-beam-glow="${tg.key}"/>`;
        out += `<line x1="${O[0]}" y1="${O[1]}" x2="${tg.pt[0]}" y2="${tg.pt[1]}" stroke="${tg.col}" stroke-width="6" stroke-linecap="round" filter="url(#glowSoft)" data-j39-beam-line="${tg.key}" data-target-card="${tg.key}" data-beam-color="${tg.col}"/>`;
      });
      out += `<circle cx="${O[0]}" cy="${O[1]}" r="18" fill="#0B1220" stroke="${C.fusion}" stroke-width="3" filter="url(#glowSoft)" data-j39-beam-origin="1"/>`;
      out += `<circle cx="${O[0]}" cy="${O[1]}" r="6" fill="${C.fusion}"/>`;
      targets.forEach(tg => {
        out += `<g data-j39-target="${tg.key}" data-card-key="${tg.key}"><circle cx="${tg.pt[0]}" cy="${tg.pt[1]}" r="19" fill="#0B1220" stroke="${tg.col}" stroke-width="3"/><circle cx="${tg.pt[0]}" cy="${tg.pt[1]}" r="6" fill="${tg.col}"/></g>`;
      });
      out += `</g>`;
    }

    if (conv > 0.001) {
      const bScale = lerp(0.5, 1.0, easeOut(conv));
      out += `<g transform="translate(960 480) scale(${bScale.toFixed(3)})" data-j39-badge="1">`;
      // outer vermilion-gold UHV ring
      out += `<circle cx="0" cy="0" r="238" fill="#0B1322" stroke="${C.uhv}" stroke-width="14" filter="url(#glowStrong)" data-qc-ring="j39-badge"/>`;
      out += circ(0, 0, 216, 'none', C.ps, 3, 'stroke-dasharray="12 10"');
      // middle gold phasor ring + vector arrow
      out += circ(0, 0, 166, 'none', C.ps, 5);
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        out += ln(154 * Math.cos(a), 154 * Math.sin(a), 166 * Math.cos(a), 166 * Math.sin(a), C.ps, 3);
      }
      out += arrowHead(0, 0, 110 * Math.cos(-0.7), 110 * Math.sin(-0.7), C.ps, 5, 20);
      // inner cyan power pulse heart
      const heartInner = `<path d="M0,84 C-116,18 -110,-74 -48,-74 C-18,-74 0,-52 0,-46 C0,-52 18,-74 48,-74 C110,-74 116,18 0,84 Z" fill="rgba(62,198,243,0.24)" stroke="${C.pe}" stroke-width="6" filter="url(#glowStrong)"/>`;
      out += heartInner;
      out += `<path d="M-64,4 L-26,4 L-12,-22 L8,26 L22,4 L64,4" fill="none" stroke="${C.pe}" stroke-width="5" stroke-linecap="round"/>`;
      // center warm-white highlight dot
      out += circ(0, -46, 8, C.fusion, 'none', 0, 'filter="url(#glowStrong)"');
      out += `</g>`;
    }

    out += finishOverlay();
    return out;
  };

  /* ---------------- J40 尾韵：50.00 Hz 表盘与声明 ---------------- */
  S.J40 = function (t) {
    const enterP = easeOut((t - 157.179) / 0.6);
    let out = baseBg(true);

    // Clean concentric background halo rings (no skewed bowtie polygons) & warm star points
    out += `<g data-j40-concentric-bg="1">`;
    [326, 392, 458].forEach((rrBg, idx) => {
      out += `<circle cx="960" cy="402" r="${rrBg}" fill="none" stroke="${idx === 1 ? C.pe : C.ps}" stroke-width="1.6" opacity="${(0.10 * enterP).toFixed(3)}"/>`;
    });
    out += `</g>`;
    // subtle warm white dots around
    for (let k = 0; k < 28; k++) {
      const x = 140 + (k * 271) % 1640, y = 180 + (k * 149) % 540;
      out += circ(x, y, 4, C.fusion, 'none', 0, 'opacity="0.35"');
    }

    // Clean unbroken concentric halo rings (no vermilion/red partial arcs, no polygons)
    out += `<g transform="translate(960 402) scale(${lerp(0.88, 1.0, enterP).toFixed(3)})">`;
    out += `<circle r="236" fill="none" stroke="${C.ps}" stroke-width="4" opacity="0.65" data-qc-ring="j40-halo"/>`;
    out += `<circle r="246" fill="none" stroke="${C.pe}" stroke-width="3" opacity="0.55" data-qc-ring="j40-halo"/>`;
    out += `<circle r="256" fill="none" stroke="${C.ps}" stroke-width="2.5" opacity="0.40" data-qc-ring="j40-halo"/>`;
    out += freqDial(0, 0, 186, 50.00, C.ps, '', { warn: false, readSize: 54, readoutPos: 'inside', dangerArc: false });
    out += `</g>`;

    // Sub-caption placed cleanly outside all concentric halo rings (max ring bottom 660px -> text pill top 687px)
    out += rr(960 - 176, 712 - 25, 352, 50, '#070D18', C.ps, 1.5, 25, 'opacity="0.94"');
    out += txt(960, 721, '系统恢复正常稳态', 'sans', 28, C.ps, 'font-weight="700"');

    // Serif title signature (y=770–846 block per whitelist)
    out += txt(960, 822, '三门课，一张网', 'serif', 56, C.fusion, 'font-weight="900" letter-spacing="8" filter="url(#textGlow)"');

    // Declaration lines (y=880–950 block, whitelist exception for J40, font >=24px)
    const cr1 = '代码逐帧生成 · 配乐《We Never》 · 参考链接见简介', cr2 = '含 AI 辅助生成 · 疆域参照标准地图规范';
    const mCr1 = measureTxt(cr1, 'sans', 24, '#FFFFFF', 'font-weight="500" text-anchor="middle"');
    const mCr2 = measureTxt(cr2, 'sans', 24, '#FFFFFF', 'font-weight="500" text-anchor="middle"');
    const bCr1 = +(881 - mCr1.y0).toFixed(1), bCr2 = +(949 - mCr2.y1).toFixed(1);
    out += txt(960, bCr1, cr1, 'sans', 24, C.text, 'font-weight="500" text-anchor="middle" data-j40-credit="1"');
    out += txt(960, bCr2, cr2, 'sans', 24, C.dim, 'font-weight="500" text-anchor="middle" data-j40-credit="1"');

    // Soft fade from 159.200s (leaves faint afterglow, not hard cut)
    if (t >= 159.2) {
      const fo = clamp((t - 159.2) / (159.895 - 159.2)) * 0.85;
      out += `<rect width="1920" height="1080" fill="#05070E" opacity="${fo.toFixed(3)}"/>`;
    }

    out += finishOverlay();
    return out;
  };

})();

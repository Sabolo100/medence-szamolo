const state = {
  poolDiameter: 310,
  margin: 20,
  frameHeight: 5,
  boardThickness: 2.5,
  numLegs: 16,
  shape: "octagon",
};

const shapes = [
  { key: "square", n: 4, label: "Négyzet" },
  { key: "hexagon", n: 6, label: "Hatszög" },
  { key: "octagon", n: 8, label: "Nyolcszög" },
  { key: "dodecagon", n: 12, label: "12-szög" },
];

const controls = {
  poolDiameter: ["poolDiameterNumber", "poolDiameterRange"],
  margin: ["marginNumber", "marginRange"],
  frameHeight: ["frameHeightNumber", "frameHeightRange"],
  numLegs: ["numLegsNumber", "numLegsRange"],
  boardThickness: ["boardThicknessNumber", "boardThicknessRange"],
};

const els = {};

function $(id) {
  return document.getElementById(id);
}

function fmt(x, digits = 1) {
  const value = Number.isFinite(x) ? x : 0;
  return Number(value).toLocaleString("hu-HU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function currentShape() {
  return shapes.find((shape) => shape.key === state.shape) || shapes[2];
}

function setText(id, value) {
  els[id].textContent = value;
}

function geom() {
  const n = currentShape().n;
  const D = clamp(state.poolDiameter || 0, 80, 800);
  const m = clamp(state.margin || 0, 0, 150);
  const h = clamp(state.frameHeight || 0, 2, 40);
  const t = clamp(state.boardThickness || 0, 1, 8);
  const R = D / 2;
  const aIn = R + m;
  const aOut = aIn + t;
  const piN = Math.PI / n;
  const tanP = Math.tan(piN);
  const cosP = Math.cos(piN);
  const sInner = 2 * aIn * tanP;
  const sOuter = 2 * aOut * tanP;
  const innerPerim = n * sInner;
  const innerArea = n * aIn * aIn * tanP;
  const innerCirc = aIn / cosP;
  const outerCirc = aOut / cosP;
  const miterDeg = 180 / n;
  const interiorDeg = ((n - 2) * 180) / n;
  const sa = -90 - 180 / n;
  const pts = (c) => {
    const output = [];
    for (let k = 0; k < n; k += 1) {
      const angle = ((sa + k * 360 / n) * Math.PI) / 180;
      output.push([c * Math.cos(angle), c * Math.sin(angle)]);
    }
    return output;
  };
  const outerPts = pts(outerCirc);
  const innerPts = pts(innerCirc);
  const xs = outerPts.map((p) => p[0]);
  const ys = outerPts.map((p) => p[1]);
  const bboxW = Math.max(...xs) - Math.min(...xs);
  const bboxH = Math.max(...ys) - Math.min(...ys);

  return {
    n,
    D,
    m,
    h,
    t,
    R,
    aIn,
    aOut,
    sInner,
    sOuter,
    innerPerim,
    innerArea,
    innerCirc,
    outerCirc,
    miterDeg,
    interiorDeg,
    sa,
    outerPts,
    innerPts,
    bboxW,
    bboxH,
  };
}

function fit(pts, W, H, pad) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minx = Math.min(...xs);
  const maxx = Math.max(...xs);
  const miny = Math.min(...ys);
  const maxy = Math.max(...ys);
  const bw = maxx - minx || 1;
  const bh = maxy - miny || 1;
  const sc = Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh);
  const ox = (W - bw * sc) / 2 - minx * sc;
  const oy = (H - bh * sc) / 2 - miny * sc;
  return {
    sc,
    tx: (x) => ox + x * sc,
    ty: (y) => oy + y * sc,
  };
}

function polygonIcon(shape, color) {
  const points = [];
  for (let k = 0; k < shape.n; k += 1) {
    const angle = ((-90 - 180 / shape.n + k * 360 / shape.n) * Math.PI) / 180;
    points.push(`${(11 + 8 * Math.cos(angle)).toFixed(1)},${(11 + 8 * Math.sin(angle)).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 22 22" width="22" height="22"><polygon points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="1.6"/></svg>`;
}

function icon(inner, color) {
  return `<div class="card-icon" style="width:22px;height:22px;flex:0 0 auto">
    <svg viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>
  </div>`;
}

function renderShapeOptions() {
  els.shapeOptions.innerHTML = shapes.map((shape) => {
    const active = shape.key === state.shape;
    const color = active ? "#15607a" : "#9aa2ad";
    return `<button type="button" class="shape-button ${active ? "active" : ""}" data-shape="${shape.key}" aria-pressed="${active}">
      ${polygonIcon(shape, color)}
      <span>${shape.label}</span>
    </button>`;
  }).join("");
}

function buildTop(g) {
  const W = 760;
  const H = 620;
  const pad = 104;
  const sc = Math.min((W - 2 * pad) / g.bboxW, (H - 2 * pad) / g.bboxH);
  const cx = W / 2;
  const cy = H / 2;
  const T = (p) => [cx + p[0] * sc, cy + p[1] * sc];
  const outer = g.outerPts.map(T);
  const inner = g.innerPts.map(T);
  const pp = (points) => `M${points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ")} Z`;
  const Rp = g.R * sc;
  const aInp = g.aIn * sc;
  const topY = cy - (g.bboxH / 2) * sc;
  const botY = cy + (g.bboxH / 2) * sc;
  const leftX = cx - (g.bboxW / 2) * sc;
  const rightX = cx + (g.bboxW / 2) * sc;
  const e0 = outer[0];
  const e1 = outer[1];
  const dim = "#ffd083";
  const ink = "#dcefff";
  const legsCount = clamp(state.numLegs, 4, 40);
  let legs = "";

  for (let i = 0; i < legsCount; i += 1) {
    const angle = (i / legsCount) * Math.PI * 2 - Math.PI / 2;
    const lx = cx + Math.cos(angle) * Rp;
    const ly = cy + Math.sin(angle) * Rp;
    legs += `<rect x="${(lx - 2.6).toFixed(1)}" y="${(ly - 2.6).toFixed(1)}" width="5.2" height="5.2" rx="1" transform="rotate(${(angle * 180 / Math.PI).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="#ffd083" opacity="0.9"/>`;
  }

  return `<svg viewBox="0 0 ${W} ${H}" font-family="'IBM Plex Mono',monospace">
    <defs>
      <pattern id="grd" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0 L0 0 0 28" fill="none" stroke="rgba(125,175,225,.13)" stroke-width="1"/></pattern>
      <marker id="arT" markerWidth="11" markerHeight="11" refX="8" refY="3.2" orient="auto-start-reverse"><path d="M0 0 L8 3.2 L0 6.4 Z" fill="${dim}"/></marker>
    </defs>
    <rect width="${W}" height="${H}" rx="12" fill="#0e2a44"/>
    <rect width="${W}" height="${H}" rx="12" fill="url(#grd)"/>
    <text x="22" y="34" fill="#8fb8d6" font-size="13" letter-spacing="1.5">FELÜLNÉZET · LÉPTÉK NÉLKÜL · MÉRETEK cm-BEN</text>
    <path d="${pp(outer)}" fill="rgba(184,138,78,.42)" stroke="#86d2ff" stroke-width="2.2"/>
    <path d="${pp(inner)}" fill="rgba(226,200,140,.20)" stroke="#86d2ff" stroke-width="1.4" stroke-dasharray="6 5"/>
    <circle cx="${cx}" cy="${cy}" r="${Rp.toFixed(1)}" fill="rgba(120,200,240,.26)" stroke="#cdeeff" stroke-width="2"/>
    ${legs}
    <line x1="${cx - 7}" y1="${cy}" x2="${cx + 7}" y2="${cy}" stroke="#cdeeff" stroke-width="1.2"/>
    <line x1="${cx}" y1="${cy - 7}" x2="${cx}" y2="${cy + 7}" stroke="#cdeeff" stroke-width="1.2"/>
    <line x1="${(cx - Rp).toFixed(1)}" y1="${cy}" x2="${(cx + Rp).toFixed(1)}" y2="${cy}" stroke="${dim}" stroke-width="1.4" marker-start="url(#arT)" marker-end="url(#arT)"/>
    <g><rect x="${(cx - 46).toFixed(1)}" y="${(cy - 22).toFixed(1)}" width="92" height="20" rx="5" fill="#0e2a44"/><text x="${cx}" y="${(cy - 7.5).toFixed(1)}" fill="${ink}" font-size="14" font-weight="600" text-anchor="middle">Ø ${fmt(g.D, 0)}</text></g>
    <line x1="${cx}" y1="${(cy - Rp).toFixed(1)}" x2="${cx}" y2="${(cy - aInp).toFixed(1)}" stroke="${dim}" stroke-width="1.3" marker-start="url(#arT)" marker-end="url(#arT)"/>
    <text x="${(cx + 9).toFixed(1)}" y="${(cy - (Rp + aInp) / 2 + 4).toFixed(1)}" fill="${dim}" font-size="12.5">${fmt(g.m, 0)}</text>
    <line x1="${e0[0].toFixed(1)}" y1="${(topY - 30).toFixed(1)}" x2="${e1[0].toFixed(1)}" y2="${(topY - 30).toFixed(1)}" stroke="${dim}" stroke-width="1.2" marker-start="url(#arT)" marker-end="url(#arT)"/>
    <line x1="${e0[0].toFixed(1)}" y1="${topY.toFixed(1)}" x2="${e0[0].toFixed(1)}" y2="${(topY - 34).toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <line x1="${e1[0].toFixed(1)}" y1="${topY.toFixed(1)}" x2="${e1[0].toFixed(1)}" y2="${(topY - 34).toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <text x="${cx}" y="${(topY - 37).toFixed(1)}" fill="${ink}" font-size="12.5" text-anchor="middle">oldal ${fmt(g.sOuter, 1)}</text>
    <line x1="${leftX.toFixed(1)}" y1="${botY.toFixed(1)}" x2="${leftX.toFixed(1)}" y2="${(botY + 50).toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <line x1="${rightX.toFixed(1)}" y1="${botY.toFixed(1)}" x2="${rightX.toFixed(1)}" y2="${(botY + 50).toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <line x1="${leftX.toFixed(1)}" y1="${(botY + 44).toFixed(1)}" x2="${rightX.toFixed(1)}" y2="${(botY + 44).toFixed(1)}" stroke="${dim}" stroke-width="1.3" marker-start="url(#arT)" marker-end="url(#arT)"/>
    <g><rect x="${(cx - 44).toFixed(1)}" y="${(botY + 34).toFixed(1)}" width="88" height="20" rx="5" fill="#0e2a44"/><text x="${cx}" y="${(botY + 48).toFixed(1)}" fill="${ink}" font-size="13.5" font-weight="600" text-anchor="middle">${fmt(g.bboxW, 0)}</text></g>
    <line x1="${leftX.toFixed(1)}" y1="${topY.toFixed(1)}" x2="${(leftX - 50).toFixed(1)}" y2="${topY.toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <line x1="${leftX.toFixed(1)}" y1="${botY.toFixed(1)}" x2="${(leftX - 50).toFixed(1)}" y2="${botY.toFixed(1)}" stroke="${dim}" stroke-width=".7" opacity=".55"/>
    <line x1="${(leftX - 44).toFixed(1)}" y1="${topY.toFixed(1)}" x2="${(leftX - 44).toFixed(1)}" y2="${botY.toFixed(1)}" stroke="${dim}" stroke-width="1.3" marker-start="url(#arT)" marker-end="url(#arT)"/>
    <g transform="translate(${(leftX - 44).toFixed(1)} ${cy}) rotate(-90)"><rect x="-44" y="-10" width="88" height="20" rx="5" fill="#0e2a44"/><text x="0" y="4.5" fill="${ink}" font-size="13.5" font-weight="600" text-anchor="middle">${fmt(g.bboxH, 0)}</text></g>
    <text x="${(W - 22).toFixed(1)}" y="${(H - 18).toFixed(1)}" fill="#5f86a6" font-size="12" text-anchor="end">medence (víz)  ·  homok  ·  keret (léc)</text>
  </svg>`;
}

function buildCorner(g) {
  const W = 520;
  const H = 440;
  const pad = 80;
  const th = (g.interiorDeg * Math.PI) / 180;
  const half = th / 2;
  const Tpx = 46;
  const L = 168;
  const d = Tpx / Math.sin(half);
  const dirA = ((90 - g.interiorDeg / 2) * Math.PI) / 180;
  const dirB = ((90 + g.interiorDeg / 2) * Math.PI) / 180;
  const uA = [Math.cos(dirA), Math.sin(dirA)];
  const uB = [Math.cos(dirB), Math.sin(dirB)];
  const perpA = [-uA[1], uA[0]];
  const O = [0, 0];
  const I = [0, d];
  const add = (p, u, k) => [p[0] + u[0] * k, p[1] + u[1] * k];
  const AoF = add(O, uA, L);
  const AiF = add(I, uA, L);
  const BoF = add(O, uB, L);
  const BiF = add(I, uB, L);
  const refEnd = add(O, perpA, 70);
  const ft = fit([O, I, AoF, AiF, BoF, BiF, refEnd], W, H, pad);
  const S = (p) => [ft.tx(p[0]), ft.ty(p[1])];
  const sO = S(O);
  const sI = S(I);
  const sAoF = S(AoF);
  const sAiF = S(AiF);
  const sBoF = S(BoF);
  const sBiF = S(BiF);
  const sRef = S(refEnd);
  const poly = (...points) => points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const angRef = Math.atan2(sRef[1] - sO[1], sRef[0] - sO[0]);
  const angMit = Math.atan2(sI[1] - sO[1], sI[0] - sO[0]);
  const r = 34;
  const arc = (cx, cy, a1, a2) => {
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy + r * Math.sin(a2);
    let dd = a2 - a1;
    while (dd <= -Math.PI) dd += 2 * Math.PI;
    while (dd > Math.PI) dd -= 2 * Math.PI;
    return {
      d: `M${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${Math.abs(dd) > Math.PI ? 1 : 0} ${dd > 0 ? 1 : 0} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      mid: a1 + dd / 2,
    };
  };
  const mA = arc(sO[0], sO[1], angRef, angMit);
  const iA = Math.atan2(S(add(I, uA, 40))[1] - sI[1], S(add(I, uA, 40))[0] - sI[0]);
  const iB = Math.atan2(S(add(I, uB, 40))[1] - sI[1], S(add(I, uB, 40))[0] - sI[0]);
  const rI = 30;
  let ddI = iB - iA;
  while (ddI <= -Math.PI) ddI += 2 * Math.PI;
  while (ddI > Math.PI) ddI -= 2 * Math.PI;
  const iArcD = `M${(sI[0] + rI * Math.cos(iA)).toFixed(1)} ${(sI[1] + rI * Math.sin(iA)).toFixed(1)} A ${rI} ${rI} 0 ${Math.abs(ddI) > Math.PI ? 1 : 0} ${ddI > 0 ? 1 : 0} ${(sI[0] + rI * Math.cos(iB)).toFixed(1)} ${(sI[1] + rI * Math.sin(iB)).toFixed(1)}`;
  const iMid = iA + ddI / 2;
  const tA = [(sAoF[0] + sAiF[0]) / 2, (sAoF[1] + sAiF[1]) / 2];

  return `<svg viewBox="0 0 ${W} ${H}" font-family="'IBM Plex Mono',monospace">
    <rect width="${W}" height="${H}" rx="10" fill="#fbf7ee"/>
    <text x="20" y="28" fill="#9a8a66" font-size="12.5" letter-spacing="1.1">SAROK FELÜLNÉZET · A KÉT LÉC GÉRBE ILLESZTVE</text>
    <polygon points="${poly(sO, sBoF, sBiF, sI)}" fill="#b98a4e" stroke="#5b4a2e" stroke-width="1.8"/>
    <polygon points="${poly(sO, sAoF, sAiF, sI)}" fill="#caa15f" stroke="#5b4a2e" stroke-width="1.8"/>
    <line x1="${sO[0].toFixed(1)}" y1="${sO[1].toFixed(1)}" x2="${sI[0].toFixed(1)}" y2="${sI[1].toFixed(1)}" stroke="#c0392b" stroke-width="2.6"/>
    <line x1="${sO[0].toFixed(1)}" y1="${sO[1].toFixed(1)}" x2="${sRef[0].toFixed(1)}" y2="${sRef[1].toFixed(1)}" stroke="#33506a" stroke-width="1.4" stroke-dasharray="5 4"/>
    <path d="${mA.d}" fill="none" stroke="#c0392b" stroke-width="2"/>
    <text x="${(sO[0] + (r + 15) * Math.cos(mA.mid)).toFixed(1)}" y="${(sO[1] + (r + 15) * Math.sin(mA.mid) + 4).toFixed(1)}" fill="#c0392b" font-size="15" font-weight="600" text-anchor="middle">${fmt(g.miterDeg, 1)}°</text>
    <path d="${iArcD}" fill="none" stroke="#2a6f4f" stroke-width="2"/>
    <text x="${(sI[0] + (rI + 18) * Math.cos(iMid)).toFixed(1)}" y="${(sI[1] + (rI + 18) * Math.sin(iMid) + 4).toFixed(1)}" fill="#2a6f4f" font-size="14" font-weight="600" text-anchor="middle">${fmt(g.interiorDeg, 0)}°</text>
    <circle cx="${sO[0].toFixed(1)}" cy="${sO[1].toFixed(1)}" r="3.4" fill="#5b4a2e"/>
    <circle cx="${sI[0].toFixed(1)}" cy="${sI[1].toFixed(1)}" r="3.4" fill="#5b4a2e"/>
    <line x1="${sAoF[0].toFixed(1)}" y1="${sAoF[1].toFixed(1)}" x2="${sAiF[0].toFixed(1)}" y2="${sAiF[1].toFixed(1)}" stroke="#3a2f1c" stroke-width="1.2"/>
    <text x="${(tA[0] + 14).toFixed(1)}" y="${(tA[1] + 4).toFixed(1)}" fill="#3a2f1c" font-size="12">${fmt(g.t, 1)} cm</text>
    <g transform="translate(20 ${H - 66})">
      <line x1="0" y1="6" x2="26" y2="6" stroke="#c0392b" stroke-width="2.6"/><text x="34" y="10" fill="#5b4a2e" font-size="12">gérvágás éle — beállítás: ${fmt(g.miterDeg, 1)}° (a derékszögtől)</text>
      <line x1="0" y1="28" x2="26" y2="28" stroke="#33506a" stroke-width="1.4" stroke-dasharray="5 4"/><text x="34" y="32" fill="#5b4a2e" font-size="12">derékszögű (90°) referenciaél</text>
      <text x="0" y="54" fill="#5b4a2e" font-size="12">a léc magassága: ${fmt(g.h, 0)} cm · belső szög: ${fmt(g.interiorDeg, 0)}°</text>
    </g>
  </svg>`;
}

function buildCross(g) {
  const wood = "#b98a4e";
  const sand = "#e1c684";
  const terr = "#a9885f";
  const foil = "#2e6fa1";
  const felt = "#86a08b";
  const liner = "#2f7fb0";
  const water = "rgba(125,205,235,.5)";
  const pad = "#7a5a38";
  const ink = "#2a2118";
  const labels = [
    { y: 78, c: terr, t: "1 · Talaj — tömörített altalaj", lx: 520, ly: 330 },
    { y: 120, c: foil, t: "2 · Fólia / talajtakaró", lx: 160, ly: 296 },
    { y: 162, c: sand, t: `3 · Homok ${fmt(g.h, 0)} cm — tömörítve`, lx: 380, ly: 272 },
    { y: 204, c: felt, t: "4 · Filc / geotextília", lx: 380, ly: 236 },
    { y: 246, c: liner, t: "5 · Medence alja", lx: 430, ly: 228 },
  ];
  const lab = labels.map((label) => `
    <line x1="178" y1="${label.y}" x2="${label.lx}" y2="${label.ly}" stroke="#c9bca0" stroke-width="1" stroke-dasharray="3 3"/>
    <rect x="18" y="${label.y - 12}" width="13" height="13" rx="2.5" fill="${label.c}" stroke="#0002"/>
    <text x="38" y="${label.y - 1}" fill="#3a3324" font-size="13">${label.t}</text>`).join("");

  return `<svg viewBox="0 0 860 470" font-family="'IBM Plex Sans',sans-serif">
    <rect width="860" height="470" rx="10" fill="#fbf7ee"/>
    <path d="M180 300 Q 420 292 660 300 T 1060 300 L860 470 L180 470 Z" fill="${terr}"/>
    <path d="M180 470 L860 470 L860 470 Z" fill="${terr}"/>
    <rect x="180" y="300" width="680" height="170" fill="${terr}"/>
    <path d="M198 238 L198 300 L800 300 L800 238" fill="none" stroke="${foil}" stroke-width="6" stroke-linejoin="round"/>
    <rect x="198" y="242" width="602" height="58" fill="${sand}" stroke="#caa24a"/>
    <g opacity="0.5" fill="#b8973f"><circle cx="260" cy="270" r="1.5"/><circle cx="340" cy="285" r="1.5"/><circle cx="430" cy="262" r="1.5"/><circle cx="520" cy="284" r="1.5"/><circle cx="610" cy="268" r="1.5"/><circle cx="700" cy="283" r="1.5"/><circle cx="300" cy="290" r="1.5"/><circle cx="560" cy="258" r="1.5"/></g>
    <rect x="178" y="232" width="22" height="68" rx="2" fill="${wood}" stroke="${ink}" stroke-width="1.4"/>
    <rect x="800" y="232" width="22" height="68" rx="2" fill="${wood}" stroke="${ink}" stroke-width="1.4"/>
    <rect x="200" y="232" width="600" height="10" fill="${felt}"/>
    <rect x="244" y="222" width="500" height="12" rx="5" fill="${liner}"/>
    <path d="M244 222 L244 96" stroke="${liner}" stroke-width="6" fill="none"/>
    <path d="M744 222 L744 96" stroke="${liner}" stroke-width="6" fill="none"/>
    <rect x="247" y="98" width="494" height="124" fill="${water}"/>
    <rect x="238" y="88" width="14" height="12" rx="3" fill="${liner}"/>
    <rect x="736" y="88" width="14" height="12" rx="3" fill="${liner}"/>
    <path d="M744 112 L774 220" stroke="#34506a" stroke-width="7" stroke-linecap="round"/>
    <rect x="754" y="222" width="42" height="11" rx="2" fill="${pad}" stroke="${ink}" stroke-width="1"/>
    <text x="786" y="150" fill="#34506a" font-size="12.5" text-anchor="start">tartóláb</text>
    <text x="775" y="250" fill="#5b4a2e" font-size="12" text-anchor="middle">alátét deszka</text>
    <line x1="150" y1="242" x2="150" y2="300" stroke="#c0392b" stroke-width="1.4" marker-start="url(#arC)" marker-end="url(#arC)"/>
    <defs><marker id="arC" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto-start-reverse"><path d="M0 0 L7 3 L0 6 Z" fill="#c0392b"/></marker></defs>
    <text x="142" y="275" fill="#c0392b" font-size="13" font-weight="600" text-anchor="end">${fmt(g.h, 0)} cm</text>
    <text x="494" y="160" fill="#2f6f93" font-size="14" font-weight="600" text-anchor="middle" opacity=".85">VÍZ</text>
    ${lab}
  </svg>`;
}

function materials(g) {
  const boardTotalM = (g.n * g.sOuter) / 100;
  const board3m = Math.ceil((g.n * g.sOuter) / 300);
  const sandVol = (g.innerArea / 10000) * (g.h / 100);
  const sandLoose = sandVol * 1.2;
  const sandKg = sandLoose * 1500;
  const sandBags = Math.ceil(sandKg / 25);
  const foilArea = ((g.innerArea / 10000) + (g.innerPerim / 100) * (g.h / 100)) * 1.15;
  const feltR = g.R + 10;
  const feltArea = (Math.PI * feltR * feltR / 10000) * 1.1;
  const legs = clamp(state.numLegs, 4, 40);
  const screws = g.n * 3;

  return {
    sandVol,
    rows: [
      { name: "Keretléc", value: fmt(boardTotalM, 1), unit: "m", sub: `${g.n} db × ${fmt(g.sOuter, 1)} cm (gérvágva) · kb. ${board3m} db 3 m-es léc`, color: "#b07a2e", icon: icon('<rect x="3" y="8" width="16" height="6" rx="1"/><path d="M7 8v6M11 8v6M15 8v6"/>', "#b07a2e") },
      { name: "Homok", value: fmt(sandVol, 2), unit: "m³", sub: `≈ ${fmt(sandKg, 0)} kg · kb. ${sandBags} db 25 kg-os zsák (tömörítve)`, color: "#c4892f", icon: icon('<path d="M3 16h16M5 16c1-4 3-6 6-6s5 2 6 6"/><circle cx="9" cy="12" r="0.6" fill="#c4892f"/><circle cx="13" cy="13" r="0.6" fill="#c4892f"/>', "#c4892f") },
      { name: "Talajfólia", value: fmt(foilArea, 1), unit: "m²", sub: "a keret aljára és oldalfalára, +15% átfedéssel", color: "#15607a", icon: icon('<rect x="3" y="4" width="16" height="14" rx="1"/><path d="M3 9h16M8 4v14"/>', "#15607a") },
      { name: "Filc / geotextília", value: fmt(feltArea, 1), unit: "m²", sub: "a tömörített homokra, a medence alá", color: "#2e8b6b", icon: icon('<circle cx="11" cy="11" r="7.5"/><path d="M11 3.5v15M3.5 11h15"/>', "#2e8b6b") },
      { name: "Alátét deszka", value: fmt(legs, 0), unit: "db", sub: "20×20 cm-es lapok a tartólábak alá", color: "#7a5a38", icon: icon('<rect x="4" y="4" width="14" height="14" rx="1"/>', "#7a5a38") },
      { name: "Cövek + rögzítés", value: fmt(g.n, 0), unit: "db cövek", sub: `+ ${screws} db csavar / sarokvas a sarkokhoz`, color: "#4a5a68", icon: icon('<path d="M11 3v12M7 7l4-4 4 4M8 18h6"/>', "#4a5a68") },
    ],
  };
}

function renderMaterials(rows) {
  els.materialResults.innerHTML = rows.map((row) => `<article class="material-card" style="--accent:${row.color}">
    <header>${row.icon}<span>${row.name}</span></header>
    <div class="value-row"><span class="value">${row.value}</span><span class="unit">${row.unit}</span></div>
    <p>${row.sub}</p>
  </article>`).join("");
}

function renderSpecs(g) {
  const specs = [
    { label: "Oldalak száma", value: `${g.n} db` },
    { label: "Egy oldal (belső)", value: `${fmt(g.sInner, 1)} cm` },
    { label: "Léc darabhossz (gérrel)", value: `${fmt(g.sOuter, 1)} cm` },
    { label: "Gérvágás szöge", value: `${fmt(g.miterDeg, 1)}°` },
    { label: "Belső szög", value: `${fmt(g.interiorDeg, 0)}°` },
    { label: "Belső laptól-lapig", value: `${fmt(2 * g.aIn, 0)} cm` },
    { label: "Külső befoglaló", value: `${fmt(g.bboxW, 0)} × ${fmt(g.bboxH, 0)} cm` },
    { label: "Keret belső területe", value: `${fmt(g.innerArea / 10000, 2)} m²` },
  ];
  els.specs.innerHTML = specs.map((spec) => `<div class="spec"><span>${spec.label}</span><strong>${spec.value}</strong></div>`).join("");
}

function syncInputs() {
  Object.entries(controls).forEach(([key, ids]) => {
    ids.forEach((id) => {
      const input = els[id];
      if (document.activeElement !== input) {
        input.value = state[key];
      }
    });
  });
}

function render() {
  const g = geom();
  const materialData = materials(g);
  const shapeLabel = currentShape().label;
  const frameSizeTxt = `${fmt(g.bboxW, 0)} × ${fmt(g.bboxH, 0)} cm`;

  syncInputs();
  renderShapeOptions();
  renderMaterials(materialData.rows);
  renderSpecs(g);

  setText("pool-pill", `Ø ${fmt(g.D, 0)} cm`);
  setText("shape-pill", shapeLabel);
  setText("frame-size", frameSizeTxt);
  setText("frame-area", `${fmt(g.innerArea / 10000, 2)} m²`);
  setText("step-frame-size", frameSizeTxt);
  setText("step-n", `${g.n} db`);
  setText("step-side", fmt(g.sOuter, 1));
  setText("step-miter", `${fmt(g.miterDeg, 1)}°`);
  setText("step-shape", shapeLabel);
  setText("step-sand", fmt(materialData.sandVol, 2));
  setText("step-legs", `${fmt(clamp(state.numLegs, 4, 40), 0)} tartóláb`);

  els.topView.innerHTML = buildTop(g);
  els.cornerView.innerHTML = buildCorner(g);
  els.crossView.innerHTML = buildCross(g);
}

function parseInputValue(key, rawValue) {
  let value = Number.parseFloat(rawValue);
  if (Number.isNaN(value)) value = 0;
  if (key === "numLegs") value = Math.round(value);
  return value;
}

function clampForControl(key, value) {
  const range = els[controls[key][1]];
  return clamp(value, Number.parseFloat(range.min), Number.parseFloat(range.max));
}

function bindControls() {
  Object.entries(controls).forEach(([key, ids]) => {
    ids.forEach((id) => {
      els[id].addEventListener("input", (event) => {
        state[key] = parseInputValue(key, event.target.value);
        render();
      });
      els[id].addEventListener("change", () => {
        state[key] = clampForControl(key, state[key]);
        render();
      });
    });
  });

  els.shapeOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-shape]");
    if (!button) return;
    state.shape = button.dataset.shape;
    render();
  });
}

function cacheElements() {
  [
    "shape-options",
    "pool-pill",
    "shape-pill",
    "frame-size",
    "frame-area",
    "material-results",
    "top-view",
    "corner-view",
    "cross-view",
    "specs",
    "step-frame-size",
    "step-n",
    "step-side",
    "step-miter",
    "step-shape",
    "step-sand",
    "step-legs",
    ...Object.values(controls).flat(),
  ].forEach((id) => {
    els[id] = $(id);
  });

  els.shapeOptions = els["shape-options"];
  els.materialResults = els["material-results"];
  els.topView = els["top-view"];
  els.cornerView = els["corner-view"];
  els.crossView = els["cross-view"];
}

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  bindControls();
  render();
});

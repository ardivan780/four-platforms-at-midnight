// Procedural SVG art: every courier, rival portrait, platform scene and
// the station itself is drawn from layered shapes at runtime. No emoji,
// no flat backgrounds, no image files. Deterministic per card and rule.
import { FAMILIES } from './cards.js';
import { makeRng } from './rng.js';

const SKINS = ['#f0c8a0', '#e0aa7c', '#c98a5e', '#a86b42', '#7a4a30'];
const HAIRS = ['#2a1a12', '#0d0d14', '#6b3a16', '#d8d8d8', '#8a2a12'];
let gradId = 0;
function gradient(stops, vertical = true) {
  const id = 'g' + (gradId++);
  const parts = stops.map((c, i) =>
    `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('');
  return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${parts}</linearGradient>` };
}
export function stampIcon(family, size = 18) {
  const f = FAMILIES[family];
  const paths = {
    flame: 'M12 2 C15 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 10 8 8 9 5 C10 8 12 9 12 9 C11 6 11 4 12 2 Z',
    drop: 'M12 2 C12 2 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z',
    gear: 'M12 7 a5 5 0 1 0 0 10 a5 5 0 0 0 0 -10 M12 2 l2 4 h-4 Z M12 22 l-2 -4 h4 Z M2 12 l4 -2 v4 Z M22 12 l-4 2 v-4 Z',
    leaf: 'M20 4 C10 4 4 10 4 20 C14 20 20 14 20 4 Z M4 20 C8 14 12 10 18 6',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[f.stamp]}" fill="${f.color}" stroke="${f.deep}" stroke-width="1.2"/></svg>`;
}
export function lanternIcon(lit, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 0 v3 M6 3 h12 l1.4 4 H4.6 Z" stroke="#3a2c14" stroke-width="1.6" fill="#3a2c14"/>
    ${lit ? '<circle cx="12" cy="13" r="10" fill="#ffca6a" opacity="0.4"/>' : ''}
    <rect x="4.6" y="7" width="14.8" height="12.5" rx="4" fill="${lit ? '#ffca6a' : '#2c3550'}" stroke="#3a2c14" stroke-width="1.6"/>
    ${lit ? '<circle cx="12" cy="13.2" r="4" fill="#fff3c8"/>' : ''}
    <path d="M6 19.5 h12 l-1.4 3.5 H7.4 Z" fill="#3a2c14"/></svg>`;
}
export function charmIcon(charm, size = 30) {
  const c = charm.color;
  const shapes = {
    lantern: '<rect x="8" y="6" width="8" height="11" rx="3"/><circle cx="12" cy="11" r="2.4" fill="#fff3c8"/>',
    satchel: '<rect x="4" y="9" width="16" height="10" rx="2"/><path d="M4 12 h16 M9 9 a3 3 0 0 1 6 0" fill="none"/>',
    stamp: '<rect x="9" y="3" width="6" height="7" rx="2"/><path d="M5 14 h14 l2 6 H3 Z"/>',
    parcel: '<rect x="4" y="7" width="16" height="13"/><path d="M12 7 v13 M4 12 h16" fill="none"/>',
    seal: '<circle cx="12" cy="12" r="8"/><path d="M12 7 l1.6 3.4 L17 11 l-2.6 2.4 L15 17 l-3 -1.8 L9 17 l.6 -3.6 L7 11 l3.4 -.6 Z" fill="#fff3c8"/>',
    ticket: '<rect x="3" y="8" width="18" height="9" rx="2"/><path d="M9 8 v9" stroke-dasharray="2 2" fill="none"/>',
    owl: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="11" r="2" fill="#141b3d"/><circle cx="15" cy="11" r="2" fill="#141b3d"/><path d="M11 15 h2 l-1 2 Z" fill="#141b3d"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 2 v4 M12 18 v4 M2 12 h4 M18 12 h4 M5 5 l3 3 M16 16 l3 3 M19 5 l-3 3 M8 16 l-3 3" fill="none"/>',
    drop: '<path d="M12 2 C12 2 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z"/>',
    key: '<circle cx="8" cy="12" r="5" fill="none"/><path d="M12 12 h9 M18 12 v5 M21 12 v4" fill="none"/>',
    vial: '<path d="M10 3 h4 M11 3 v6 l-4 8 a3 3 0 0 0 3 4 h4 a3 3 0 0 0 3 -4 l-4 -8 V3" fill="none"/><path d="M8 15 h8 l1.6 3.4 a2 2 0 0 1 -2 2.6 h-7.2 a2 2 0 0 1 -2 -2.6 Z"/>',
    mirror: '<ellipse cx="12" cy="10" rx="6" ry="8"/><path d="M12 18 v4 M8 22 h8" fill="none"/><path d="M9 6 l4 6" stroke="#fff" fill="none"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><g fill="${c}" stroke="#14102a" stroke-width="1.3">${shapes[charm.icon] || shapes.seal}</g></svg>`;
}
function familyParticles(family, rng, w, h, n) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = (rng() * w).toFixed(1), y = (rng() * h).toFixed(1);
    if (family === 'ember') out += `<circle cx="${x}" cy="${y}" r="${(1 + rng() * 2.4).toFixed(1)}" fill="#ffb35e" opacity="${(0.35 + rng() * 0.6).toFixed(2)}"/>`;
    else if (family === 'rain') out += `<line x1="${x}" y1="${y}" x2="${(+x - 3).toFixed(1)}" y2="${(+y + 9).toFixed(1)}" stroke="#bfeaf2" stroke-width="1.1" opacity="0.55"/>`;
    else if (family === 'brass') out += `<circle cx="${x}" cy="${y}" r="${(2 + rng() * 4).toFixed(1)}" fill="none" stroke="#ffc95e" stroke-width="1.4" opacity="0.4"/>`;
    else out += `<ellipse cx="${x}" cy="${y}" rx="${(2.4 + rng() * 3).toFixed(1)}" ry="1.6" fill="#ffb8d8" opacity="${(0.4 + rng() * 0.5).toFixed(2)}" transform="rotate(${(rng() * 90).toFixed(0)} ${x} ${y})"/>`;
  }
  return out;
}
function hatSvg(kind, color, cx, cy, s) {
  const hats = {
    cap: `<path d="M${cx - 15 * s} ${cy} a${15 * s} ${12 * s} 0 0 1 ${30 * s} 0 Z" fill="${color}"/><rect x="${cx + 8 * s}" y="${cy - 2 * s}" width="${17 * s}" height="${4 * s}" rx="${2 * s}" fill="${color}"/>`,
    bowler: `<path d="M${cx - 13 * s} ${cy} a${13 * s} ${13 * s} 0 0 1 ${26 * s} 0 Z" fill="${color}"/><ellipse cx="${cx}" cy="${cy + 1 * s}" rx="${20 * s}" ry="${4 * s}" fill="${color}"/>`,
    hood: `<path d="M${cx - 19 * s} ${cy + 14 * s} a${20 * s} ${22 * s} 0 0 1 ${38 * s} 0 l${-5 * s} ${6 * s} a${14 * s} ${15 * s} 0 0 0 ${-28 * s} 0 Z" fill="${color}"/>`,
    crown: `<path d="M${cx - 14 * s} ${cy} l${2 * s} ${-15 * s} l${8 * s} ${8 * s} l${4 * s} ${-11 * s} l${4 * s} ${11 * s} l${8 * s} ${-8 * s} l${2 * s} ${15 * s} Z" fill="#ffc95e" stroke="#8a5e14" stroke-width="${1.4 * s}"/>`,
    souwester: `<path d="M${cx - 14 * s} ${cy} a${14 * s} ${12 * s} 0 0 1 ${28 * s} 0 Z" fill="${color}"/><path d="M${cx - 21 * s} ${cy + 2 * s} q${21 * s} ${9 * s} ${42 * s} 0 l${-3 * s} ${6 * s} q${-18 * s} ${7 * s} ${-36 * s} 0 Z" fill="${color}"/>`,
    beret: `<ellipse cx="${cx + 3 * s}" cy="${cy - 6 * s}" rx="${17 * s}" ry="${7 * s}" fill="${color}"/><rect x="${cx + 2 * s}" y="${cy - 15 * s}" width="${3 * s}" height="${5 * s}" fill="${color}"/>`,
    wide: `<path d="M${cx - 12 * s} ${cy} a${12 * s} ${11 * s} 0 0 1 ${24 * s} 0 Z" fill="${color}"/><ellipse cx="${cx}" cy="${cy + 2 * s}" rx="${26 * s}" ry="${5 * s}" fill="${color}"/>`,
  };
  return hats[kind] || hats.cap;
}
function accessorySvg(kind, f, cx, cy, s) {
  const items = [
    `<rect x="${cx + 16 * s}" y="${cy}" width="${26 * s}" height="${20 * s}" rx="${3 * s}" fill="#8a5a34" stroke="#4a2c14" stroke-width="${1.6 * s}"/><path d="M${cx + 16 * s} ${cy + 7 * s} h${26 * s}" stroke="#4a2c14" stroke-width="${1.6 * s}"/><circle cx="${cx + 29 * s}" cy="${cy + 10 * s}" r="${3 * s}" fill="#ffc95e"/>`,
    `<rect x="${cx + 14 * s}" y="${cy - 4 * s}" width="${28 * s}" height="${24 * s}" fill="#d8b078" stroke="#8a5e2e" stroke-width="${1.6 * s}"/><path d="M${cx + 28 * s} ${cy - 4 * s} v${24 * s} M${cx + 14 * s} ${cy + 8 * s} h${28 * s}" stroke="#8a5e2e" stroke-width="${1.6 * s}"/>`,
    `<line x1="${cx + 20 * s}" y1="${cy - 34 * s}" x2="${cx + 20 * s}" y2="${cy + 16 * s}" stroke="#3a2c14" stroke-width="${2.4 * s}"/><rect x="${cx + 12 * s}" y="${cy - 16 * s}" width="${16 * s}" height="${20 * s}" rx="${5 * s}" fill="#ffca6a" stroke="#3a2c14" stroke-width="${1.8 * s}"/><circle cx="${cx + 20 * s}" cy="${cy - 6 * s}" r="${4.4 * s}" fill="#fff3c8"/>`,
    `<path d="M${cx - 4 * s} ${cy - 38 * s} a${38 * s} ${30 * s} 0 0 1 ${76 * s} 0 q${-10 * s} ${-7 * s} ${-19 * s} 0 q${-9 * s} ${-7 * s} ${-19 * s} 0 q${-10 * s} ${-7 * s} ${-19 * s} 0 q${-9 * s} ${-7 * s} ${-19 * s} 0 Z" fill="${f.color}" stroke="${f.deep}" stroke-width="${1.6 * s}"/><path d="M${cx + 34 * s} ${cy - 38 * s} v${52 * s}" stroke="#3a2c14" stroke-width="${2.4 * s}"/>`,
    `<path d="M${cx + 18 * s} ${cy + 14 * s} l${16 * s} ${-20 * s}" stroke="#9aa4b8" stroke-width="${5 * s}" stroke-linecap="round"/><circle cx="${cx + 36 * s}" cy="${cy - 9 * s}" r="${7 * s}" fill="none" stroke="#9aa4b8" stroke-width="${4.4 * s}"/>`,
    `<circle cx="${cx + 26 * s}" cy="${cy - 2 * s}" r="${7 * s}" fill="#ff8fc0"/><circle cx="${cx + 19 * s}" cy="${cy + 4 * s}" r="${6 * s}" fill="#ffb8d8"/><circle cx="${cx + 33 * s}" cy="${cy + 4 * s}" r="${6 * s}" fill="#ffb8d8"/><circle cx="${cx + 26 * s}" cy="${cy + 2 * s}" r="${3.4 * s}" fill="#ffe27a"/><path d="M${cx + 26 * s} ${cy + 8 * s} v${16 * s}" stroke="#2c6b3e" stroke-width="${2.6 * s}"/>`,
    `<path d="M${cx + 14 * s} ${cy + 12 * s} a${13 * s} ${15 * s} 0 0 1 ${26 * s} 0 Z" fill="#ffc95e" stroke="#8a5e14" stroke-width="${1.8 * s}"/><circle cx="${cx + 27 * s}" cy="${cy + 15 * s}" r="${3.6 * s}" fill="#8a5e14"/><rect x="${cx + 24 * s}" y="${cy - 8 * s}" width="${6 * s}" height="${7 * s}" fill="#8a5e14"/>`,
    `<rect x="${cx + 14 * s}" y="${cy - 12 * s}" width="${13 * s}" height="${34 * s}" rx="${6 * s}" fill="#f4e8c8" stroke="#b09a68" stroke-width="${1.6 * s}"/><path d="M${cx + 17 * s} ${cy - 4 * s} h${7 * s} M${cx + 17 * s} ${cy + 3 * s} h${7 * s} M${cx + 17 * s} ${cy + 10 * s} h${7 * s}" stroke="#b09a68" stroke-width="${1.8 * s}"/>`,
  ];
  return items[kind % items.length];
}
// Courier illustration: family silhouette first (Ember flame cloak + hood,
// Rain droplet canopy + sou'wester, Brass hexagon plate + bowler, Bloom
// petal collar + wide hat), then body/face/accessory for the individual.
// Halo, coat gradient and stamp medallion keep it readable at board size.
function familySilhouette(family, f, cx, shoulder, ground) {
  if (family === 'ember') {
    return `<path d="M${cx} 14 C${cx + 30} 44 ${cx + 52} 58 ${cx + 46} 96
      C${cx + 42} 122 ${cx + 24} ${ground} ${cx} ${ground}
      C${cx - 24} ${ground} ${cx - 42} 122 ${cx - 46} 96
      C${cx - 52} 58 ${cx - 30} 44 ${cx} 14 Z" fill="${f.color}" opacity="0.5"/>
      <path d="M${cx} 34 C${cx + 20} 58 ${cx + 34} 70 ${cx + 30} 100
      C${cx + 26} 122 ${cx + 14} ${ground} ${cx} ${ground}
      C${cx - 14} ${ground} ${cx - 26} 122 ${cx - 30} 100
      C${cx - 34} 70 ${cx - 20} 58 ${cx} 34 Z" fill="#ffb35e" opacity="0.45"/>`;
  }
  if (family === 'rain') {
    return `<path d="M${cx} 10 C${cx + 34} 48 ${cx + 54} 74 ${cx + 54} 104
      a54 42 0 0 1 -108 0 C${cx - 54} 74 ${cx - 34} 48 ${cx} 10 Z"
      fill="${f.color}" opacity="0.42"/>
      <path d="M${cx - 58} ${shoulder + 6} a58 40 0 0 1 116 0
      q-14 -9 -29 0 q-15 -9 -29 0 q-14 -9 -29 0 q-15 -9 -29 0 Z"
      fill="${f.deep}" stroke="${f.pale}" stroke-width="2.2" opacity="0.95"/>`;
  }
  if (family === 'brass') {
    return `<polygon points="${cx - 34},${shoulder - 34} ${cx + 34},${shoulder - 34}
      ${cx + 58},${shoulder + 8} ${cx + 40},${ground} ${cx - 40},${ground}
      ${cx - 58},${shoulder + 8}" fill="${f.color}" opacity="0.42"/>
      <polygon points="${cx - 34},${shoulder - 34} ${cx + 34},${shoulder - 34}
      ${cx + 58},${shoulder + 8} ${cx + 40},${ground} ${cx - 40},${ground}
      ${cx - 58},${shoulder + 8}" fill="none" stroke="#ffc95e"
      stroke-width="3" opacity="0.75"/>`;
  }
  let petals = '';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * 44, py = shoulder + 16 + Math.sin(a) * 40;
    petals += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="17" ry="10"
      fill="${i % 2 ? '#ff8fc0' : f.color}" opacity="0.62"
      transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
  }
  return petals;
}
export function courierArt(card, portraitCrop = false) {
  const f = FAMILIES[card.family];
  const rng = makeRng(1000 + card.art * 137);
  const sky = gradient([f.deep, '#1a1f45', f.color]);
  const coat = gradient([f.color, f.deep]);
  const body = card.art % 6;
  const familyHat = { ember: 'hood', rain: 'souwester', brass: 'bowler', bloom: 'wide' };
  const hat = card.rarity === 'legendary' ? 'crown' : familyHat[card.family];
  const skin = SKINS[card.art % SKINS.length];
  const hair = HAIRS[Math.floor(card.art / 3) % HAIRS.length];
  const widths = [58, 76, 64, 48, 84, 56];
  const heights = [88, 78, 84, 92, 80, 72];
  const bw = widths[body], bh = heights[body];
  const cx = 100, ground = 146, shoulder = ground - bh;
  const headR = body === 5 ? 20 : 17.5;
  const headCy = shoulder - headR + 7;
  const faceKind = card.art % 4;
  let roofs = '';
  for (let i = 0; i < 6; i++) {
    const x = i * 36 - 6, h = 26 + rng() * 34;
    roofs += `<rect x="${x}" y="${150 - h}" width="34" height="${h}" fill="#10142e" opacity="0.85"/><path d="M${x - 2} ${150 - h} l19 -11 l19 11 Z" fill="#0a0e24"/><rect x="${x + 7}" y="${158 - h}" width="6" height="8" fill="#ffca6a" opacity="0.9"/><rect x="${x + 20}" y="${166 - h}" width="6" height="8" fill="#ffca6a" opacity="0.55"/>`;
  }
  const face = faceKind === 1
    ? `<path d="M${cx - 9} ${headCy + 7} q9 6 18 0 l-2 6 q-7 4 -14 0 Z" fill="${hair}"/>`
    : faceKind === 2
      ? `<path d="M${cx - 13} ${headCy + 4} a13 15 0 0 0 26 0 l-4 15 a10 8 0 0 1 -18 0 Z" fill="${hair}"/>`
      : faceKind === 3
        ? `<circle cx="${cx - 7}" cy="${headCy}" r="6" fill="none" stroke="#2a2a3a" stroke-width="1.8"/><circle cx="${cx + 7}" cy="${headCy}" r="6" fill="none" stroke="#2a2a3a" stroke-width="1.8"/><path d="M${cx - 1} ${headCy} h2" stroke="#2a2a3a" stroke-width="1.8"/>`
        : `<path d="M${cx - 6} ${headCy + 8} q6 5 12 0" fill="none" stroke="#5e3420" stroke-width="2" stroke-linecap="round"/>`;
  return `<svg viewBox="${portraitCrop ? '34 6 132 144' : '0 14 200 108'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>${sky.def}${coat.def}</defs>
    <rect width="200" height="150" fill="url(#${sky.id})"/>
    <circle cx="172" cy="30" r="13" fill="#f7ead0"/><circle cx="166" cy="26" r="11" fill="${f.deep}" opacity="0.55"/>
    ${roofs}
    ${familyParticles(card.family, rng, 200, 125, 26)}
    <circle cx="${cx}" cy="${shoulder + 8}" r="54" fill="${f.pale}" opacity="0.3"/>
    <circle cx="${cx}" cy="${shoulder + 8}" r="54" fill="none" stroke="${f.pale}" stroke-width="2.4" opacity="0.65"/>
    ${familySilhouette(card.family, f, cx, shoulder, ground)}
    <ellipse cx="${cx}" cy="${ground + 1}" rx="${bw * 0.78}" ry="6.5" fill="#000" opacity="0.4"/>
    <path d="M${cx - bw / 2} ${ground} L${cx - bw / 2 + 8} ${shoulder + 13} Q${cx} ${shoulder - 5} ${cx + bw / 2 - 8} ${shoulder + 13} L${cx + bw / 2} ${ground} Z" fill="url(#${coat.id})" stroke="${f.deep}" stroke-width="2.6"/>
    <path d="M${cx - bw / 2 + 5} ${ground} L${cx} ${shoulder + 17} L${cx + bw / 2 - 5} ${ground} L${cx + 9} ${ground} L${cx} ${shoulder + 36} L${cx - 9} ${ground} Z" fill="${f.deep}" opacity="0.45"/>
    <path d="M${cx - bw / 2 + 9} ${shoulder + 20} L${cx + bw / 2 - 13} ${ground - 18}" stroke="#3a2c14" stroke-width="7" opacity="0.8"/>
    <path d="M${cx - bw / 2 + 9} ${shoulder + 20} L${cx + bw / 2 - 13} ${ground - 18}" stroke="${f.pale}" stroke-width="2.2" opacity="0.85"/>
    <rect x="${cx - bw / 2 + 3}" y="${ground - 25}" width="${bw - 6}" height="8" fill="#3a2c14"/>
    <rect x="${cx - 7}" y="${ground - 26}" width="14" height="10" fill="#ffc95e" stroke="#3a2c14"/>
    <circle cx="${cx - 17}" cy="${shoulder + 34}" r="10.5" fill="#f6ead2" stroke="${f.deep}" stroke-width="2.2"/>
    <g transform="translate(${cx - 25} ${shoulder + 26}) scale(0.67)">${stampIcon(card.family, 24)}</g>
    <path d="M${cx + 13} ${shoulder + 12} q22 4 30 20 q-16 3 -30 -6 Z" fill="${f.pale}"/>
    <path d="M${cx - 17} ${shoulder + 7} q17 11 34 0 l-4 14 q-13 7 -26 0 Z" fill="${f.pale}" stroke="${f.deep}" stroke-width="1.6"/>
    <circle cx="${cx}" cy="${headCy}" r="${headR}" fill="${skin}"/>
    <circle cx="${cx - 6.5}" cy="${headCy - 1}" r="2.4" fill="#1a1220"/><circle cx="${cx + 6.5}" cy="${headCy - 1}" r="2.4" fill="#1a1220"/>
    <circle cx="${cx - 12}" cy="${headCy + 6}" r="3.8" fill="#e88a6a" opacity="0.55"/><circle cx="${cx + 12}" cy="${headCy + 6}" r="3.8" fill="#e88a6a" opacity="0.55"/>
    ${face}
    ${hatSvg(hat, f.deep, cx, headCy - headR + 6, 1.12)}
    ${accessorySvg(card.art % 8, f, cx + bw / 2 - 15, ground - 54, 1.02)}
  </svg>`;
}
export function rivalPortrait(rival, size = 96) {
  const rng = makeRng(rival.id.length * 977 + rival.tier * 131);
  const lineColor = { furnace: '#e4572e', rainline: '#1f8a9e', garden: '#4d9e57' }[rival.line];
  const sky = gradient(['#141b3d', rival.face.coat]);
  const cx = 60;
  const extra = rival.face.extra === 'glasses'
    ? `<circle cx="${cx - 9}" cy="52" r="8" fill="none" stroke="#e8d8a8" stroke-width="2.2"/><circle cx="${cx + 9}" cy="52" r="8" fill="none" stroke="#e8d8a8" stroke-width="2.2"/>`
    : rival.face.extra === 'beard'
      ? `<path d="M${cx - 17} 58 a17 20 0 0 0 34 0 l-5 22 a13 10 0 0 1 -24 0 Z" fill="${rival.face.hair}"/>`
      : rival.face.extra === 'flower'
        ? `<circle cx="${cx + 20}" cy="34" r="7" fill="#ff8fc0"/><circle cx="${cx + 20}" cy="34" r="3" fill="#ffe27a"/>`
        : rival.face.extra === 'earring'
          ? `<circle cx="${cx + 21}" cy="62" r="4" fill="none" stroke="#ffc95e" stroke-width="2.4"/>`
          : `<path d="M${cx - 18} 82 q18 12 36 0 l-5 14 q-13 7 -26 0 Z" fill="${lineColor}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <defs>${sky.def}</defs>
    <rect width="120" height="120" fill="url(#${sky.id})"/>
    <path d="M14 120 V52 a46 46 0 0 1 92 0 V120 Z" fill="#0d1230" opacity="0.65"/>
    <circle cx="96" cy="24" r="9" fill="#f7ead0" opacity="0.9"/>
    ${familyParticles(rival.focus, rng, 120, 80, 12)}
    <path d="M${cx - 38} 120 L${cx - 30} 84 Q${cx} 72 ${cx + 30} 84 L${cx + 38} 120 Z" fill="${rival.face.coat}" stroke="#0a0e24" stroke-width="2.4"/>
    <path d="M${cx - 12} 80 L${cx} 100 L${cx + 12} 80 L${cx + 6} 78 L${cx} 90 L${cx - 6} 78 Z" fill="#f4e8c8"/>
    <circle cx="${cx}" cy="54" r="21" fill="${rival.face.skin}"/>
    <circle cx="${cx - 8}" cy="52" r="2.6" fill="#1a1220"/><circle cx="${cx + 8}" cy="52" r="2.6" fill="#1a1220"/>
    <path d="M${cx - 7} 65 q7 5 14 0" fill="none" stroke="#5e3420" stroke-width="2.4" stroke-linecap="round"/>
    ${extra}
    ${hatSvg(rival.face.hat, lineColor, cx, 38, 1.25)}
    <circle cx="${cx + 26}" cy="96" r="8" fill="${lineColor}" stroke="#f4e8c8" stroke-width="2"/>
  </svg>`;
}
function sceneMotif(rule, rng) {
  const g = rule.glow;
  const motifs = {
    hearth: `<rect x="30" y="34" width="18" height="40" fill="#1a0f24"/><rect x="66" y="24" width="16" height="50" fill="#1a0f24"/><path d="M39 34 q-8 -14 0 -24 q8 10 0 24 M74 24 q-8 -14 0 -24 q8 10 0 24" fill="${g}"/><rect x="196" y="44" width="74" height="30" fill="#241028"/><path d="M204 74 v-16 a9 9 0 0 1 18 0 v16 M232 74 v-16 a9 9 0 0 1 18 0 v16" fill="${g}" opacity="0.85"/>`,
    rain: `<path d="M20 66 l44 -26 l44 26 Z M180 66 l44 -26 l44 26 Z" fill="#0d2436"/><path d="M64 40 v34 M224 40 v34" stroke="#0d2436" stroke-width="5"/>${familyParticles('rain', rng, 300, 80, 26)}`,
    gears: `<circle cx="52" cy="42" r="24" fill="none" stroke="${g}" stroke-width="7" stroke-dasharray="7 6"/><circle cx="104" cy="56" r="16" fill="none" stroke="${g}" stroke-width="6" stroke-dasharray="6 5" opacity="0.8"/><circle cx="238" cy="40" r="28" fill="none" stroke="${g}" stroke-width="7" stroke-dasharray="8 6" opacity="0.65"/><rect x="150" y="30" width="14" height="44" fill="#1c1408"/>`,
    glass: `<path d="M40 76 V40 a110 40 0 0 1 220 0 V76" fill="none" stroke="${g}" stroke-width="3" opacity="0.8"/><path d="M95 76 V26 M150 76 V18 M205 76 V26 M40 52 h220" stroke="${g}" stroke-width="2" opacity="0.55"/><path d="M66 76 q4 -22 14 -26 M234 76 q-4 -22 -14 -26" stroke="#4d9e57" stroke-width="4" fill="none"/><circle cx="82" cy="48" r="6" fill="#ff8fc0"/><circle cx="218" cy="48" r="6" fill="#ff8fc0"/>`,
    shelves: `<rect x="26" y="26" width="110" height="6" fill="#2a1c3d"/><rect x="26" y="50" width="110" height="6" fill="#2a1c3d"/><rect x="34" y="10" width="22" height="16" fill="#d8b078"/><rect x="62" y="14" width="18" height="12" fill="#b08a54"/><rect x="88" y="8" width="24" height="18" fill="#c9a05e"/><rect x="40" y="34" width="20" height="16" fill="#b08a54"/><rect x="74" y="36" width="26" height="14" fill="#d8b078"/><rect x="196" y="20" width="70" height="54" fill="#1c1430"/><path d="M206 74 V44 a25 18 0 0 1 50 0 V74" fill="${g}" opacity="0.35"/>`,
    arch: `<path d="M70 78 V38 a80 34 0 0 1 160 0 V78 h-26 V40 a54 24 0 0 0 -108 0 V78 Z" fill="#141c3d"/><circle cx="150" cy="26" r="9" fill="${g}"/><path d="M84 78 V44 M216 78 V44" stroke="${g}" stroke-width="3" opacity="0.7"/>`,
    gate: `<rect x="96" y="14" width="10" height="62" fill="#0d1626"/><rect x="194" y="14" width="10" height="62" fill="#0d1626"/><path d="M96 20 h108" stroke="#0d1626" stroke-width="8"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${116 + i * 14}" y="24" width="5" height="52" fill="${g}" opacity="0.75"/>`).join('')}`,
    train: `<rect x="8" y="30" width="224" height="42" rx="9" fill="#16405a" stroke="${g}" stroke-width="2.4"/><rect x="232" y="40" width="60" height="32" rx="7" fill="#16405a" stroke="${g}" stroke-width="2.4"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${24 + i * 34}" y="39" width="23" height="17" rx="3" fill="#ffe9bb"/><circle cx="${35 + i * 34}" cy="47" r="4" fill="#7c4a12"/>`).join('')}<path d="M8 62 h284" stroke="${g}" stroke-width="4"/><circle cx="52" cy="77" r="8" fill="#060c16"/><circle cx="120" cy="77" r="8" fill="#060c16"/><circle cx="204" cy="77" r="8" fill="#060c16"/><circle cx="262" cy="77" r="8" fill="#060c16"/>`,
    carriage: `<rect x="24" y="24" width="252" height="48" rx="14" fill="#3d2c6e" stroke="${g}" stroke-width="2.6"/>${[0, 1, 2, 3].map(i => `<rect x="${42 + i * 58}" y="33" width="42" height="27" rx="9" fill="#ffe9bb" opacity="0.95"/><circle cx="${63 + i * 58}" cy="45" r="6" fill="#4a3577"/>`).join('')}<path d="M24 64 h252" stroke="${g}" stroke-width="4"/><circle cx="84" cy="78" r="8" fill="#0a0818"/><circle cx="216" cy="78" r="8" fill="#0a0818"/>`,
    market: `<path d="M16 44 l34 -18 l34 18 Z M116 44 l34 -18 l34 18 Z M216 44 l34 -18 l34 18 Z" fill="#5e2a10"/><path d="M16 44 h68 M116 44 h68 M216 44 h68" stroke="${g}" stroke-width="4"/><rect x="26" y="48" width="48" height="26" fill="#2a1608"/><rect x="126" y="48" width="48" height="26" fill="#2a1608"/><rect x="226" y="48" width="48" height="26" fill="#2a1608"/><circle cx="40" cy="58" r="6" fill="#e4572e"/><circle cx="56" cy="58" r="6" fill="#ffc95e"/><circle cx="140" cy="58" r="6" fill="#4d9e57"/><circle cx="240" cy="58" r="6" fill="#ff8fc0"/>`,
    signal: `<rect x="142" y="10" width="8" height="66" fill="#0a1420"/><rect x="128" y="8" width="36" height="44" rx="8" fill="#0a1420"/><circle cx="146" cy="20" r="7" fill="#e4572e"/><circle cx="146" cy="36" r="7" fill="${g}"/><circle cx="146" cy="36" r="13" fill="${g}" opacity="0.3"/><path d="M30 76 h90 M180 76 h90" stroke="#0a1420" stroke-width="5"/>`,
    lamps: `${[48, 150, 252].map(x => `<path d="M${x} 0 v14" stroke="#14102a" stroke-width="4"/><circle cx="${x}" cy="38" r="27" fill="${g}" opacity="0.34"/><rect x="${x - 13}" y="20" width="26" height="36" rx="10" fill="${g}" stroke="#3a2c14" stroke-width="2.4"/><circle cx="${x}" cy="38" r="8" fill="#fff3c8"/><path d="M${x - 16} 20 h32 l-6 -9 h-20 Z" fill="#3a2c14"/>`).join('')}<path d="M0 80 h300" stroke="#14102a" stroke-width="7"/>`,
    stalls: `<path d="M30 48 l30 -20 l30 20 Z M120 48 l30 -20 l30 20 Z M210 48 l30 -20 l30 20 Z" fill="#123a3a"/><rect x="40" y="52" width="40" height="22" fill="#0d2626"/><rect x="130" y="52" width="40" height="22" fill="#0d2626"/><rect x="220" y="52" width="40" height="22" fill="#0d2626"/><circle cx="60" cy="40" r="7" fill="${g}"/><circle cx="150" cy="40" r="7" fill="#ff8fc0"/><circle cx="240" cy="40" r="7" fill="#ffc95e"/>`,
    clock: `<rect x="128" y="6" width="44" height="70" fill="#101c38"/><path d="M122 10 l28 -10 l28 10 Z" fill="#0a1226"/><circle cx="150" cy="32" r="16" fill="#f4e8c8"/><path d="M150 32 V20 M150 32 l8 5" stroke="#141b3d" stroke-width="3" stroke-linecap="round"/><rect x="142" y="56" width="16" height="20" fill="${g}" opacity="0.8"/>`,
    crane: `<path d="M60 78 V14 h170 M60 30 l60 -16 M230 14 v26" stroke="#141008" stroke-width="7" fill="none"/><rect x="206" y="40" width="48" height="30" fill="#8a6a34" stroke="#4a3410" stroke-width="2"/><path d="M206 55 h48 M230 40 v30" stroke="#4a3410" stroke-width="2"/><rect x="24" y="54" width="52" height="22" fill="#6b5226"/>`,
    feathers: `${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${34 + i * 38} ${58 - (i % 3) * 14} q16 -18 30 -16 q-4 16 -22 22 q-8 2 -8 -6 Z" fill="${g}" opacity="${0.45 + (i % 3) * 0.2}"/>`).join('')}`,
    mirror: `<ellipse cx="150" cy="40" rx="56" ry="38" fill="${g}" opacity="0.5"/><ellipse cx="150" cy="40" rx="56" ry="38" fill="none" stroke="#f4e8c8" stroke-width="5"/><ellipse cx="150" cy="40" rx="44" ry="29" fill="#2a1c4e" opacity="0.72"/><path d="M122 20 l42 40 M140 14 l38 36" stroke="#fff" stroke-width="6" opacity="0.75" stroke-linecap="round"/><circle cx="150" cy="40" r="9" fill="#f7ead0"/><rect x="142" y="76" width="16" height="12" fill="#241430"/>`,
  };
  return motifs[rule.scene] || motifs.arch;
}
export function platformScene(rule, platformIndex) {
  const rng = makeRng(5000 + platformIndex * 331 + rule.id.length * 17);
  const sky = gradient([rule.sky[1], rule.sky[0]]);
  let far = '';
  for (let i = 0; i < 7; i++) {
    const x = i * 46 - 8, h = 26 + rng() * 26;
    far += `<rect x="${x}" y="${84 - h}" width="40" height="${h}" fill="#0a0e24" opacity="0.4"/>`;
  }
  // Weather belongs to the place: embers, rain, brass rings or petals.
  const weather = {
    hearth: 'ember', market: 'ember', rain: 'rain', gate: 'rain',
    signal: 'rain', gears: 'brass', crane: 'brass', glass: 'bloom',
    feathers: 'bloom', stalls: 'bloom',
  }[rule.scene];
  return `<svg viewBox="0 0 300 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>${sky.def}</defs>
    <rect width="300" height="92" fill="url(#${sky.id})"/>
    <ellipse cx="150" cy="44" rx="158" ry="50" fill="${rule.glow}" opacity="0.22"/>
    <path d="M34 92 V40 a116 44 0 0 1 232 0 V92" fill="none"
      stroke="${rule.glow}" stroke-width="3" opacity="0.4"/>
    <circle cx="${252 + platformIndex * 5}" cy="16" r="10" fill="#f7ead0" opacity="0.95"/>
    ${far}
    <g transform="translate(-12 -13) scale(1.08)">${sceneMotif(rule, rng)}</g>
    ${weather ? familyParticles(weather, rng, 300, 78, 20) : ''}
    <rect y="80" width="300" height="12" fill="#17102a"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 40 + 4}" y="83" width="30" height="3" fill="${rule.glow}" opacity="0.55"/>`).join('')}
    <circle cx="22" cy="22" r="14" fill="${rule.glow}" opacity="0.35"/>
    <rect x="16" y="12" width="12" height="17" rx="5" fill="${rule.glow}" stroke="#14102a" stroke-width="1.6"/>
    <circle cx="22" cy="20.5" r="3.6" fill="#fff3c8"/>
  </svg>`;
}
export function cardBackArt() {
  return `<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="140" fill="#1c2450"/>
    <rect x="6" y="6" width="88" height="128" rx="8" fill="none" stroke="#c9922e" stroke-width="2.4"/>
    <path d="M18 134 V58 a32 32 0 0 1 64 0 V134" fill="none" stroke="#7fd8e8" stroke-width="2.2" opacity="0.8"/>
    <circle cx="50" cy="46" r="13" fill="#f7ead0"/><circle cx="44" cy="42" r="11" fill="#1c2450" opacity="0.6"/>
    <path d="M14 112 h72 M14 122 h72" stroke="#c9922e" stroke-width="2.4"/>
    <circle cx="28" cy="92" r="5" fill="#ffca6a"/><circle cx="50" cy="98" r="5" fill="#ffca6a"/><circle cx="72" cy="92" r="5" fill="#ffca6a"/>
    <path d="M28 78 v9 M50 84 v9 M72 78 v9" stroke="#ffca6a" stroke-width="1.8"/>
  </svg>`;
}
// The station behind everything: arched windows, a passing train,
// hanging lanterns and foreground bokeh. The train slides via CSS.
export function stationBackdrop() {
  const rng = makeRng(4242);
  let stars = '';
  for (let i = 0; i < 90; i++) {
    stars += `<circle cx="${(rng() * 1280).toFixed(0)}" cy="${(rng() * 330).toFixed(0)}" r="${(0.8 + rng() * 1.7).toFixed(1)}" fill="#dfe8ff" opacity="${(0.25 + rng() * 0.65).toFixed(2)}"/>`;
  }
  let windows = '';
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 248;
    windows += `<path d="M${x} 470 V190 a92 118 0 0 1 184 0 V470 Z" fill="#101a42" opacity="0.88"/>
      <path d="M${x} 470 V190 a92 118 0 0 1 184 0 V470" fill="none" stroke="#2c3a72" stroke-width="7"/>
      <path d="M${x + 92} 82 V470 M${x + 6} 300 h172" stroke="#2c3a72" stroke-width="4" opacity="0.75"/>`;
  }
  let lamps = '';
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 184, y = 66 + (i % 2) * 26;
    lamps += `<path d="M${x} 0 V${y}" stroke="#0a0e24" stroke-width="3"/>
      <circle cx="${x}" cy="${y + 20}" r="34" fill="#ffca6a" opacity="0.16"/>
      <rect x="${x - 11}" y="${y + 6}" width="22" height="28" rx="8" fill="#ffca6a"/>
      <circle cx="${x}" cy="${y + 20}" r="6" fill="#fff3c8"/>`;
  }
  let bokeh = '';
  for (let i = 0; i < 16; i++) {
    bokeh += `<circle cx="${(rng() * 1280).toFixed(0)}" cy="${(480 + rng() * 240).toFixed(0)}" r="${(14 + rng() * 42).toFixed(0)}" fill="${i % 3 ? '#ffca6a' : '#7fd8e8'}" opacity="${(0.04 + rng() * 0.07).toFixed(3)}"/>`;
  }
  let trainWindows = '';
  for (let i = 0; i < 12; i++) trainWindows += `<rect x="${30 + i * 58}" y="528" width="38" height="30" rx="6" fill="#ffca6a" opacity="0.88"/>`;
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="stationSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0b1030"/><stop offset="0.55" stop-color="#1a2150"/>
      <stop offset="1" stop-color="#2a1c44"/></linearGradient></defs>
    <rect width="1280" height="720" fill="url(#stationSky)"/>
    ${stars}
    <circle cx="1118" cy="104" r="46" fill="#f7ead0"/><circle cx="1096" cy="90" r="40" fill="#141b45" opacity="0.55"/>
    ${windows}
    <path d="M0 470 h1280 V720 H0 Z" fill="#120e2c"/>
    <g class="passing-train"><rect x="-40" y="508" width="760" height="76" rx="16" fill="#0a1226"/>${trainWindows}
      <circle cx="90" cy="592" r="17" fill="#05080f"/><circle cx="300" cy="592" r="17" fill="#05080f"/><circle cx="560" cy="592" r="17" fill="#05080f"/></g>
    <path d="M0 606 h1280" stroke="#3a2c50" stroke-width="6"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<rect x="${i * 112 + 8}" y="614" width="84" height="7" fill="#241a3d"/>`).join('')}
    ${lamps}
    ${bokeh}
    <rect width="1280" height="720" fill="none" stroke="#05070f" stroke-width="90" opacity="0.35"/>
  </svg>`;
}
export function transferArrowSvg() {
  return `<svg class="transfer-arrow" viewBox="0 0 320 120" aria-hidden="true">
    <defs><marker id="arrowHead" markerWidth="5" markerHeight="5" refX="3.4" refY="2.5" orient="auto">
      <path d="M0 0 L5 2.5 L0 5 Z" fill="#ffe27a"/></marker></defs>
    <path d="M18 96 Q160 -34 296 74" fill="none" stroke="#ffe27a" stroke-width="6"
      stroke-linecap="round" stroke-dasharray="16 10" marker-end="url(#arrowHead)"/>
    <circle cx="18" cy="96" r="10" fill="#ffe27a"/>
  </svg>`;
}

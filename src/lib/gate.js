// The film border over the videos in Selected Work (Ayden's request, 2026-12-24):
// the look of an old Super 8 film gate. It is an original drawing, made here from
// numbers, not traced from any picture.
//
// Every card gets a border drawn for its own shape, so nothing is ever stretched:
// a wider film gets a longer rough edge, not a pulled one. The same film always
// gets the same border. The drawing is 10000 units on its middle side (the square
// root of width x height), and the border is about 3 to 4.5% of a 4:3 picture.
//
// To make every border thinner or thicker, change THICKNESS: 0.5 is half as thick.

const SIZE = 10000;
const THICKNESS = 1;
const BORDER = { left: 390, right: 485, top: 300, bottom: 380 };
const CORNERS = { tl: 430, tr: 390, br: 820, bl: 480 }; // the bottom right is the roundest
const STEP = 45;                                    // distance between two points of the edge

function random(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The outline of the opening, as an SVG path with the picture's edge around it. */
function outline(w, h, rnd) {
  // How far each side sits from the edge of the picture.
  const side = (name) => BORDER[name] * THICKNESS * (0.97 + rnd() * 0.06);
  const [t, r, b, l] = ['top', 'right', 'bottom', 'left'].map(side);
  const [x0, y0, x1, y1] = [l, t, w - r, h - b];
  const { tl, tr, br, bl } = CORNERS;

  // Points along the smooth shape, clockwise from the top left, each with the way "in".
  const pts = [];
  const line = (ax, ay, bx, by, nx, ny, name) => {
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / STEP));
    for (let i = 0; i < n; i += 1) pts.push({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n, nx, ny, name, at: i / n, len: n * STEP });
  };
  const corner = (cx, cy, rad, from) => {
    const n = Math.max(6, Math.round((rad * Math.PI) / 2 / STEP));
    for (let i = 0; i < n; i += 1) {
      const a = ((from + (90 * i) / n) * Math.PI) / 180;
      pts.push({ x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a), nx: -Math.cos(a), ny: -Math.sin(a) });
    }
  };
  line(x0 + tl, y0, x1 - tr, y0, 0, 1, 'top');
  corner(x1 - tr, y0 + tr, tr, -90);
  line(x1, y0 + tr, x1, y1 - br, -1, 0);
  corner(x1 - br, y1 - br, br, 0);
  line(x1 - br, y1, x0 + bl, y1, 0, -1, 'bottom');
  corner(x0 + bl, y1 - bl, bl, 90);
  line(x0, y1 - bl, x0, y0 + tl, 1, 0);
  corner(x0 + tl, y0 + tl, tl, 180);

  // Roughness: slow waves plus fine grit. Whole waves only, so the ends meet.
  const waves = [[2, 7], [5, 5], [23, 4], [61, 4]].map(([n, size]) => [n + Math.floor(rnd() * 3), size, rnd() * Math.PI * 2]);

  // Nicks: small bits of dirt standing into the picture, and chips out of the border.
  const nicks = [];
  for (const name of ['top', 'bottom']) {
    const len = pts.find((p) => p.name === name).len;
    const count = Math.max(3, Math.round(len / 1900));
    for (let i = 0; i < count; i += 1) {
      const into = rnd() < 0.68;
      nicks.push({ name, at: ((i + 0.15 + rnd() * 0.7) / count) * len, half: 50 + rnd() * 60, deep: into ? 40 + rnd() * 60 : -(30 + rnd() * 35) });
    }
  }

  const rough = pts.map((p, i) => {
    let d = (rnd() - 0.5) * 19;
    for (const [n, size, phase] of waves) d += size * Math.sin((i / pts.length) * Math.PI * 2 * n + phase);
    for (const k of nicks) {
      if (k.name !== p.name) continue;
      const off = Math.abs(p.at * p.len - k.at) / k.half;
      if (off < 1) d += k.deep * (1 - off ** 2);
    }
    return [Math.round(p.x + p.nx * d), Math.round(p.y + p.ny * d)];
  });
  let [px, py] = rough[0];
  let path = `M${px} ${py}l`;
  path += rough.slice(1).map(([x, y]) => { const s = `${x - px} ${y - py}`; [px, py] = [x, y]; return s; }).join(' ').replace(/ -/g, '-');
  return `${path}z`;
}

/** Where the opening starts on the left, as a share of the width: the light burn sits on that edge. */
export const gateLeft = (ratio) => `${((BORDER.left * THICKNESS) / (SIZE * Math.sqrt(ratio)) * 100).toFixed(2)}%`;

/** The border for one picture: `ratio` is its width over its height. */
export function filmGate(ratio, seed, cls = '') {
  const w = Math.round(SIZE * Math.sqrt(ratio));
  const h = Math.round(SIZE / Math.sqrt(ratio));
  return `<svg class="gate__edge${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M-99-99H${w + 99}V${h + 99}H-99z${outline(w, h, random(seed))}"/></svg>`;
}

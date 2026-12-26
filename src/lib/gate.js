// The film border over the videos in Selected Work (Ayden's request, 2026-12-24):
// the look of an old Super 8 film gate. It is an original drawing, made here from
// numbers, not traced from any picture.
//
// Every card gets a border drawn for its own shape, so nothing is ever stretched:
// a wider film gets a longer rough edge, not a pulled one. The same film always
// gets the same border.
//
// One scale for all cards: a whole row is ROW units wide on a computer, and one card
// is PHONE units wide on a phone. So the rough edge, the corners and the margin are
// the same size on every film, wide or upright, and the pictures in a row line up at
// the top and the bottom. (Until 2026-12-25 the border grew with each film's area,
// and they were up to 11px apart.) The margin is only what hides the straight edge
// of the film: main.css moves the cards out by it (--m), so the picture itself starts
// where its title starts.
//
// To make the edge rougher or smoother, change ROUGH: 1 is how it was at first, which
// Ayden found too rough; 0 is a clean line.

export const ROW = 22900;
export const PHONE = 10600;
const MARGIN = 110; // --m in main.css is this much of a row
const ROUGH = 0.55;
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
  const [x0, y0, x1, y1] = [MARGIN, MARGIN, w - MARGIN, h - MARGIN];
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
    return [Math.round(p.x + p.nx * d * ROUGH), Math.round(p.y + p.ny * d * ROUGH)];
  });
  let [px, py] = rough[0];
  let path = `M${px} ${py}l`;
  path += rough.slice(1).map(([x, y]) => { const s = `${x - px} ${y - py}`; [px, py] = [x, y]; return s; }).join(' ').replace(/ -/g, '-');
  return `${path}z`;
}

// The trace of warm light, one place per card in the order they stand on the page, so
// no two neighbors have it in the same spot (Ayden's request, 2026-12-24). `at` is how
// far along that side the small spot sits: from the top, or from the left.
const BURNS = [
  { side: 'left', at: 0.67 },
  { side: 'right', at: 0.28 },
  { side: 'top', at: 0.7 },
  { side: 'left', at: 0.24 },
  { side: 'bottom', at: 0.3 },
  { side: 'right', at: 0.62 },
];
const BURN = { deep: 250, long: 620, strip: 130 }; // same units as the border
const pc = (n) => `${(n * 100).toFixed(2)}%`;

/** Where the film and the light stop: halfway under the margin. For the CSS property "inset". */
export const inset = (w, h) => `${pc(MARGIN / 2 / h)} ${pc(MARGIN / 2 / w)}`;

/** The warm light for the card at this place in the row of cards, as a CSS background. */
export function burn(w, h, index) {
  const { side, at } = BURNS[index % BURNS.length];
  const upright = side === 'left' || side === 'right';
  const [across, along] = (upright ? [w, h] : [h, w]).map((n) => n - MARGIN);
  const edge = MARGIN / 2 / across; // from that side to the opening
  const far = side === 'right' || side === 'bottom';
  const spot = pc(far ? 1 - edge : edge);
  const size = [pc(BURN.deep / across), pc(BURN.long / along)];
  const place = [spot, pc(at)];
  if (!upright) { size.reverse(); place.reverse(); }
  const inward = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[side];
  return `radial-gradient(ellipse ${size.join(' ')} at ${place.join(' ')},rgba(255,158,70,.5),transparent),`
    + `linear-gradient(to ${inward},rgba(255,138,60,.22) ${pc(edge)},transparent ${pc(edge + BURN.strip / across)})`;
}

/** The border for one picture, `w` by `h` units. */
export function filmGate(width, height, seed, cls = '') {
  const w = Math.round(width), h = Math.round(height);
  return `<svg class="gate__edge${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M-99-99H${w + 99}V${h + 99}H-99z${outline(w, h, random(seed))}"/></svg>`;
}

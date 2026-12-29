// A padlock as a network: every corner of the mesh is a node and every edge a link.
// Units match a 300 wide drawing with the origin at the centre of the closed lock, y pointing down.

export type Vec = [number, number, number];

export interface Mesh {
  nodes: Vec[];
  // Wound so that the outside faces the viewer when the projected area is positive.
  faces: [number, number, number][];
  links: [number, number][];
}

const HALF_W = 116;
const TOP = -24;
const BOTTOM = 156;
const MID_Y = (TOP + BOTTOM) / 2;
const HALF_H = (BOTTOM - TOP) / 2;
const CORNER = 46;

// Fixed seed, so the lock is the same lock on every visit.
let seed = 7;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

function linksOf(faces: Mesh['faces']): Mesh['links'] {
  const seen = new Set<string>();
  const links: Mesh['links'] = [];
  faces.forEach((face) => {
    face.forEach((a, i) => {
      const b = face[(i + 1) % 3];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      links.push([a, b]);
    });
  });
  return links;
}

function outline(): [number, number][] {
  const points: [number, number][] = [];
  const w = HALF_W - CORNER;
  const h = HALF_H - CORNER;
  const corners: [number, number, number][] = [
    [w, -h, -90],
    [w, h, 0],
    [-w, h, 90],
    [-w, -h, 180],
  ];
  corners.forEach(([cx, cy, start], c) => {
    for (let i = 0; i <= 3; i += 1) {
      const a = ((start + i * 30) * Math.PI) / 180;
      points.push([cx + Math.cos(a) * CORNER, cy + Math.sin(a) * CORNER]);
    }
    const [nx, ny] = corners[(c + 1) % 4];
    const from = points[points.length - 1];
    const a = ((start + 90) * Math.PI) / 180;
    const to = [nx + Math.cos(a) * CORNER, ny + Math.sin(a) * CORNER];
    const steps = c % 2 === 0 ? 2 : 4;
    for (let i = 1; i < steps; i += 1) {
      points.push([from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]);
    }
  });
  return points.map(([x, y]) => [x, y + MID_Y]);
}

function keyholeOutline(): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= 7; i += 1) {
    const a = ((120 + (i * 300) / 7) * Math.PI) / 180;
    points.push([Math.cos(a) * 24, 48 + Math.sin(a) * 24]);
  }
  points.push([19, 110], [-19, 110]);
  return points;
}

function inside(polygon: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Bowyer-Watson. The point count is under a hundred, so the simple version is quick enough.
function triangulate(points: [number, number][]): Mesh['faces'] {
  const n = points.length;
  // Nudged very slightly: symmetric points share circles, which leaves the result ambiguous.
  const nudged = points.map(([x, y]): [number, number] => [x + random() - 0.5, y + random() - 0.5]);
  const all: [number, number][] = [...nudged, [-9000, -9000], [9000, -9000], [0, 9000]];
  let faces: Mesh['faces'] = [[n, n + 1, n + 2]];
  const holds = ([a, b, c]: [number, number, number], x: number, y: number) => {
    const [ax, ay] = [all[a][0] - x, all[a][1] - y];
    const [bx, by] = [all[b][0] - x, all[b][1] - y];
    const [cx, cy] = [all[c][0] - x, all[c][1] - y];
    return (
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
        (bx * bx + by * by) * (ax * cy - cx * ay) +
        (cx * cx + cy * cy) * (ax * by - bx * ay) >
      0
    );
  };
  for (let p = 0; p < n; p += 1) {
    const [x, y] = all[p];
    const bad = faces.filter((face) => holds(face, x, y));
    const rim = new Map<string, [number, number]>();
    bad.forEach((face) => {
      face.forEach((a, i) => {
        const b = face[(i + 1) % 3];
        if (rim.has(`${b}-${a}`)) rim.delete(`${b}-${a}`);
        else rim.set(`${a}-${b}`, [a, b]);
      });
    });
    faces = faces.filter((face) => !bad.includes(face));
    rim.forEach(([a, b]) => faces.push([a, b, p]));
  }
  return faces.filter((face) => face.every((i) => i < n));
}

export const KEYHOLE: Vec[] = keyholeOutline().map(([x, y]) => [x, y, plateDepth(x, y)]);

function plateDepth(x: number, y: number) {
  const edge = Math.max(Math.abs(x) / HALF_W, Math.abs(y - MID_Y) / HALF_H);
  return 36 + 24 * (1 - edge ** 3);
}

function buildBody(): Mesh {
  const rim = outline();
  const hole = keyholeOutline();
  const inset = (scale: number) =>
    rim.map(([x, y]): [number, number] => [x * scale, MID_Y + (y - MID_Y) * scale]);
  const plate: [number, number][] = [...inset(0.94), ...hole];
  for (let row = -2; row <= 2; row += 1) {
    for (let col = -3; col <= 3; col += 1) {
      const x = (col + (row % 2 ? 0.5 : 0)) * 33 + (random() - 0.5) * 15;
      const y = MID_Y + row * 33 + (random() - 0.5) * 15;
      const near = plate.some(([px, py]) => Math.hypot(px - x, py - y) < 17);
      if (!near && !inside(hole, x, y) && inside(inset(0.9), x, y)) plate.push([x, y]);
    }
  }
  const nodes: Vec[] = plate.map(([x, y], i) => [x, y, i < rim.length ? 36 : plateDepth(x, y)]);
  const faces = triangulate(plate).filter(([a, b, c]) => {
    const x = (plate[a][0] + plate[b][0] + plate[c][0]) / 3;
    const y = (plate[a][1] + plate[b][1] + plate[c][1]) / 3;
    return !inside(hole, x, y);
  });
  // The bevelled side, as strips between the rim of the plate and two rings behind it.
  let ring = rim.map((_, i) => i);
  [
    [1, 16],
    [1, -36],
  ].forEach(([scale, z]) => {
    const next = inset(scale).map(([x, y]) => nodes.push([x, y, z]) - 1);
    ring.forEach((a, i) => {
      const j = (i + 1) % ring.length;
      faces.push([a, next[i], next[j]], [a, next[j], ring[j]]);
    });
    ring = next;
  });
  return { nodes, faces, links: linksOf(faces) };
}

// Drawn open: the right leg is short and clears the body once the shackle is lifted.
function buildShackle(): Mesh {
  const spine: { x: number; y: number; a: number }[] = [];
  [20, -10, -42].forEach((y) => spine.push({ x: -62, y, a: 180 }));
  for (let i = 0; i <= 8; i += 1) {
    const a = 180 + (i * 180) / 8;
    const r = (a * Math.PI) / 180;
    spine.push({ x: Math.cos(r) * 62, y: -72 + Math.sin(r) * 62, a });
  }
  [-46, -16].forEach((y) => spine.push({ x: 62, y, a: 360 }));
  const SIDES = 7;
  const nodes: Vec[] = [];
  const faces: Mesh['faces'] = [];
  spine.forEach(({ x, y, a }, s) => {
    const r = (a * Math.PI) / 180;
    for (let k = 0; k < SIDES; k += 1) {
      const t = ((k + (s % 2) / 2) / SIDES) * Math.PI * 2;
      const out = Math.cos(t) * 21;
      nodes.push([x + Math.cos(r) * out, y + Math.sin(r) * out, Math.sin(t) * 21]);
    }
    if (!s) return;
    for (let k = 0; k < SIDES; k += 1) {
      const a0 = (s - 1) * SIDES + k;
      const a1 = (s - 1) * SIDES + ((k + 1) % SIDES);
      const b0 = s * SIDES + k;
      const b1 = s * SIDES + ((k + 1) % SIDES);
      if (s % 2) faces.push([a0, b0, a1], [a1, b0, b1]);
      else faces.push([a0, b0, b1], [a0, b1, a1]);
    }
  });
  const tip = nodes.push([62, -4, 0]) - 1;
  const lastRing = (spine.length - 1) * SIDES;
  for (let k = 0; k < SIDES; k += 1) faces.push([lastRing + k, tip, lastRing + ((k + 1) % SIDES)]);
  return { nodes, faces, links: linksOf(faces) };
}

export const BODY = buildBody();
export const SHACKLE = buildShackle();

// Loose nodes around the lock, each linked to the closest corners of the body.
export const PEERS = ([
  [-142, 18, 10],
  [-150, 92, -30],
  [-128, 160, 20],
  [-58, 182, -10],
  [40, 186, 24],
  [122, 166, -20],
  [150, 104, 26],
  [146, 30, -24],
  [122, -46, 10],
  [-118, -54, -20],
] as Vec[]).map((at) => {
  const near = BODY.nodes
    .map((node, i) => ({ i, d: Math.hypot(node[0] - at[0], node[1] - at[1], node[2] - at[2]) }))
    .sort((a, b) => a.d - b.d);
  return { at, to: [near[0].i, near[2].i] };
});

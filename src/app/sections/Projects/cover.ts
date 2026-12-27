// Draws the deterministic cover image for the steganography demo as raw pixels.
// Every channel value is rounded down to an even number, so the cover's lowest bit plane is all
// zeros and the hidden data shows up clearly in the amplified view.

import { STEGO_HEIGHT, STEGO_WIDTH } from './stego';
import type { RgbaImage } from './stego';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Palette {
  raised: Rgb;
  ink: Rgb;
  inkSoft: Rgb;
  noise: Rgb;
  line: Rgb;
  signal: Rgb;
  signalText: Rgb;
}

interface Cloud {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface Pine {
  x: number;
  baseY: number;
  height: number;
  halfWidth: number;
}

const W = STEGO_WIDTH;
const H = STEGO_HEIGHT;
const HORIZON = 62;
const SUN_X = 96;
const SUN_Y = 57;
const SUN_R = 10;

const CLOUDS: readonly Cloud[] = [
  { cx: 30, cy: 31, rx: 21, ry: 2.3 },
  { cx: 52, cy: 36, rx: 13, ry: 1.6 },
  { cx: 20, cy: 42, rx: 15, ry: 1.4 },
  { cx: 113, cy: 25, rx: 19, ry: 1.9 },
  { cx: 126, cy: 31, rx: 12, ry: 1.3 },
  { cx: 68, cy: 49, rx: 11, ry: 1.1 },
];

const PINES: readonly Pine[] = [
  { x: 5, baseY: 85, height: 14, halfWidth: 4 },
  { x: 14, baseY: 91, height: 11, halfWidth: 3.2 },
  { x: 23, baseY: 95, height: 8, halfWidth: 2.4 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smooth(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp(t, 0, 1);
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  };
}

function parseHex(value: string): Rgb | null {
  const hex = value.trim().replace(/^#/, '');
  const full = hex.length === 3 ? hex.split('').map((ch) => ch + ch).join('') : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const n = Number.parseInt(full, 16);
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (token: string): Rgb => parseHex(style.getPropertyValue(token)) ?? { r: 128, g: 128, b: 128 };
  return {
    raised: read('--raised'),
    ink: read('--ink'),
    inkSoft: read('--ink-soft'),
    noise: read('--noise'),
    line: read('--line'),
    signal: read('--signal'),
    signalText: read('--signal-text'),
  };
}

function farHeight(x: number): number {
  const ridge = 10 + 5.5 * Math.sin(x * 0.05 + 0.6) + 3.2 * Math.sin(x * 0.13 + 2.1);
  const dip = 1 - 0.78 * Math.exp(-Math.pow((x - SUN_X) / 15, 2));
  return Math.max(0, ridge * dip);
}

function nearHeight(x: number): number {
  const ridge = 4.5 + 4.4 * Math.sin(x * 0.075 + 2.2) + 2.8 * Math.sin(x * 0.19 + 0.6);
  const dip = 1 - 0.7 * Math.exp(-Math.pow((x - SUN_X) / 20, 2));
  return Math.max(0, ridge * dip);
}

function skyColour(palette: Palette, y: number): Rgb {
  const t = clamp(y / (HORIZON - 1), 0, 1);
  const cool = mix(palette.ink, palette.inkSoft, smooth(t * 1.05));
  const warm = mix(palette.inkSoft, palette.signal, 0.62);
  return mix(cool, warm, smooth((t - 0.5) / 0.5) * 0.85);
}

function buildStars(): Uint8Array {
  const grid = new Uint8Array(W * H);
  let seed = 20231;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 46; i += 1) {
    const x = 2 + Math.floor(next() * (W - 4));
    const y = 2 + Math.floor(next() * (HORIZON - 22));
    const bright = next();
    const index = y * W + x;
    if (grid[index] === 0) grid[index] = bright > 0.78 ? 2 : 1;
  }
  return grid;
}

function inPine(x: number, y: number, tree: Pine): boolean {
  const top = tree.baseY - tree.height + 1;
  if (y >= top && y <= tree.baseY) {
    const t = (y - top) / tree.height;
    if (Math.abs(x - tree.x) <= t * tree.halfWidth) return true;
  }
  if (y > tree.baseY && y <= tree.baseY + 2 && Math.abs(x - tree.x) <= 0.5) return true;
  return false;
}

export function createCoverPixels(palette: Palette): RgbaImage {
  const data = new Uint8ClampedArray(W * H * 4);
  const stars = buildStars();
  const cloudTint = mix(palette.raised, palette.noise, 0.2);
  const farBase = mix(palette.inkSoft, palette.signal, 0.16);
  const nearBase = mix(palette.ink, palette.inkSoft, 0.2);
  const waterTop = mix(mix(palette.ink, palette.inkSoft, 0.55), palette.signal, 0.12);
  const sunBase = mix(palette.signal, palette.raised, 0.55);
  const sunGlow = mix(palette.signal, palette.raised, 0.15);

  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let colour: Rgb;

      if (y < HORIZON) {
        colour = skyColour(palette, y);
        const dxSun = x - SUN_X;
        const dySun = y - SUN_Y;
        const distSun = Math.hypot(dxSun, dySun);

        if (distSun < SUN_R + 10) {
          const g = Math.pow(1 - clamp((distSun - SUN_R) / 10, 0, 1), 2) * 0.5;
          colour = mix(colour, sunGlow, g);
        }

        const star = stars[y * W + x];
        if (star === 1) colour = mix(colour, palette.raised, 0.5);
        if (star === 2) colour = mix(colour, palette.raised, 0.88);

        for (const cloud of CLOUDS) {
          const nx = (x - cloud.cx) / cloud.rx;
          const ny = (y - cloud.cy) / cloud.ry;
          if (nx * nx + ny * ny <= 1) {
            const nearSun = clamp(1 - Math.abs(x - SUN_X) / 64, 0, 1);
            let cloudColour = mix(skyColour(palette, cloud.cy), cloudTint, 0.42);
            cloudColour = mix(cloudColour, palette.signal, nearSun * 0.3);
            if (y > cloud.cy) cloudColour = mix(cloudColour, palette.inkSoft, 0.3);
            colour = cloudColour;
          }
        }

        if (distSun <= SUN_R) {
          const shade = clamp((dxSun + dySun + 2 * SUN_R) / (4 * SUN_R), 0, 1);
          colour = mix(sunBase, palette.signalText, shade * 0.42);
          // A couple of quiet horizontal bands keep the sun from looking like a flat sticker.
          if (Math.round(y - (SUN_Y - SUN_R)) % 5 === 4) colour = mix(colour, palette.signal, 0.45);
        }

        const farY = HORIZON - farHeight(x);
        if (y >= farY) {
          const depth = clamp((y - farY) / 12, 0, 1) * 0.5;
          colour = mix(farBase, palette.ink, depth);
          if (y - farY < 1.05) colour = mix(colour, palette.line, 0.28);
        }

        const nearY = HORIZON - nearHeight(x);
        const nearTop = HORIZON - nearY;
        if (nearTop > 0 && y >= nearY) {
          const depth = clamp((y - nearY) / 16, 0, 1) * 0.35;
          colour = mix(nearBase, palette.ink, depth);
          if (y - nearY < 1.05) colour = mix(colour, palette.signal, 0.36 * (1 - Math.abs(x - SUN_X) / 120));
        }
      } else {
        const depth = clamp((y - HORIZON) / (H - HORIZON - 1), 0, 1);
        colour = mix(waterTop, palette.ink, smooth(depth) * 0.82);
        if (y === HORIZON) colour = mix(colour, palette.raised, 0.4);

        const dy = y - HORIZON;
        if (dy > 0 && dy % 4 === 1 && Math.sin(x * 0.23 + y * 0.8) > 0.58) {
          colour = mix(colour, palette.inkSoft, 0.26);
        }

        const width = SUN_R * (1.05 - depth * 0.7);
        const dx = Math.abs(x - SUN_X);
        if (dx < width * 0.46) {
          colour = mix(colour, mix(palette.signal, palette.ink, 0.5), 0.22 * (1 - depth));
        }
        if (dy % 3 === 0 && dx < width && Math.sin(x * 0.9 + dy) > -0.5) {
          const shimmer = 0.55 + 0.35 * Math.sin(x * 1.3 + dy * 0.9);
          colour = mix(colour, mix(palette.signal, palette.raised, 0.4), shimmer * (1 - depth * 0.45));
        }

        const shoreTop = H - 15 * Math.exp(-Math.pow(x / 12, 2)) - 0.4;
        if (y >= shoreTop) colour = mix(palette.ink, palette.inkSoft, 0.06);

        for (const pine of PINES) {
          if (inPine(x, y, pine)) colour = palette.ink;
        }
      }

      const offset = (y * W + x) * 4;
      // Even-only values: the cover contributes 0 in every lowest bit.
      data[offset] = Math.round(colour.r) & 0xfe;
      data[offset + 1] = Math.round(colour.g) & 0xfe;
      data[offset + 2] = Math.round(colour.b) & 0xfe;
      data[offset + 3] = 255;
    }
  }

  return { data, width: W, height: H };
}

export function paintCover(canvas: HTMLCanvasElement): RgbaImage {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser could not create a 2D canvas context.');
  const cover = createCoverPixels(readPalette(canvas));
  context.putImageData(new ImageData(cover.data, cover.width, cover.height), 0, 0);
  return cover;
}

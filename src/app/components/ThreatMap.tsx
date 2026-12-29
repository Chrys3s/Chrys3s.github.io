import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import styles from './ThreatMap.module.css';
import { LAND, STEP_DEG, TOP_LAT } from './world';

const SPEED = 230;
const TRAIL = 220;
const TAIL_STEPS = 8;
const RING_SECONDS = 1.8;
const BURST = 110;
// Strength of the map once the hero has scrolled away and there is small text to read.
const QUIET = 0.2;
const CREAM = '255, 252, 225';
const GREEN = '10, 228, 72';
const LILAC = '157, 149, 255';

// The two places being defended: where Asmit studied and where he works from.
const HUBS = [
  { lon: -1.6, lat: 55, rgb: LILAC },
  { lon: 74.6, lat: 26.4, rgb: CREAM },
];
// Halfway between them, so both stay on screen even on a phone.
const CENTRE_LON = 36.5;

const CELLS = LAND.flatMap((row, r) =>
  [...row].flatMap((hex, h) =>
    [0, 1, 2, 3]
      .filter((bit) => parseInt(hex, 16) & (8 >> bit))
      .map((bit) => ({
        lon: -180 + (h * 4 + bit + 0.5) * STEP_DEG,
        lat: TOP_LAT - (r + 0.5) * STEP_DEG,
      })),
  ),
);

type Point = [number, number];

interface Connection {
  points: Point[];
  length: number;
  travelled: number;
  blocked: boolean;
  rgb: string;
}

// The live attack map from a SOC wall. Most connections arrive; the bad ones are blocked on the way.
export function ThreatMap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const map = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let connections: Connection[] = [];
    let spots: Point[] = [];
    let sent = 0;
    let wait = 0.4;
    let clock = 0;
    let last = 0;
    let raf = 0;

    const place = (lon: number, lat: number): Point => {
      const world = Math.max(width, height * 1.9);
      const offset = ((lon - CENTRE_LON + 540) % 360) - 180;
      const middle = TOP_LAT - (LAND.length * STEP_DEG) / 2;
      return [width / 2 + (offset / 360) * world, height / 2 + ((middle - lat) / 360) * world];
    };

    const connect = (): Connection => {
      sent += 1;
      const blocked = sent % 3 === 0;
      const hub = HUBS[sent % HUBS.length];
      const [bx, by] = place(hub.lon, hub.lat);
      let [ax, ay] = [bx, by];
      for (let tries = 0; tries < 12 && Math.hypot(bx - ax, by - ay) < 180; tries += 1) {
        const from = CELLS[Math.floor(Math.random() * CELLS.length)];
        [ax, ay] = place(from.lon, from.lat);
      }
      const cx = (ax + bx) / 2;
      const cy = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * 0.32;
      const end = blocked ? 0.6 + Math.random() * 0.2 : 1;
      const points: Point[] = [];
      let length = 0;
      for (let i = 0; i <= 48; i += 1) {
        const t = (i / 48) * end;
        const u = 1 - t;
        points.push([
          u * u * ax + 2 * u * t * cx + t * t * bx,
          u * u * ay + 2 * u * t * cy + t * t * by,
        ]);
        if (i) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      }
      return { points, length, travelled: 0, blocked, rgb: blocked ? GREEN : hub.rgb };
    };

    const trace = ({ points }: Connection, from: number, to: number) => {
      ctx.beginPath();
      let walked = 0;
      let started = false;
      for (let i = 1; i < points.length; i += 1) {
        const [ax, ay] = points[i - 1];
        const [bx, by] = points[i];
        const leg = Math.hypot(bx - ax, by - ay);
        const a = Math.max(from, walked);
        const b = Math.min(to, walked + leg);
        if (leg && a < b) {
          const at = (d: number): Point => {
            const t = (d - walked) / leg;
            return [ax + (bx - ax) * t, ay + (by - ay) * t];
          };
          if (!started) ctx.moveTo(...at(a));
          ctx.lineTo(...at(b));
          started = true;
        }
        walked += leg;
      }
      ctx.stroke();
    };

    const disc = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // A wave that lights the dots of the map itself as it passes over them.
    const burst = ([x, y]: Point, t: number, rgb: string, strength: number) => {
      const front = BURST * (1 - (1 - t) ** 2);
      spots.forEach(([sx, sy]) => {
        if (Math.abs(sx - x) > BURST || Math.abs(sy - y) > BURST) return;
        const lit = 1 - Math.abs(Math.hypot(sx - x, sy - y) - front) / 26;
        if (lit <= 0) return;
        ctx.fillStyle = `rgba(${rgb}, ${lit * strength * (1 - t)})`;
        ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
      });
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(map, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      HUBS.forEach(({ lon, lat, rgb }, i) => {
        const [x, y] = place(lon, lat);
        const t = (clock / 4 + i / 2) % 1;
        disc(x, y, 9, `rgba(${rgb}, 0.16)`);
        disc(x, y, 3.5, `rgba(${rgb}, 0.9)`);
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = `rgba(${rgb}, ${0.55 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(x, y, 6 + t * 28, 0, Math.PI * 2);
        ctx.stroke();
      });

      connections.forEach((connection) => {
        const { points, length, travelled, blocked, rgb } = connection;
        const over = Math.max(0, travelled - length);
        const fade = Math.max(0, 1 - over / (SPEED * RING_SECONDS));
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${rgb}, ${(blocked ? 0.32 : 0.2) * fade})`;
        trace(connection, 0, Math.min(length, travelled));
        const launch = travelled / (SPEED * 0.9);
        if (launch < 1) burst(points[0], launch, rgb, 0.5);
        ctx.lineWidth = 2;
        for (let i = 0; i < TAIL_STEPS; i += 1) {
          const to = Math.min(length, travelled - (i * TRAIL) / TAIL_STEPS);
          const from = Math.max(0, travelled - ((i + 1) * TRAIL) / TAIL_STEPS);
          if (to <= from) continue;
          ctx.strokeStyle = `rgba(${rgb}, ${(blocked ? 0.9 : 0.7) * (1 - i / TAIL_STEPS)})`;
          trace(connection, from, to);
        }
        if (!over) {
          let walked = 0;
          let i = 1;
          let leg = 0;
          for (; i < points.length - 1; i += 1) {
            leg = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
            if (walked + leg >= travelled) break;
            walked += leg;
          }
          const t = leg ? Math.min(1, (travelled - walked) / leg) : 1;
          const x = points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t;
          const y = points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t;
          disc(x, y, 8, `rgba(${rgb}, 0.18)`);
          disc(x, y, 2.75, `rgba(${rgb}, 1)`);
          return;
        }
        burst(points[points.length - 1], 1 - fade, rgb, blocked ? 1 : 0.7);
        if (blocked) {
          const [x, y] = points[points.length - 1];
          // Snaps shut around the connection, then fades.
          const r = 9 + 14 * Math.max(0, 1 - (1 - fade) * 6);
          ctx.strokeStyle = `rgba(${GREEN}, ${fade})`;
          ctx.strokeRect(x - r, y - r, r * 2, r * 2);
          ctx.beginPath();
          ctx.moveTo(x - 4, y - 4);
          ctx.lineTo(x + 4, y + 4);
          ctx.moveTo(x + 4, y - 4);
          ctx.lineTo(x - 4, y + 4);
          ctx.stroke();
        }
      });
    };

    const measure = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = map.width = Math.round(width * dpr);
      canvas.height = map.height = Math.round(height * dpr);
      connections = [];
      const m = map.getContext('2d');
      if (!m) return;
      m.scale(dpr, dpr);
      m.fillStyle = `rgba(${CREAM}, 0.24)`;
      spots = CELLS.map(({ lon, lat }) => place(lon, lat));
      spots.forEach(([x, y]) => {
        m.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
      });
      draw();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock += dt;
      wait -= dt;
      if (wait <= 0 && connections.length < (width < 700 ? 3 : 7)) {
        connections.push(connect());
        wait = 0.5 + Math.random() * 0.9;
      }
      connections.forEach((connection) => {
        connection.travelled += SPEED * dt;
      });
      connections = connections.filter(
        ({ travelled, length }) => travelled < length + SPEED * RING_SECONDS,
      );
      draw();
    };

    const settle = () => {
      const passed = Math.min(1, Math.max(0, (window.scrollY / window.innerHeight - 0.25) / 0.5));
      canvas.style.opacity = String(1 - (1 - QUIET) * passed);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      if (document.hidden || reducedMotion) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    measure();
    settle();
    sync();
    window.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('resize', measure);
    // A graphics reset wipes canvases, so the map has to be drawn again.
    canvas.addEventListener('contextrestored', measure);
    map.addEventListener('contextrestored', measure);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', settle);
      window.removeEventListener('resize', measure);
      canvas.removeEventListener('contextrestored', measure);
      map.removeEventListener('contextrestored', measure);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className={styles.map} aria-hidden="true" />;
}

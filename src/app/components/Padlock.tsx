import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { BODY, KEYHOLE, PEERS, SHACKLE, type Mesh, type Vec } from './lockMesh';
import styles from './Padlock.module.css';

const LIFT = 48;
const MOVE_SECONDS = 0.55;
const MARGIN = 0.12;
const TILT = 0.12;
const LIGHT: Vec = [-0.46, -0.62, 0.64];
const SHADES = [
  [4, 44, 20],
  [8, 150, 52],
  [10, 228, 72],
  [171, 255, 132],
];

function shade(light: number) {
  const t = Math.max(0, Math.min(0.999, light)) * (SHADES.length - 1);
  const i = Math.floor(t);
  const mix = SHADES[i].map((c, k) => Math.round(c + (SHADES[i + 1][k] - c) * (t - i)));
  return `rgb(${mix.join(', ')})`;
}

// Runs a little past the end and settles, like a latch.
function latch(t: number) {
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.4 * u ** 3 + 1.4 * u ** 2;
}

interface PadlockProps {
  className: string;
  open?: boolean;
}

// Shuts in the hero and opens in the footer. Each time, a signal runs through the network.
export function Padlock({ className, open = false }: PadlockProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let raf = 0;
    let last = 0;
    let clock = 0;
    // Seconds since the lock was first seen, with a pause before it moves.
    let moved = reducedMotion ? 10 : -0.6;
    const signals = Array.from({ length: 9 }, (_, i) => ({ link: (i * 37) % BODY.links.length, t: i / 9 }));

    const draw = () => {
      const { width, height } = canvas;
      if (!width) return;
      const scale = width / (1 + MARGIN * 2) / 300;
      const yaw = reducedMotion ? -0.32 : Math.sin(clock * 0.55 - 0.9) * 0.42;
      const progress = latch(moved / MOVE_SECONDS);
      const lift = LIFT * (open ? progress : 1 - progress);
      const wave = (moved - MOVE_SECONDS * 0.7) * 260;
      const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
      const [sr, cr] = [Math.sin(TILT), Math.cos(TILT)];
      const middle = open ? 20 : 0;

      const project = ([x, y, z]: Vec): Vec => {
        const x1 = x * cy + z * sy;
        const z1 = z * cy - x * sy;
        const near = 900 / (900 - z1);
        return [
          width / 2 + (x1 * cr - (y + middle) * sr) * near * scale,
          height / 2 + (x1 * sr + (y + middle) * cr) * near * scale,
          z1,
        ];
      };
      // Brightness of the ring that spreads from the shackle when it latches.
      const glow = (y: number) => Math.max(0, 1 - Math.abs(y + 60 - wave) / 46);

      const dot = ([x, y]: Vec, r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r * scale, 0, Math.PI * 2);
        ctx.fill();
      };

      const solid = ({ nodes, faces }: Mesh, up: number, size: (i: number) => number) => {
        const at = nodes.map(([x, y, z]) => project([x, y - up, z]));
        const seen = new Set<number>();
        faces
          .map((face) => {
            const [a, b, c] = face.map((i) => at[i]);
            const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * scale];
            const v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * scale];
            const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            return { face, n, z: a[2] + b[2] + c[2] };
          })
          .filter(({ n }) => n[2] > 0)
          .sort((p, q) => p.z - q.z)
          .forEach(({ face, n }) => {
            const long = Math.hypot(...n);
            const light = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / long;
            const wash = glow(nodes[face[0]][1]);
            // Neighbouring facets differ slightly, so the mesh reads even where the surface is flat.
            const grain = ((face[0] * 7 + face[1] * 13 + face[2] * 5) % 11) / 11 - 0.5;
            ctx.beginPath();
            face.forEach((i, k) => (k ? ctx.lineTo(at[i][0], at[i][1]) : ctx.moveTo(at[i][0], at[i][1])));
            ctx.closePath();
            ctx.fillStyle = shade(0.04 + Math.max(0, light) ** 2 * 0.5 + grain * 0.16 + wash * 0.3);
            ctx.fill();
            ctx.strokeStyle = `rgba(171, 255, 132, ${0.5 + wash * 0.5})`;
            ctx.lineWidth = 1.1 * scale;
            ctx.stroke();
            face.forEach((i) => seen.add(i));
          });
        seen.forEach((i) => dot(at[i], size(i) * (1 + glow(nodes[i][1]) * 0.5), '#e6ffd6'));
        return { at, seen };
      };

      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = 'round';

      const anchors = BODY.nodes.map(project);
      PEERS.forEach(({ at, to }, i) => {
        const drift = reducedMotion ? 0 : Math.sin(clock * 0.7 + i * 2) * 4;
        const p = project([at[0], at[1] + drift, at[2]]);
        ctx.strokeStyle = 'rgba(171, 255, 132, 0.4)';
        ctx.lineWidth = scale;
        to.forEach((n) => {
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(anchors[n][0], anchors[n][1]);
          ctx.stroke();
        });
        dot(p, i % 3 ? 3 : 4.6, i % 3 ? '#0ae448' : '#abff84');
      });

      solid(SHACKLE, lift, () => 1.7);
      const { at, seen } = solid(BODY, 0, (i) => (i % 5 ? 2.2 : 4));

      ctx.beginPath();
      KEYHOLE.map(project).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = '#0e100f';
      ctx.fill();
      ctx.strokeStyle = '#abff84';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      if (reducedMotion) return;
      signals.forEach(({ link, t }) => {
        const [a, b] = BODY.links[link];
        if (!seen.has(a) || !seen.has(b)) return;
        const p: Vec = [at[a][0] + (at[b][0] - at[a][0]) * t, at[a][1] + (at[b][1] - at[a][1]) * t, 0];
        dot(p, 7, 'rgba(255, 252, 225, 0.25)');
        dot(p, 3.4, '#fffce1');
      });
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      moved += dt;
      signals.forEach((signal) => {
        signal.t += dt * 1.3;
        if (signal.t < 1) return;
        // Continue from the node it reached, so signals walk the network instead of jumping.
        const [, end] = BODY.links[signal.link];
        const next = BODY.links.flatMap(([a], i) => (a === end ? [i] : []));
        signal.link = next.length
          ? next[Math.floor(Math.random() * next.length)]
          : Math.floor(Math.random() * BODY.links.length);
        signal.t = 0;
      });
      draw();
    };

    const measure = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw();
    });
    measure.observe(canvas);
    canvas.addEventListener('contextrestored', draw);

    // Only runs while on screen, which also means the footer lock waits to be seen before it opens.
    const watch = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry.isIntersecting || reducedMotion) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      },
      { threshold: 0.35 },
    );
    watch.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('contextrestored', draw);
      measure.disconnect();
      watch.disconnect();
    };
  }, [open, reducedMotion]);

  return (
    <div className={`${styles.lock} ${className}`} data-open={open || undefined} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

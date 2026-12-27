import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { profile } from '../../content';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { logEvent } from '../../session';
import resumePdf from '../../../imports/Asmit_Resume.pdf';
import styles from './Hero.module.css';

const ROW_H = 21;
const FONT_PX = 12;
const SIGNAL_INDEX_FRACTION = 0.3;

interface LogRow {
  raw: string;
  fields: [string, string, string, string, string];
  isSignal: boolean;
  speed: number;
  startOffset: number;
  strip: HTMLCanvasElement | null;
  stripWidth: number;
}

interface Palette {
  noise: string;
  ink: string;
  inkSoft: string;
  raised: string;
  signal: string;
  signalText: string;
  ground: string;
}

// Small deterministic generator so the field looks the same on every load.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const USERS = ['admin', 'ubuntu', 'deploy', 'guest', 'test', 'oracle', 'git', 'backup'];
const EMAILS = [
  'a.rahman@example.com',
  'j.okafor@example.com',
  'm.nguyen@example.com',
  's.patel@example.com',
];
const HOSTS = ['vps-01', 'auth-gw-02', 'db-proxy-01', 'web-03'];
const PATHS = ['/login', '/admin', '/.env', '/wp-login.php', '/api/session', '/robots.txt', '/backup.zip'];
const AGENTS = ['curl/8.4.0', 'Mozilla/5.0', 'python-requests/2.31'];
const NETWORKS = ['192.0.2', '198.51.100', '203.0.113'];

function buildRows(count: number): LogRow[] {
  const rand = mulberry32(20260627);
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)];
  const ip = () => `${pick(NETWORKS)}.${Math.floor(rand() * 200) + 2}`;
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = () =>
    `${pad(Math.floor(rand() * 24))}:${pad(Math.floor(rand() * 60))}:${pad(Math.floor(rand() * 60))}`;
  const date = () => `Jun 27 ${time()}`;
  const pid = () => Math.floor(rand() * 4000) + 400;
  const port = () => Math.floor(rand() * 50000) + 10000;

  const rows: LogRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = time();
    const kind = Math.floor(rand() * 4);
    let raw: string;
    let fields: LogRow['fields'];
    if (kind === 0) {
      const user = pick(USERS);
      const address = ip();
      raw = `Jun 27 ${t} ${pick(HOSTS)} sshd[${pid()}]: Failed password for invalid user ${user} from ${address} port ${port()} ssh2`;
      fields = [t, 'sshd', user, address, 'failed password'];
    } else if (kind === 1) {
      const email = pick(EMAILS);
      const address = ip();
      const ok = rand() > 0.45;
      raw = `2026-06-27T${t}Z workspace-audit login.${ok ? 'success' : 'failure'} user=${email} ip=${address} mfa=${ok ? 'passed' : 'not-attempted'}`;
      fields = [t, 'gws', email, address, ok ? 'login success' : 'login failure'];
    } else if (kind === 2) {
      const address = ip();
      const level = Math.floor(rand() * 12) + 3;
      const agent = `agent-00${Math.floor(rand() * 9) + 1}`;
      const rule = pick(['Invalid password', 'Port scan', 'Suspicious login', 'Repeated 401', 'New process']);
      raw = `2026-06-27T${t}Z ${pick(HOSTS)} wazuh-agentd[${pid()}]: ${agent} ${address} rule=${rule} level=${level}`;
      fields = [t, 'wazuh', agent, address, rule.toLowerCase()];
    } else {
      const address = ip();
      const method = pick(['GET', 'POST', 'GET', 'HEAD']);
      const path = pick(PATHS);
      const status = pick([200, 401, 403, 404, 301]);
      raw = `${address} - - [27/Jun/2026:${t} +0000] "${method} ${path} HTTP/1.1" ${status} ${Math.floor(rand() * 4000) + 120} "-" "${pick(AGENTS)}"`;
      fields = [t, 'nginx', '-', address, `${method} ${path} ${status}`];
    }
    rows.push({
      raw,
      fields,
      isSignal: false,
      speed: 4 + rand() * 14,
      startOffset: rand() * 900,
      strip: null,
      stripWidth: 0,
    });
  }

  const signalIndex = Math.min(count - 3, Math.max(2, Math.floor(count * SIGNAL_INDEX_FRACTION)));
  const t = time();
  const user = 'deploy';
  const address = `192.0.2.${Math.floor(rand() * 120) + 10}`;
  rows[signalIndex] = {
    raw: `Jun 27 ${t} ${pick(HOSTS)} sshd[${pid()}]: Accepted password for ${user} from ${address} port ${port()} ssh2`,
    fields: [t, 'sshd', user, address, 'login success'],
    isSignal: true,
    speed: 0,
    startOffset: 120,
    strip: null,
    stripWidth: 0,
  };
  return rows;
}

function readPalette(canvas: HTMLCanvasElement): Palette {
  const cs = getComputedStyle(canvas);
  const read = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    noise: read('--noise', '#8e9aab'),
    ink: read('--ink', '#13203a'),
    inkSoft: read('--ink-soft', '#46536b'),
    raised: read('--raised', '#edf0f2'),
    signal: read('--signal', '#ff4b1f'),
    signalText: read('--signal-text', '#b32a06'),
    ground: read('--ground', '#dfe4e8'),
  };
}

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = reducedMotion;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let palette = readPalette(canvas);
    let rows: LogRow[] = [];
    let dataFont = 'monospace';
    let rafId = 0;
    let running = false;
    let inView = true;
    let disposed = false;
    let lastFrame = performance.now();
    let elapsed = 0;
    let lensX = 0;
    let lensY = 0;
    let targetX = 0;
    let targetY = 0;
    let waypointIndex = 0;
    let waypointSince = performance.now();
    let lastPointerAt = 0;
    let hasPointer = false;

    const lensSize = () => {
      if (width < 640) return { w: Math.min(width - 24, 360), h: 126 };
      return { w: Math.min(width - 24, 660), h: 189 };
    };
    const clampLens = (x: number, y: number) => {
      const { w, h } = lensSize();
      // On narrow screens the text panel spans the full width, so keep the lens above it.
      const floor = width < 640 && contentRef.current ? contentRef.current.offsetTop : height;
      return {
        x: Math.max(4, Math.min(x, Math.max(4, width - w - 4))),
        y: Math.max(4, Math.min(y, Math.max(4, floor - h - 4))),
      };
    };
    const signalRowIndex = () => rows.findIndex((row) => row.isSignal);
    const waypoints = () => {
      const { w, h } = lensSize();
      const idx = signalRowIndex();
      const signalY = idx >= 0 ? idx * ROW_H + ROW_H / 2 : height * 0.3;
      const points: Array<[number, number]> = [
        [width * 0.62, signalY],
        [width * 0.78, height * 0.16],
        [width * 0.42, height * 0.34],
        [width * 0.8, height * 0.5],
        [width * 0.55, height * 0.14],
      ];
      return points.map(([cx, cy]) => {
        const c = clampLens(cx - w / 2, cy - h / 2);
        return { x: c.x, y: c.y };
      });
    };

    const prerender = () => {
      const family = getComputedStyle(canvas).getPropertyValue('--font-data').trim();
      dataFont = family || 'monospace';
      const font = `${FONT_PX}px ${dataFont}`;
      ctx.font = font;
      for (const row of rows) {
        const textW = Math.ceil(ctx.measureText(row.raw).width) + 16;
        const strip = document.createElement('canvas');
        strip.width = Math.max(1, Math.round(textW * dpr));
        strip.height = Math.max(1, Math.round(ROW_H * dpr));
        // CPU-backed: many small GPU canvases drew incomplete glyphs in Edge.
        const sctx = strip.getContext('2d', { willReadFrequently: true });
        if (!sctx) continue;
        sctx.scale(dpr, dpr);
        sctx.font = font;
        sctx.fillStyle = palette.noise;
        sctx.textBaseline = 'alphabetic';
        sctx.fillText(row.raw, 8, ROW_H - 6);
        row.strip = strip;
        row.stripWidth = textW;
      }
    };

    const truncate = (text: string, maxWidth: number, font: string) => {
      ctx.font = font;
      if (ctx.measureText(text).width <= maxWidth) return text;
      const ellipsis = '…';
      let lo = 0;
      let hi = text.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (ctx.measureText(text.slice(0, mid) + ellipsis).width <= maxWidth) lo = mid;
        else hi = mid - 1;
      }
      return text.slice(0, lo) + ellipsis;
    };

    const draw = () => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = palette.ground;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (!row.strip || row.stripWidth <= 0) continue;
        const period = row.stripWidth + 48;
        const offset = reduced ? row.startOffset % period : (row.startOffset + elapsed * row.speed) % period;
        let x = -offset;
        while (x < width) {
          ctx.drawImage(row.strip, x, i * ROW_H, row.stripWidth, ROW_H);
          x += period;
        }
      }

      const { w: lw, h: lh } = lensSize();
      const lx = Math.max(4, Math.min(lensX, Math.max(4, width - lw - 4)));
      const ly = Math.max(4, Math.min(lensY, Math.max(4, height - lh - 4)));
      ctx.fillStyle = palette.raised;
      ctx.fillRect(lx, ly, lw, lh);

      ctx.save();
      ctx.beginPath();
      ctx.rect(lx, ly, lw, lh);
      ctx.clip();

      const parsedFont = `11px ${dataFont}`;
      ctx.font = parsedFont;
      const charW = ctx.measureText('0').width;
      // Field index and width in characters. Narrow lenses drop time and user to stay legible.
      const columns: Array<[number, number]> =
        lw >= 560 ? [[0, 9], [1, 6], [2, 21], [3, 16], [4, 26]] : [[1, 6], [3, 16], [4, 30]];
      let signalY = -1;
      for (let i = 0; i < rows.length; i += 1) {
        const rowY = i * ROW_H;
        if (rowY + ROW_H < ly || rowY > ly + lh) continue;
        const row = rows[i];
        const center = rowY + ROW_H / 2;
        if (row.isSignal && center >= ly && center <= ly + lh) signalY = rowY;
        ctx.font = parsedFont;
        ctx.fillStyle = row.isSignal ? palette.signalText : palette.ink;
        ctx.textBaseline = 'alphabetic';
        let x = lx + 12;
        for (const [field, chars] of columns) {
          const available = Math.min((chars - 1) * charW, lx + lw - 8 - x);
          ctx.fillText(truncate(row.fields[field], available, parsedFont), x, rowY + ROW_H - 6);
          x += chars * charW;
        }
      }

      if (signalY >= 0) {
        const label = lw >= 560 ? 'This one matters: it worked after 7 failed logins' : 'It worked after 7 failures';
        const labelFont = `700 11px ${dataFont}`;
        ctx.fillStyle = palette.signal;
        ctx.fillRect(lx, signalY + 1, 4, ROW_H * 2 - 2);
        ctx.fillStyle = palette.raised;
        ctx.fillRect(lx + 4, signalY + ROW_H, lw - 4, ROW_H);
        ctx.fillStyle = palette.signalText;
        ctx.fillText(truncate(label, lw - 24, labelFont), lx + 12, signalY + ROW_H * 2 - 6);
      }
      ctx.restore();

      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx + 0.75, ly + 0.75, lw - 1.5, lh - 1.5);
    };

    const frame = (now: number) => {
      rafId = 0;
      if (disposed) return;
      const dt = Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;
      if (!inView || document.hidden || pausedRef.current) {
        running = false;
        return;
      }
      if (!reduced) elapsed += dt;

      const idleFor = now - lastPointerAt;
      if (reduced) {
        // Lens position is set directly by pointer events; nothing moves on its own.
      } else if (!hasPointer || idleFor > 3500) {
        const points = waypoints();
        if (points.length) {
          const target = points[waypointIndex % points.length];
          targetX = target.x;
          targetY = target.y;
          // The first waypoint is the signal line, so rest there longest.
          const dwell = waypointIndex % points.length === 0 ? 5000 : 2600;
          if (now - waypointSince > dwell) {
            waypointIndex += 1;
            waypointSince = now;
          }
        }
        const ease = 1 - Math.exp(-dt * 2.6);
        lensX += (targetX - lensX) * ease;
        lensY += (targetY - lensY) * ease;
      } else {
        const ease = 1 - Math.exp(-dt * 10);
        lensX += (targetX - lensX) * ease;
        lensY += (targetY - lensY) * ease;
      }
      draw();
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || disposed || rafId) return;
      if (inView && !document.hidden && !pausedRef.current && !reduced) {
        running = true;
        lastFrame = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      palette = readPalette(canvas);
      const count = Math.ceil(height / ROW_H) + 1;
      if (rows.length !== count) rows = buildRows(count);
      prerender();
      const { w, h } = lensSize();
      const idx = signalRowIndex();
      if (!hasPointer) {
        const signalY = idx >= 0 ? idx * ROW_H + ROW_H / 2 - h / 2 : height * 0.3;
        const c = clampLens(width * 0.62 - w / 2, signalY);
        lensX = c.x;
        lensY = c.y;
        targetX = lensX;
        targetY = lensY;
      }
      draw();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && event.buttons === 0) return;
      const rect = section.getBoundingClientRect();
      const { w, h } = lensSize();
      const c = clampLens(event.clientX - rect.left - w / 2, event.clientY - rect.top - h / 2);
      targetX = c.x;
      targetY = c.y;
      hasPointer = true;
      lastPointerAt = performance.now();
      if (reduced) {
        lensX = targetX;
        lensY = targetY;
        draw();
      } else if (pausedRef.current) {
        lensX = targetX;
        lensY = targetY;
        draw();
      }
    };
    const onPointerEnd = () => {
      hasPointer = false;
    };

    resize();
    start();

    let fontsActive = true;
    document.fonts?.load(`${FONT_PX}px "Martian Mono"`).then(() => {
      if (!fontsActive || disposed) return;
      palette = readPalette(canvas);
      prerender();
      draw();
    });

    const observer = new ResizeObserver(() => resize());
    observer.observe(section);
    const intersection = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
      },
      { threshold: 0.02 },
    );
    intersection.observe(section);
    const onVisibility = () => {
      if (!document.hidden) start();
    };

    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerdown', onPointerMove);
    section.addEventListener('pointerleave', onPointerEnd);
    section.addEventListener('pointercancel', onPointerEnd);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);

    const pauseWatcher = window.setInterval(() => {
      if (pausedRef.current && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        running = false;
      } else if (!pausedRef.current) {
        start();
      }
    }, 300);

    return () => {
      disposed = true;
      fontsActive = false;
      window.clearInterval(pauseWatcher);
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      intersection.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerdown', onPointerMove);
      section.removeEventListener('pointerleave', onPointerEnd);
      section.removeEventListener('pointercancel', onPointerEnd);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const togglePause = () => {
    setPaused((value) => {
      const next = !value;
      pausedRef.current = next;
      return next;
    });
  };

  const onPrimaryClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.location.hash === '#triage' && window.location.pathname === '/') {
      event.preventDefault();
      document.getElementById('triage')?.scrollIntoView();
    }
  };

  const nameWords = profile.name.split(' ');

  return (
    <section id="top" ref={sectionRef} className={styles.hero}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <button
        type="button"
        className={styles.pauseButton}
        onClick={togglePause}
        aria-label={paused ? 'Play log motion' : 'Pause log motion'}
      >
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </button>
      <div ref={contentRef} className={styles.content}>
        <h1 className={styles.title}>
          {nameWords.map((word) => (
            <span key={word} className={styles.titleWord}>
              {word}{' '}
            </span>
          ))}
        </h1>
        <p className={styles.lead}>
          {profile.role}. I find the one alert that matters among the many that do not.
        </p>
        <div className={styles.actions}>
          <a className="button" data-primary="" href="#triage" onClick={onPrimaryClick}>
            Take a five-alert shift
          </a>
          <a
            className="button"
            href={resumePdf}
            target="_blank"
            rel="noreferrer"
            onClick={() => logEvent('link.open', 'Resume PDF from hero')}
          >
            Read my resume
          </a>
        </div>
      </div>
    </section>
  );
}

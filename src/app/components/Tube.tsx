import { useId } from 'react';
import styles from './Tube.module.css';

const LAYERS = 12;

interface TubeProps {
  d: string;
  width: number;
  from: string;
  to: string;
  // Horizontal extent of the path, so the colour runs along its length.
  span: [number, number];
  draw?: 'scroll';
}

// A soft lit tube: one coloured stroke with narrower, lighter strokes stacked on top.
export function Tube({ d, width, from, to, span, draw }: TubeProps) {
  const id = useId();
  return (
    <g className={draw ? styles[draw] : undefined} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={span[0]} y1="0" x2={span[1]} y2="0">
        <stop stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
      <path d={d} pathLength={1} stroke={`url(#${id})`} strokeWidth={width} />
      <path d={d} pathLength={1} stroke="#0e100f" strokeOpacity={0.3} strokeWidth={width} />
      {Array.from({ length: LAYERS }, (_, i) => {
        const t = i / LAYERS;
        return (
          <path
            key={i}
            d={d}
            pathLength={1}
            stroke={i < 4 ? `url(#${id})` : '#ffffff'}
            strokeOpacity={i < 4 ? 0.4 : 0.055}
            strokeWidth={width * (0.94 - t * 0.86)}
            transform={`translate(${-width * 0.13 * t} ${-width * 0.2 * t})`}
          />
        );
      })}
    </g>
  );
}

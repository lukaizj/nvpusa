import type { CSSProperties } from 'react';

// Crisp 5x7 dot-matrix glyphs inspired by TrueJPEG's monochrome dot display typography.
const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

interface DotWordmarkProps {
  text: string;
  className?: string;
  dense?: boolean;
  label?: string;
}

/**
 * Renders crisp monochrome dot-matrix display lettering (wordmarks & archive numbers).
 * Uses a 2x sub-grid per glyph pixel when `dense` is true for TrueJPEG's fine halftone feel.
 */
export function DotWordmark({
  text,
  className = '',
  dense = false,
  label,
}: DotWordmarkProps) {
  const chars = Array.from(text.toUpperCase());
  const scale = dense ? 2 : 1;
  const step = dense ? 8 : 10;
  const radius = dense ? 2.85 : 3.55;
  const gapCols = dense ? 2 : 1;
  const circles: { cx: number; cy: number }[] = [];

  let colCursor = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const glyph = GLYPHS[ch] ?? GLYPHS['?'];
    const cols = glyph[0].length;
    for (let r = 0; r < glyph.length; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (glyph[r][c] !== '1') continue;
        for (let sr = 0; sr < scale; sr += 1) {
          for (let sc = 0; sc < scale; sc += 1) {
            circles.push({
              cx: (colCursor + c * scale + sc) * step + step / 2,
              cy: (r * scale + sr) * step + step / 2,
            });
          }
        }
      }
    }
    colCursor += cols * scale + (i < chars.length - 1 ? gapCols : 0);
  }

  const width = Math.max(1, colCursor) * step;
  const height = 7 * scale * step;

  return (
    <svg
      className={`dot-wordmark ${className}`}
      viewBox={`0 0 ${width} ${height}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      preserveAspectRatio="xMidYMid meet"
    >
      {circles.map((dot, idx) => (
        <circle key={idx} cx={dot.cx} cy={dot.cy} r={radius} fill="currentColor" />
      ))}
    </svg>
  );
}

interface LedDotProps {
  tone?: 'on' | 'off' | 'muted';
  pulse?: boolean;
  className?: string;
}

export function LedDot({ tone = 'on', pulse = false, className = '' }: LedDotProps) {
  const style = {
    '--led':
      tone === 'on'
        ? 'var(--led-on)'
        : tone === 'off'
          ? 'var(--led-off)'
          : 'var(--fg-3)',
  } as CSSProperties;
  return (
    <span
      className={`led-dot${pulse ? ' is-pulsing' : ''} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function Ruler({ className = '' }: { className?: string }) {
  return <div className={`ruler ${className}`} aria-hidden="true" />;
}

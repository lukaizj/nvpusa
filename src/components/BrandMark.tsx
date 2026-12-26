interface BrandMarkProps {
  size?: number;
  className?: string;
}

const MARK_MATRIX = [
  '00100',
  '01010',
  '10101',
  '01010',
  '00100',
];

export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  const step = 10;
  return (
    <svg
      className={`brand-mark ${className}`}
      width={size}
      height={size}
      viewBox="0 0 60 60"
      role="img"
      aria-label="女菩萨点阵标志"
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="58"
        rx="10"
        fill="var(--sunk)"
        stroke="var(--line-2)"
        strokeWidth="2"
      />
      {MARK_MATRIX.map((row, r) =>
        Array.from(row).map((cell, c) =>
          cell === '1' ? (
            <circle
              key={`${r}-${c}`}
              cx={10 + c * step}
              cy={10 + r * step}
              r={r === 2 && c === 2 ? 3.2 : 2.6}
              fill={r === 2 && c === 2 ? 'var(--led-on)' : 'var(--fg)'}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

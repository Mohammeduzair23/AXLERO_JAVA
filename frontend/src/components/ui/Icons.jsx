const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  focusable: 'false',
};

export const ChevronUp = () => (
  <svg {...base}>
    <path d="M3.5 10 8 5.5 12.5 10" />
  </svg>
);

export const ChevronDown = () => (
  <svg {...base}>
    <path d="M3.5 6 8 10.5 12.5 6" />
  </svg>
);

export const Grip = () => (
  <svg {...base} fill="currentColor" stroke="none">
    {[5.5, 10.5].flatMap((x) => [3.5, 8, 12.5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />))}
  </svg>
);

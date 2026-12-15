const SHAPES: Record<number, string> = {
  4: '50,6 96,88 4,88',
  6: '12,12 88,12 88,88 12,88',
  8: '50,3 93,50 50,97 7,50',
  10: '50,3 95,40 50,97 5,40',
  12: '50,4 96,38 79,93 21,93 4,38',
  20: '50,3 91,26 91,74 50,97 9,74 9,26',
  100: '50,3 83,14 97,50 83,86 50,97 17,86 3,50 17,14',
};

interface DieShapeProps {
  sides: number;
  label: string | number;
  className?: string;
}

/** Silhueta do dado com o valor no centro. */
export default function DieShape({ sides, label, className = 'size-12' }: DieShapeProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <polygon points={SHAPES[sides] ?? SHAPES[100]} fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <text x="50" y={sides === 4 ? 66 : 52} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize="34" fontWeight="700">
        {label}
      </text>
    </svg>
  );
}

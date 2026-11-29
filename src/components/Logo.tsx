/**
 * Brand mark: a 4×4 pixel block where one cell is "lit" in the accent color,
 * echoing the editor itself.
 */
const CELLS: { x: number; y: number; color: string }[] = [
  { x: 0, y: 0, color: '#6366f1' },
  { x: 1, y: 0, color: '#8b5cf6' },
  { x: 2, y: 0, color: '#ec4899' },
  { x: 1, y: 1, color: '#f97316' },
  { x: 0, y: 2, color: '#facc15' },
  { x: 2, y: 2, color: '#22c55e' },
  { x: 3, y: 2, color: '#06b6d4' },
  { x: 1, y: 3, color: '#3b82f6' },
  { x: 3, y: 3, color: '#8b5cf6' },
];

export function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 4 4"
      className={className}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <rect width="4" height="4" rx="0.6" fill="#0f172a" />
      {CELLS.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill={c.color} />
      ))}
    </svg>
  );
}

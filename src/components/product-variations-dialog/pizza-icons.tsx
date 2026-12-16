import { cn } from "@/lib/utils";

const SIZE = 24;
const C = SIZE / 2;
const R = 10;

const point = (angle: number, radius = R) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return `${(C + radius * Math.cos(rad)).toFixed(2)} ${(C + radius * Math.sin(rad)).toFixed(2)}`;
};

/** Pizza dividida em `slices` partes (1 = inteira), para os cards de sabores. */
export function PizzaSlicesIcon({
  slices,
  className,
}: {
  slices: number;
  className?: string;
}) {
  const lines = slices > 1 ? Array.from({ length: slices }, (_, i) => (360 / slices) * i) : [];
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <circle cx={C} cy={C} r={R} className="fill-amber-200 stroke-brand-500 dark:fill-amber-900/60" strokeWidth={1.6} />
      <circle cx={C} cy={C} r={R - 2.6} className="fill-amber-100 dark:fill-amber-800/60" />
      {[
        [8, 9],
        [15, 8.5],
        [9.5, 15.5],
        [15.5, 15],
        [12, 12],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.1} className="fill-brand-500" />
      ))}
      {lines.map((angle) => (
        <path
          key={angle}
          d={`M ${C} ${C} L ${point(angle)}`}
          className="stroke-brand-600"
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** Pedaço de pizza na proporção `fraction` (0,5 = metade), para a receita. */
export function PizzaPortionIcon({
  fraction,
  className,
}: {
  fraction: number;
  className?: string;
}) {
  const clamped = Math.min(1, Math.max(0.05, fraction));
  const end = 360 * clamped;
  const shape =
    clamped >= 1 ? (
      <circle cx={C} cy={C} r={R} className="fill-amber-200 stroke-brand-500 dark:fill-amber-900/60" strokeWidth={1.6} />
    ) : (
      <path
        d={`M ${C} ${C} L ${point(0)} A ${R} ${R} 0 ${end > 180 ? 1 : 0} 1 ${point(end)} Z`}
        className="fill-amber-200 stroke-brand-500 dark:fill-amber-900/60"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    );
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
    >
      <circle cx={C} cy={C} r={R} className="fill-none stroke-border" strokeWidth={1} strokeDasharray="2 2" />
      {shape}
    </svg>
  );
}

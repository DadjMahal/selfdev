"use client";

import { polyline, type MoodPoint } from "@/features/journal/lib/summary";

/*
 * Графік настрою власним SVG (T-145). Геометрія приходить із lib/summary.ts
 * (чисті функції з тестами), тут лише малювання. Для читача екрана поруч
 * є таблиця — вона в екрані підсумків, не в цьому компоненті.
 */
export function MoodChart({
  points,
  label,
  height = 120,
}: {
  points: MoodPoint[];
  label: string;
  height?: number;
}) {
  const width = 320;
  const padding = 8;
  const rows = [1, 2, 3, 4, 5];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="h-auto w-full text-accent"
      data-testid="mood-chart"
    >
      {rows.map((mood) => {
        const y = padding + (1 - (mood - 1) / 4) * (height - padding * 2);
        return (
          <line
            key={mood}
            x1={padding}
            x2={width - padding}
            y1={y}
            y2={y}
            className="stroke-line"
            strokeWidth={1}
            aria-hidden="true"
          />
        );
      })}
      {points.length > 1 ? (
        <polyline
          points={polyline(points)}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        />
      ) : null}
      {points.map((point) => (
        <circle
          key={point.date}
          cx={point.x}
          cy={point.y}
          r={3}
          className="fill-accent"
          aria-hidden="true"
        />
      ))}
    </svg>
  );
}

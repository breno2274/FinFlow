// Anel percentual em SVG para acompanhamento de metas de economia

import React from 'react';

interface GoalRingProps {
  percentage: number;
  color?: string;
  size?: number;
}

export const GoalRing: React.FC<GoalRingProps> = ({ percentage, color = 'var(--accent)', size = 92 }) => {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, percentage));

  return (
    <div className="goal-ring" style={{ width: size, height: size }} role="img" aria-label={`${clampedPct}% concluído`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" strokeWidth={strokeWidth} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="var(--line)" />
        <circle
          className="goal-ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clampedPct / 100)}
        />
      </svg>
      <span className="goal-ring-value" aria-hidden="true">{clampedPct}%</span>
    </div>
  );
};

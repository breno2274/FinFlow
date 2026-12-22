// Escala graduada horizontal que mede quanto de um total ja foi usado

import React from 'react';

interface ScaleProps {
  percentage: number;
  label: string;
  hasMark?: boolean;
  isExceeded?: boolean;
}

// A marca vermelha acompanha a ponta do preenchimento quando o valor pede atencao
export const Scale: React.FC<ScaleProps> = ({ percentage, label, hasMark = false, isExceeded = false }) => {
  const filled = Math.min(100, Math.max(0, percentage));
  return (
    <div
      className={`scale ${isExceeded ? 'is-exceeded' : ''}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={filled}
      aria-valuetext={`${percentage}%`}
    >
      <span className="scale-fill" style={{ transform: `scaleX(${filled / 100})` }} />
      {hasMark && <span className="scale-mark" style={{ left: `${filled}%` }} />}
    </div>
  );
};

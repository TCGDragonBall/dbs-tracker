import React from 'react';

export interface DonutSlice {
  name?: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSlice[];
  size?: number;
  innerRadius?: number;
  outerRadius?: number;
  paddingAngle?: number;
  cornerRadius?: number;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  size = 224,
  innerRadius = 75,
  outerRadius = 95,
  paddingAngle = 6,
  cornerRadius = 8,
}) => {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value || 0), 0);
  const nonZero = data.filter((item) => (item.value || 0) > 0);
  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = Math.max(2, outerRadius - innerRadius);
  const radius = innerRadius + strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;

  if (total <= 0 || nonZero.length === 0) {
    return (
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="#2A2A2A"
          strokeWidth={strokeWidth}
        />
      </svg>
    );
  }

  const gapLength = nonZero.length > 1 ? (paddingAngle / 360) * circumference : 0;
  let offset = 0;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
      {nonZero.map((entry, idx) => {
        const fraction = entry.value / total;
        const rawLen = fraction * circumference;
        const segLen = Math.max(0, rawLen - gapLength);
        const dashArray = `${segLen} ${Math.max(0, circumference - segLen)}`;
        const dashOffset = -offset;
        offset += rawLen;

        return (
          <circle
            key={`${entry.name || idx}-${idx}`}
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={entry.color}
            strokeWidth={strokeWidth}
            strokeDasharray={dashArray}
            strokeDashoffset={dashOffset}
            strokeLinecap={cornerRadius > 0 ? 'round' : 'butt'}
            className="transition-all duration-500"
          />
        );
      })}
    </svg>
  );
};

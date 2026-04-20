'use client';

import { useMemo } from 'react';
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from 'recharts';

interface GaugeChartProps {
  value: number;
  max?: number;
  label: string;
  unit?: string;
}

function gaugeColor(pct: number): string {
  if (pct >= 85) return 'var(--mantine-color-red-5)';
  if (pct >= 70) return 'var(--mantine-color-yellow-5)';
  return 'var(--mantine-color-teal-6)';
}

export function GaugeChart({ value, max = 100, label, unit = '%' }: GaugeChartProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const color = useMemo(() => gaugeColor(pct), [pct]);
  const chartData = [{ name: label, value: pct, fill: color }];

  return (
    <div style={{ position: 'relative', width: '100%', paddingBottom: 8 }}>
      <ResponsiveContainer width="100%" height={140}>
        <RadialBarChart
          cx="50%"
          cy="60%"
          innerRadius="60%"
          outerRadius="90%"
          startAngle={210}
          endAngle={-30}
          data={chartData}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            dataKey="value"
            cornerRadius={4}
            background={{ fill: 'var(--mantine-color-dark-5)' }}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div
        style={{
          position: 'absolute',
          top: '44%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, color }}>
          {pct}{unit}
        </div>
        <div style={{ fontSize: 11, color: 'var(--mantine-color-dimmed)', marginTop: 2 }}>
          {label}
        </div>
      </div>
    </div>
  );
}

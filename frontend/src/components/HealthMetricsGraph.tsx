import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Label } from 'recharts';
import type { HealthMetrics } from '../types';

interface HealthMetricsGraphProps {
  metrics: HealthMetrics;
  onAddMachine?: () => void;
}

export function HealthMetricsGraph({ metrics, onAddMachine }: HealthMetricsGraphProps) {
  const total = metrics.total ?? (metrics.online + metrics.offline);
  const data = [
    { key: 'online', name: 'Online', value: metrics.online, gradientId: 'onlineGradient', dotColor: '#22c55e' },
    { key: 'offline', name: 'Offline', value: metrics.offline, gradientId: 'offlineGradient', dotColor: '#ef4444' },
  ];

  interface ViewBox {
    cx: number;
    cy: number;
  }
  
  const renderCenterLabel = ({ viewBox }: { viewBox?: ViewBox }) => {
    if (!viewBox || typeof viewBox.cx !== 'number' || typeof viewBox.cy !== 'number') return null;
    const { cx, cy } = viewBox as { cx: number; cy: number };
    return (
      <g>
        <text x={cx} y={cy - 4} textAnchor="middle" dominantBaseline="central" fill="currentColor" className="text-gray-900 dark:text-gray-100" fontSize={28} fontWeight={700}>
          {total}
        </text>
        <text x={cx} y={cy + 18} textAnchor="middle" dominantBaseline="central" fill="currentColor" className="text-gray-600 dark:text-gray-400" fontSize={12}>
          total systems
        </text>
      </g>
    );
  };

  return (
    <div className="relative w-full bg-white dark:bg-gray-800 p-6 rounded-lg shadow h-[450px]">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">Overall Overview</h2>
        {onAddMachine && (
          <button
            onClick={onAddMachine}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Machine
          </button>
        )}
      </div>
      <ResponsiveContainer width="100%" height="70%">
        <PieChart>
          <defs>
            <linearGradient id="onlineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
            <linearGradient id="offlineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            startAngle={90}
            endAngle={-270}
            innerRadius={90}
            outerRadius={140}
            paddingAngle={2}
            cornerRadius={6}
            dataKey="value"
            nameKey="name"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={`url(#${entry.gradientId})`}
              />
            ))}
            <Label position="center" content={renderCenterLabel} />
          </Pie>
          <Tooltip
            cursor={{ fill: 'transparent' }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const item = payload[0];
              const value = item.value as number;
              const name = item.name as string;
              const percent = total > 0 ? Math.round((value / total) * 100) : 0;
              const dotColor = (item.payload && 'dotColor' in item.payload ? item.payload.dotColor : '#6b7280') as string;
              return (
                <div className="rounded-md bg-white dark:bg-gray-900 px-3 py-2 shadow ring-1 ring-gray-200 dark:ring-gray-700 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{name}</span>
                  </div>
                  <div className="mt-1 text-gray-700 dark:text-gray-300">{value} systems · {percent}%</div>
                </div>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-3 flex items-center justify-center gap-6">
        {data.map((d) => {
          // Removed unused percent calculation
          return (
            <div key={d.key} className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.dotColor }} />
              <span className="text-gray-900 dark:text-gray-100 font-medium">{d.name}</span>
              <span className="text-gray-500 dark:text-gray-300">{d.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

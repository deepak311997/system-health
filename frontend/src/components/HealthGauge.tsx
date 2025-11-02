import type { CSSProperties } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface HealthGaugeProps {
  title: string;
  subtitle?: string;
  healthyCount: number;
  unhealthyCount: number;
  onClick?: () => void;
}

export function HealthGauge({ 
  title, 
  subtitle, 
  healthyCount, 
  unhealthyCount,
  onClick 
}: HealthGaugeProps) {
  const total = healthyCount + unhealthyCount;
  const healthPercentage = ((healthyCount / total) * 100).toFixed(1);

  const pieData = [
    { name: 'Healthy', value: healthyCount, color: '#22c55e', lightColor: '#4ade80', darkColor: '#22c55e' },
    { name: 'Unhealthy', value: unhealthyCount, color: '#ef4444', lightColor: '#f87171', darkColor: '#ef4444' },
  ];

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg p-4 transition-all shadow-lg hover:shadow-xl ${
        onClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700' : ''
      }`}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
          {subtitle && (
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
              <span className="text-base font-bold text-gray-700 dark:text-gray-200">{total}</span> {subtitle}
            </p>
          )}
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{healthPercentage}%</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Health Rate</div>
        </div>
      </div>

      <div className="h-[120px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }} style={{ cursor: onClick ? 'pointer' : 'default' }}>
            <Pie
              data={pieData}
              startAngle={180}
              endAngle={0}
              innerRadius={35}
              outerRadius={70}
              cx="50%"
              cy="85%"
              paddingAngle={2}
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.lightColor}
                  className={`dark:fill-[var(--dark-color)] ${onClick ? 'hover:opacity-80' : ''}`}
                  style={{ 
                    '--dark-color': entry.darkColor,
                    filter: 'drop-shadow(0 4px 3px rgb(0 0 0 / 0.07))'
                  } as CSSProperties}
                  strokeWidth={0}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const data = payload[0].payload;
                return (
                  <div className="bg-white dark:bg-gray-900 p-2 rounded shadow-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-900 dark:text-gray-100">
                      {data.name}: {data.value}
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-2 text-center">
        <div className="bg-green-50 dark:bg-gray-700 rounded p-2 border border-green-100 dark:border-gray-600">
          <div className="text-xl font-bold text-green-600 dark:text-green-500">{healthyCount}</div>
          <div className="text-xs font-medium text-green-700 dark:text-gray-400">Healthy</div>
        </div>
        <div className="bg-red-50 dark:bg-gray-700 rounded p-2 border border-red-100 dark:border-gray-600">
          <div className="text-xl font-bold text-red-600 dark:text-red-500">{unhealthyCount}</div>
          <div className="text-xs font-medium text-red-700 dark:text-gray-400">Unhealthy</div>
        </div>
      </div>
    </div>
  );
}

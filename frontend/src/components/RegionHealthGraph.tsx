// Removed unused React import
import { useNavigate } from 'react-router-dom';
import { HealthGauge } from './HealthGauge';

interface RegionMetrics {
  region: string;
  online: number;
  offline: number;
  total: number;
}

interface RegionHealthGraphProps {
  data: RegionMetrics[];
}

export function RegionHealthGraph({ data }: RegionHealthGraphProps) {
  const navigate = useNavigate();
  const sortedData = [...data].sort((a, b) => b.total - a.total);

  return (
          <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Health by Region</h2>
          <span className="text-sm text-gray-500 dark:text-gray-400 italic">
            Click on any region to view detailed metrics
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedData.map((region) => (
          <HealthGauge
            key={region.region}
            title={region.region}
            subtitle="Systems"
            healthyCount={region.online}
            unhealthyCount={region.offline}
            onClick={() => navigate(`/region/${encodeURIComponent(region.region)}`)}
          />
        ))}
      </div>

    </div>
  );
}
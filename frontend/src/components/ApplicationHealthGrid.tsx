// Removed unused React import
import { HealthGauge } from './HealthGauge';

interface ApplicationHealth {
  applicationName: string;
  total: number;
  online: number;
  offline: number;
}

interface ApplicationHealthGridProps {
  applications: ApplicationHealth[];
}

export function ApplicationHealthGrid({ applications }: ApplicationHealthGridProps) {
  const sortedData = [...applications].sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Application Health Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedData.map((app) => (
          <HealthGauge
            key={app.applicationName}
            title={app.applicationName}
            subtitle="Systems"
            healthyCount={app.online}
            unhealthyCount={app.offline}
          />
        ))}
      </div>
    </div>
  );
}
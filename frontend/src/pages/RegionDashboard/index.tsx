import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { HealthMetricsGraph } from '../../components/HealthMetricsGraph';
import { SystemHealthTable } from '../../components/SystemHealthTable';
import { ApplicationHealthGrid } from '../../components/ApplicationHealthGrid';
import type { SystemHealth, HealthMetrics } from '../../types';

import { api } from '../../api/middleware';

const calculateMetrics = (data: SystemHealth[], region: string): HealthMetrics => {
  const filteredData = data.filter(item => item.region === region);
  const counts = filteredData.reduce(
    (acc, curr) => {
      if (curr.status === 'online') acc.online += 1;
      else acc.offline += 1;
      return acc;
    },
    { online: 0, offline: 0 }
  );

  return {
    ...counts,
    total: filteredData.length,
  };
};

const getApplicationMetrics = (data: SystemHealth[], region: string) => {
  const appGroups = data
    .filter(machine => machine.region === region)
    .reduce((acc, machine) => {
      const key = machine.application_name;
      if (!acc[key]) {
        acc[key] = { online: 0, offline: 0, total: 0 };
      }
      acc[key][machine.status === 'online' ? 'online' : 'offline']++;
      acc[key].total++;
      return acc;
    }, {} as Record<string, { online: number; offline: number; total: number }>);

  return Object.entries(appGroups).map(([applicationName, metrics]) => ({
    applicationName,
    ...metrics
  }));
};

export function RegionDashboard() {
  const { region } = useParams<{ region: string }>();
  const navigate = useNavigate();
  
  const { data, isLoading } = useQuery({
    queryKey: ['systemHealth'],
    queryFn: api.machines.getAll,
    refetchInterval: 30000,
  });

  if (!region) {
    navigate('/');
    return null;
  }

  const decodedRegion = decodeURIComponent(region);
  const metrics = data ? calculateMetrics(data, decodedRegion) : { online: 0, offline: 0, total: 0 };
  const applicationMetrics = data ? getApplicationMetrics(data, decodedRegion) : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600 dark:text-gray-300">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/')}
          className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{decodedRegion}</h1>
      </div>

      <HealthMetricsGraph metrics={metrics} />
      
      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg">
        <ApplicationHealthGrid applications={applicationMetrics} />
      </div>

        <SystemHealthTable 
          data={data?.filter(item => item.region === decodedRegion) || []} 
          isLoading={isLoading} 
        />

    </div>
  );
}

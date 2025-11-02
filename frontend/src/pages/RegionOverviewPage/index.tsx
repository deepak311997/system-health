import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { HealthMetricsGraph } from '../../components/HealthMetricsGraph';
import { RegionHealthGraph } from '../../components/RegionHealthGraph';
import { AddMachineForm } from '../../components/AddMachineForm';
import type { SystemHealth, HealthMetrics } from '../../types';
import { api } from '../../api/middleware';

interface RegionMetrics extends HealthMetrics {
  region: string;
}

const calculateRegionMetrics = (data: SystemHealth[]): RegionMetrics[] => {
  const regionGroups = data.reduce((acc, machine) => {
    if (!acc[machine.region]) {
      acc[machine.region] = { online: 0, offline: 0, total: 0, region: machine.region };
    }
    acc[machine.region][machine.status === 'online' ? 'online' : 'offline']++;
    acc[machine.region].total++;
    return acc;
  }, {} as Record<string, RegionMetrics>);

  return Object.values(regionGroups).sort((a, b) => b.total - a.total);
};

const calculateTotalMetrics = (data: SystemHealth[]): HealthMetrics => {
  return data.reduce(
    (acc, curr) => {
      if (curr.status === 'online') acc.online++;
      else acc.offline++;
      acc.total++;
      return acc;
    },
    { online: 0, offline: 0, total: 0 }
  );
};

export function RegionOverviewPage() {
  // Removed unused navigate
  const queryClient = useQueryClient();
  const [isAddMachineOpen, setIsAddMachineOpen] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['systemHealth'],
    queryFn: api.machines.getAll,
    refetchInterval: 30000,
  });

  const regionMetrics = data ? calculateRegionMetrics(data) : [];
  const totalMetrics = data ? calculateTotalMetrics(data) : { online: 0, offline: 0, total: 0 };

  const handleMachineAdded = () => {
    queryClient.invalidateQueries({ queryKey: ['systemHealth'] });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600 dark:text-gray-300">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      {/* Overall System Health */}
      <HealthMetricsGraph 
        metrics={totalMetrics} 
        onAddMachine={() => setIsAddMachineOpen(true)}
      />

      {/* Region-wise Health */}
      <RegionHealthGraph data={regionMetrics} />

      {isAddMachineOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg max-w-lg w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold dark:text-white">Add New Machine</h2>
              <button
                onClick={() => setIsAddMachineOpen(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <AddMachineForm 
              onMachineAdded={() => {
                handleMachineAdded();
                setIsAddMachineOpen(false);
              }} 
            />
          </div>
        </div>
      )}
    </div>
  );
}

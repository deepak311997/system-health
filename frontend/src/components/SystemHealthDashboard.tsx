import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { HealthMetricsGraph } from './HealthMetricsGraph';
import { SystemHealthTable } from './SystemHealthTable';
import { AddMachineForm } from './AddMachineForm';
import { ApplicationHealthGrid } from './ApplicationHealthGrid';
import type { SystemHealth, HealthMetrics } from '../types';

import { api } from '../api/middleware';

const getUniqueRegions = (data: SystemHealth[]): string[] => {
  return Array.from(new Set(data.map(item => item.region))).sort();
};

const getApplicationMetrics = (data: SystemHealth[], region: string): ApplicationHealth[] => {
  // Group machines by application
  const appGroups = data
    .filter(machine => !region || machine.region === region)
    .reduce((acc, machine) => {
      const key = machine.application_name;
      if (!acc[key]) {
        acc[key] = { online: 0, offline: 0, total: 0 };
      }
      acc[key][machine.status === 'online' ? 'online' : 'offline']++;
      acc[key].total++;
      return acc;
    }, {} as Record<string, { online: number; offline: number; total: number }>);

  // Convert to array format
  return Object.entries(appGroups).map(([applicationName, metrics]) => ({
    applicationName,
    ...metrics
  }));
};

const calculateMetrics = (data: SystemHealth[], region?: string): HealthMetrics => {
  const filteredData = region ? data.filter(item => item.region === region) : data;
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

interface ApplicationHealth {
  applicationName: string;
  total: number;
  online: number;
  offline: number;
}

export function SystemHealthDashboard() {
  const queryClient = useQueryClient();
  const [isAddMachineOpen, setIsAddMachineOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const { data, isLoading } = useQuery({
    queryKey: ['systemHealth'],
    queryFn: api.machines.getAll,
    refetchInterval: 30000,
  });

  const metrics: HealthMetrics = data ? calculateMetrics(data, selectedRegion) : { online: 0, offline: 0, total: 0 };
  const regions = data ? getUniqueRegions(data) : [];
  const applicationMetrics = data ? getApplicationMetrics(data, selectedRegion) : [];

  const handleMachineAdded = () => {
    queryClient.invalidateQueries({ queryKey: ['systemHealth'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Region:
          </label>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300"
          >
            <option value="">All Regions</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setIsAddMachineOpen(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Add New Machine
        </button>
      </div>

      <HealthMetricsGraph metrics={metrics} />
      
      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Application Health Overview
          {selectedRegion && ` - ${selectedRegion}`}
        </h2>
        <ApplicationHealthGrid applications={applicationMetrics} />
      </div>

      <SystemHealthTable 
        data={data?.filter(item => !selectedRegion || item.region === selectedRegion) || []} 
        isLoading={isLoading} 
      />
      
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

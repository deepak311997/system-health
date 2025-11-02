const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

import type { SystemHealth, MachinesResponse, MachineHistoryResponse, CreateMachineRequest, PingResponse } from '../types';

// API endpoints
export const api = {
  machines: {
    getAll: async (): Promise<SystemHealth[]> => {
      const response = await fetchApi<MachinesResponse>('/machines');
      return response.machines;
    },

    getHistory: async (machineId: string, hours?: number): Promise<MachineHistoryResponse['history']> => {
      console.log('API: Fetching history for machine:', machineId, 'hours:', hours);
      const params = new URLSearchParams();
      if (hours && Number.isFinite(hours)) {
        params.set('hours', String(hours));
      }
      const qs = params.toString();
      const url = `/machines/${encodeURIComponent(machineId)}/history${qs ? `?${qs}` : ''}`;
      console.log('API: Request URL:', url);
      const response = await fetchApi<MachineHistoryResponse>(url);
      console.log('API: Response received:', response);
      return response.history || [];
    },

    create: async (data: CreateMachineRequest) => {
      return fetchApi<{ machine: SystemHealth }>('/machines', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    delete: async (machineId: string) => {
      return fetchApi(`/machines/${encodeURIComponent(machineId)}`, {
        method: 'DELETE',
      });
    },

    ping: async (machineId: number): Promise<PingResponse> => {
      return fetchApi<PingResponse>(`/ping/${machineId}`, {
        method: 'POST',
      });
    },
  },
};

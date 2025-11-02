export type HealthStatus = 'online' | 'offline';

export interface SystemHealth {
  id: number;
  region: string;
  application_name: string;
  server_name: string;
  ip_address: string;
  status: HealthStatus;
  last_ping_time: string | null;
}

export interface HealthMetrics {
  online: number;
  offline: number;
  total: number;
}

export interface TableFilters {
  status?: HealthStatus;
  search?: string;
  page: number;
  pageSize: number;
}

// API response wrappers
export interface MachinesResponse {
  machines: SystemHealth[];
}

export interface MachineHistoryItem {
  id: number;
  machine_id: number;
  status: HealthStatus;
  ping_time: string;
}

export interface MachineHistoryResponse {
  history: MachineHistoryItem[];
}

export interface PingResponse {
  id: number;
  status: HealthStatus;
  last_ping_time: string | null;
  name: string;
}

export interface CreateMachineRequest {
  server_name: string;
  ip_address: string;
  region: string;
  application_name: string;
}

import { useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  ColumnDef,
  flexRender,
  getPaginationRowModel,
  getFilteredRowModel,
  ColumnFiltersState,
} from '@tanstack/react-table';
import { ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import type { SystemHealth, HealthStatus, PingResponse } from '../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { cn, formatDate, healthStatusColors } from '../utils';
import { api } from '../api/middleware';

interface SystemHealthTableProps {
  data: SystemHealth[];
  isLoading: boolean;
}

function ResyncButton({ machineId }: { machineId: number }) {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation<PingResponse, Error, number>({
    mutationFn: api.machines.ping,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['systemHealth'] });
    },
  });

  return (
    <button
      className="inline-flex items-center gap-1 rounded bg-white dark:bg-gray-900 px-2 py-1 text-xs font-semibold text-gray-900 dark:text-gray-100 shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
      onClick={(e) => { e.stopPropagation(); mutate(machineId); }}
      disabled={isPending}
      aria-label="Resync machine"
   >
      <ArrowPathIcon className={cn('h-4 w-4', isPending && 'animate-spin')} />
    </button>
  );
}

const columns: ColumnDef<SystemHealth>[] = [
  {
    accessorKey: 'region',
    header: 'Region',
  },
  {
    accessorKey: 'application_name',
    header: 'Application',
  },
  {
    accessorKey: 'server_name',
    header: 'Server',
  },
  {
    accessorKey: 'ip_address',
    header: 'IP Address',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    filterFn: (row, id, value) => row.getValue(id) === value,
    cell: ({ row }) => {
      const status = row.getValue('status') as HealthStatus;
      return (
        <span
          className={cn(
            'inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset',
            healthStatusColors[status]
          )}
        >
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      );
    },
  },
  {
    accessorKey: 'last_ping_time',
    header: 'Last Ping',
    cell: ({ row }) => {
      const value = row.getValue('last_ping_time') as string | null;
      return value ? formatDate(value) : '—';
    },
  },
  {
    id: 'ping',
    header: 'Ping',
    cell: ({ row }) => {
      const machine = row.original;
      return (
        <ResyncButton machineId={machine.id} />
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
];

export function SystemHealthTable({ data, isLoading }: SystemHealthTableProps) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ColumnFiltersState>([]);
  const navigate = useNavigate();

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      globalFilter,
      columnFilters: statusFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setStatusFilter,
  });

  const handleStatusFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === 'all') {
      setStatusFilter([]);
    } else {
      setStatusFilter([{ id: 'status', value: e.target.value as HealthStatus }]);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="sm:flex sm:items-center">
          <div className="sm:flex-auto">
            <h2 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-100">System Health Details</h2>
            <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 font-medium">
              A detailed list of all systems and their current health status.
            </p>
          </div>
          <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
            <div className="flex items-center gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 pl-2">
                  Status
                </label>
                <select
                  aria-label="Filter by status"
                  className="block rounded-md border-0 py-1.5 pl-3 pr-8 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 ring-1 ring-inset ring-gray-300 dark:ring-gray-700 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  onChange={handleStatusFilterChange}
                >
                  <option value="all">All Status</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 pl-2">
                  Application
                </label>
                <select
                  aria-label="Filter by application"
                  className="block rounded-md border-0 py-1.5 pl-3 pr-8 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 ring-1 ring-inset ring-gray-300 dark:ring-gray-700 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  value={table.getState().columnFilters.find(f => f.id === 'application_name')?.value || ''}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      table.getColumn('application_name')?.setFilterValue(undefined);
                    } else {
                      table.getColumn('application_name')?.setFilterValue(e.target.value);
                    }
                  }}
                >
                  <option value="">All Applications</option>
                  {Array.from(new Set(data.map(item => item.application_name))).sort().map(app => (
                    <option key={app} value={app}>{app}</option>
                  ))}
                </select>
              </div>
              <div className="relative w-64">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                </div>
                <input
                  type="text"
                  className="block w-full rounded-md border-0 py-1.5 pl-10 pr-3 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 ring-1 ring-inset ring-gray-300 dark:ring-gray-700 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  placeholder="Search systems..."
                  value={globalFilter}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-6 flow-root">
          <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
              <div className="max-h-[520px] min-h-[635px] overflow-y-auto">
                <table className="min-w-full divide-y divide-gray-300 dark:divide-gray-700">
                  <thead className="sticky top-0 bg-white dark:bg-gray-800 z-10">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          scope="col"
                          className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        </th>
                      ))}
                    </tr>
                  ))}
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400 text-center"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400 text-center"
                      >
                        No results found
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                        onClick={() => {
                          const machine = row.original;
                          const currentPath = window.location.pathname;
                          const regionPath = decodeURIComponent(currentPath.split('/')[2]); // Get region from URL
                          console.log('Navigating to machine with:', { regionPath, machineId: machine.id });
                          navigate(`/region/${encodeURIComponent(regionPath)}/machine/${machine.id}`);
                        }}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className="whitespace-nowrap px-3 py-4 text-sm text-gray-700 dark:text-gray-300 h-12 align-middle"
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <select
              className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 ring-1 ring-inset ring-gray-300 dark:ring-gray-700 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
              value={table.getState().pagination.pageSize}
              onChange={(e) => {
                table.setPageSize(Number(e.target.value));
              }}
            >
              {[10, 20, 30, 40, 50].map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  Show {pageSize}
                </option>
              ))}
            </select>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {table.getPageCount()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded bg-white dark:bg-gray-900 px-2 py-1 text-sm font-semibold text-gray-900 dark:text-gray-100 shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </button>
            <button
              className="rounded bg-white dark:bg-gray-900 px-2 py-1 text-sm font-semibold text-gray-900 dark:text-gray-100 shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

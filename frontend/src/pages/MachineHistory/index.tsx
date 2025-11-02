import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useMemo, useState, useEffect } from 'react';
// Removed unused imports
import { cn, formatDate } from '../../utils';

import { api } from '../../api/middleware';

type RangeKey = '3h' | '6h' | '24h' | '7d';

// Removed unused RANGE_TO_MS constant

export function MachineHistoryPage() {
  const { machineId, region } = useParams();
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeKey>('24h');

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!machineId) {
      navigate(`/region/${encodeURIComponent(region || '')}`);
    }
  }, [machineId, navigate, region]);

  const hoursForRange = useMemo(() => {
    switch (range) {
      case '3h': return 3;
      case '6h': return 6;
      case '24h': return 24;
      case '7d': return 24 * 7;
    }
  }, [range]);

  console.log('MachineHistoryPage rendered with:', { machineId, region, hoursForRange });

  const { data, isLoading, error } = useQuery({
    queryKey: ['machineHistory', machineId, hoursForRange],
    queryFn: async () => {
      console.log('Fetching history for machine:', machineId);
      if (!machineId) throw new Error('Machine ID is required');
      const result = await api.machines.getHistory(machineId, hoursForRange);
      console.log('History data received:', result);
      return result;
    },
    enabled: !!machineId,
    refetchInterval: 60000,
  });

  const series = useMemo(() => {
    if (!data) return [];
    
    const toMs = (s: string) => {
      const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(s);
      const iso = hasTimezone ? s : `${s}Z`;
      const t = new Date(iso).getTime();
      return Number.isNaN(t) ? new Date(s).getTime() : t;
    };

    return data
      .map((d) => ({
        time: d.ping_time,
        ts: toMs(d.ping_time),
        value: d.status === 'online' ? 1 : 0,
        status: d.status,
      }))
      .sort((a, b) => a.ts - b.ts);
  }, [data]);

  // Use the server-filtered window as-is
  const filteredSeries = series;

  const xTickFormatter = (t: number) => {
    const d = new Date(t);
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay ? d.toLocaleTimeString() : d.toLocaleString();
  };

  // Build duration-based segments strictly from consecutive samples
  const durationSegments = useMemo(() => {
    if (filteredSeries.length < 2) return [];
    
    const pts = filteredSeries;
    const segments: { start: number; end: number; status: 'online' | 'offline' }[] = [];
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const curr = pts[i];
      if (curr.ts > prev.ts) {
        segments.push({ start: prev.ts, end: curr.ts, status: prev.status });
      }
    }
    return segments;
  }, [filteredSeries]);

  const uptimeStats = useMemo(() => {
    if (durationSegments.length === 0) {
      return { percent: null as number | null, onlineMs: 0, totalMs: 0 };
    }
    const totalMs = durationSegments.reduce((acc, s) => acc + (s.end - s.start), 0);
    const onlineMs = durationSegments.reduce((acc, s) => acc + (s.status === 'online' ? (s.end - s.start) : 0), 0);
    const percent = totalMs > 0 ? (onlineMs / totalMs) * 100 : null;
    return { percent, onlineMs, totalMs };
  }, [durationSegments]);

  // Merge adjacent duration segments with the same status for a cleaner bar
  type Segment = { start: number; end: number; status: 'online' | 'offline' };
  
  const segments = useMemo(() => {
    if (durationSegments.length === 0) return [] as Segment[];
    
    const merged: Segment[] = [];
    for (const seg of durationSegments) {
      const last = merged[merged.length - 1];
      if (last && last.status === seg.status && last.end === seg.start) {
        last.end = seg.end;
      } else {
        merged.push({ ...seg });
      }
    }
    return merged;
  }, [durationSegments]);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: () => api.machines.delete(machineId as string),
    onSuccess: () => {
      navigate(`/region/${encodeURIComponent(region || '')}`);
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-900 shadow">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link 
                to={`/region/${encodeURIComponent(region || '')}`}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
              </Link>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                Machine History #{machineId}
              </h1>
            </div>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
              Delete Machine
            </button>
          </div>
        </div>
      </header>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity">
          <div className="fixed inset-0 z-10 overflow-y-auto">
            <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
              <div className="relative transform overflow-hidden rounded-lg bg-white dark:bg-gray-800 px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                    <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                  </div>
                  <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                    <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-gray-100">Delete Machine</h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Are you sure you want to delete this machine? This action cannot be undone.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                  <button
                    type="button"
                    className="inline-flex w-full justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 sm:ml-3 sm:w-auto"
                    onClick={() => {
                      deleteMutation.mutate();
                      setIsDeleteModalOpen(false);
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="mt-3 inline-flex w-full justify-center rounded-md bg-white dark:bg-gray-700 px-3 py-2 text-sm font-semibold text-gray-900 dark:text-gray-100 shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 sm:mt-0 sm:w-auto"
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <main>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">

      {isLoading ? (
        <div className="text-sm text-gray-500 dark:text-gray-400">Loading history...</div>
      ) : error ? (
        <div className="text-sm text-red-600">{String(error)}</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 md:col-span-2">
              <div className="flex flex-col items-center justify-center text-center py-4">
                <div className="text-sm text-gray-500 dark:text-gray-400">Uptime ({range.toUpperCase()})</div>
                <div className="mt-1 text-5xl font-bold text-gray-900 dark:text-gray-100">
                  {uptimeStats.percent === null ? '—' : `${uptimeStats.percent.toFixed(1)}%`}
                </div>
                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {`${data?.length} pings`}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 md:col-span-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Uptime over time</h3>
                <div className="flex items-center gap-1">
                  {(['3h','6h','24h','7d'] as RangeKey[]).map((key) => (
                    <button
                      key={key}
                      className={cn(
                        'px-2 py-1 text-xs rounded border',
                        range === key
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      )}
                      onClick={() => setRange(key)}
                    >
                      {key.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              {segments.length === 0 ? (
                <div className="h-10 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">No data for selected range</div>
              ) : (
                <div className="space-y-2">
                  <div className="h-6 w-full rounded overflow-hidden ring-1 ring-inset ring-gray-200 dark:ring-gray-700 flex">
                    {(() => {
                      const start = segments[0].start;
                      const end = segments[segments.length - 1].end;
                      const total = Math.max(end - start, 1);
                      return segments.map((seg, idx) => {
                        const widthPct = ((seg.end - seg.start) / total) * 100;
                        const color = seg.status === 'online' ? '#22c55e' : '#ef4444';
                        return (
                          <div
                            key={idx}
                            className="h-full"
                            style={{ width: `${widthPct}%`, backgroundColor: color }}
                            title={`${seg.status.toUpperCase()} • ${xTickFormatter(seg.start)} → ${xTickFormatter(seg.end)}`}
                            aria-label={`${seg.status} segment`}
                          />
                        );
                      });
                    })()}
                  </div>
                  <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>{xTickFormatter(segments[0].start)}</span>
                    <span>{xTickFormatter(Math.round((segments[0].start + segments[segments.length - 1].end) / 2))}</span>
                    <span>{xTickFormatter(segments[segments.length - 1].end)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                    <div className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: '#22c55e' }}></span>Online</div>
                    <div className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: '#ef4444' }}></span>Offline</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Recent Pings</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-300 dark:divide-gray-700">
                  <thead>
                    <tr>
                      <th className="py-2 pr-3 text-left text-xs font-semibold text-gray-900 dark:text-gray-100">Time</th>
                      <th className="py-2 px-3 text-left text-xs font-semibold text-gray-900 dark:text-gray-100">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {(data || []).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-3 text-sm text-gray-700 dark:text-gray-300">{formatDate(item.ping_time)}</td>
                        <td className="py-2 px-3 text-sm">
                          <span className={item.status === 'online' ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
        </div>
      </main>
    </div>
  );
}

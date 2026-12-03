'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangleIcon, CalendarDaysIcon, CheckCircle2Icon, WrenchIcon } from 'lucide-react';
import { getTechnicianPerformance, type PerformanceMetric, type TechnicianPerformanceResponse, type TechnicianResponse } from '../../apis/technicians';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface Props {
  open: boolean;
  technician: TechnicianResponse | null;
  onClose: () => void;
}

function MetricCard({ title, metric, breakdown }: { title: string; metric: PerformanceMetric; breakdown?: boolean }) {
  return <section className="rounded-xl border border-line bg-white p-5">
    <div className="flex items-center gap-3">
      <span className={`rounded-lg p-2 ${breakdown ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'}`}>
        {breakdown ? <AlertTriangleIcon className="h-5 w-5" /> : <WrenchIcon className="h-5 w-5" />}
      </span>
      <h3 className="font-semibold text-ink">{title}</h3>
    </div>
    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
      <div><p className="text-xs text-ink-subtle">Allocated</p><p className="mt-1 text-2xl font-semibold text-ink">{metric.allJobs}</p></div>
      <div><p className="text-xs text-ink-subtle">Completed</p><p className="mt-1 text-2xl font-semibold text-emerald-700">{metric.completedJobs}</p></div>
      <div><p className="text-xs text-ink-subtle">Completion</p><p className="mt-1 text-2xl font-semibold text-brand-700">{metric.percentage.toFixed(2)}%</p></div>
    </div>
    <div className="mt-4 h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${Math.min(100, metric.percentage)}%` }} /></div>
    {metric.cancelledJobs > 0 && <p className="mt-3 text-xs text-ink-muted">Cancelled: {metric.cancelledJobs}. Percentage uses non-cancelled allocated jobs.</p>}
  </section>;
}

export function TechnicianPerformanceDialog({ open, technician, onClose }: Props) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [performance, setPerformance] = useState<TechnicianPerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (from = fromDate, to = toDate) => {
    if (!technician) return;
    if (from && to && from > to) { setError('From date cannot be after to date.'); return; }
    setLoading(true); setError(null);
    try { setPerformance(await getTechnicianPerformance(technician.technicianId, from, to)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load technician performance.'); }
    finally { setLoading(false); }
  }, [fromDate, technician, toDate]);

  useEffect(() => {
    if (!open || !technician) return;
    void getTechnicianPerformance(technician.technicianId)
      .then(setPerformance)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load technician performance.'))
      .finally(() => setLoading(false));
  }, [open, technician]);

  const clearFilter = () => { setFromDate(''); setToDate(''); void load('', ''); };

  return <Modal open={open} onClose={onClose} title="Technician Performance" description={technician ? `${technician.user.userName} · ${technician.techCode}` : undefined} widthClass="max-w-3xl" footer={<div className="flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>}>
    <div className="rounded-xl bg-canvas p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-ink"><CalendarDaysIcon className="h-4 w-4" /> Date range</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label className="text-xs text-ink-muted">From<input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => setFromDate(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" /></label>
        <label className="text-xs text-ink-muted">To<input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" /></label>
        <Button disabled={loading} onClick={() => void load()}>{loading ? 'Loading…' : 'Apply'}</Button>
        <Button variant="secondary" disabled={loading || (!fromDate && !toDate)} onClick={clearFilter}>All time</Button>
      </div>
      <p className="mt-2 text-xs text-ink-subtle">Leave both dates empty to view all-time performance.</p>
    </div>
    {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-danger-700">{error}</p>}
    {loading && !performance ? <p className="py-14 text-center text-sm text-ink-muted">Loading performance…</p> : performance && <div className="mt-5 grid gap-4 md:grid-cols-2">
      <MetricCard title="Service Visits" metric={performance.serviceVisits} />
      <MetricCard title="Breakdown Jobs" metric={performance.breakdowns} breakdown />
    </div>}
    {performance && <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted"><CheckCircle2Icon className="h-4 w-4" />Showing {performance.fromDate || performance.toDate ? `${performance.fromDate ?? 'beginning'} to ${performance.toDate ?? 'today'}` : 'all-time'} results.</div>}
  </Modal>;
}

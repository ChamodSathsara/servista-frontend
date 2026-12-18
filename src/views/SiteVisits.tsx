'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  CalendarCheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Clock3Icon,
  FileTextIcon,
  PrinterIcon,
  RotateCcwIcon,
  SearchIcon,
  SearchXIcon,
  UserRoundIcon,
  XIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getServiceSchedule,
  getServiceSchedules,
  getServiceSchedulesByAgreement,
  getServiceSchedulesByMachine,
  startServiceSchedule,
  completeServiceSchedule,
  type ServiceScheduleResponse,
  type ServiceVisitStatus,
  type ServiceVisitCompany,
  type ServiceVisitDivision,
  type ServiceVisitAgreementStatus,
} from '../apis/serviceSchedules';
import { getMeterCounterTypes, type MeterCounterTypeResponse } from '../apis/meterReadings';
import { getCurrentUser, isTechnician } from '../utils/session';
import { getSolutionTypes, type SolutionTypeResponse } from '../apis/solutionTypes';
import { Button } from '../components/ui/Button';
import { Drawer } from '../components/ui/Drawer';
import { FormField } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { StatusBadge, type BadgeTone } from '../components/ui/StatusBadge';
import { formatDate } from '../utils/format';
import { fieldClass } from '../utils/styles';

type LookupMode = 'all' | 'agreement' | 'machine';

const statusTone = (status: ServiceVisitStatus): BadgeTone => {
  if (status === 'COMPLETED') return 'success';
  if (status === 'DUE' || status === 'RECALLED') return 'warning';
  if (status === 'CANCELLED') return 'danger';
  if (status === 'STARTED') return 'info';
  return 'neutral';
};

const statusLabel = (status: string) =>
  status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

const optionalDate = (date: string | null) => date ? formatDate(date) : '—';
const optionalDateTime = (date: string | null) => date ? new Date(date).toLocaleString() : '—';

export function SiteVisits() {
  const hydrated = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const technicianMode = hydrated && isTechnician(getCurrentUser());
  const [visits, setVisits] = useState<ServiceScheduleResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | ServiceVisitStatus>('ALL');
  const [company, setCompany] = useState<'ALL' | ServiceVisitCompany>('ALL');
  const [division, setDivision] = useState<'ALL' | ServiceVisitDivision>('ALL');
  const [agreementStatus, setAgreementStatus] = useState<'ALL' | ServiceVisitAgreementStatus>('ALL');
  const [lookupMode, setLookupMode] = useState<LookupMode>('all');
  const [lookupId, setLookupId] = useState('');
  const [activeLookup, setActiveLookup] = useState('All service visits');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ServiceScheduleResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [expandedMachines, setExpandedMachines] = useState<Set<number>>(() => new Set());
  const [meterCounterTypes, setMeterCounterTypes] = useState<MeterCounterTypeResponse[]>([]);
  const [solutionTypes, setSolutionTypes] = useState<SolutionTypeResponse[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [startNote, setStartNote] = useState('Started preventive maintenance');
  const [meterCounterTypeId, setMeterCounterTypeId] = useState('');
  const [meterReading, setMeterReading] = useState('');
  const [meterReadingNote, setMeterReadingNote] = useState('');
  const [solutionTypeId, setSolutionTypeId] = useState('');
  const [solutionNote, setSolutionNote] = useState('Service completed and machine tested');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError(null);
    try {
      const result = await getServiceSchedules({
        page: targetPage,
        size: 20,
        search: query,
        status: status === 'ALL' ? undefined : status,
        company: company === 'ALL' ? undefined : company,
        division: division === 'ALL' ? undefined : division,
        agreementStatus: agreementStatus === 'ALL' ? undefined : agreementStatus,
      });
      setVisits(result.content);
      setPage(result.number);
      setTotalPages(result.totalPages);
      setTotalElements(result.totalElements);
      setLookupMode('all');
      setLookupId('');
      setActiveLookup('All service visits');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load service visits.');
    } finally {
      setLoading(false);
    }
  }, [agreementStatus, company, division, query, status]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMeterCounterTypes(), getSolutionTypes()])
      .then(([counterResults, solutionResults]) => { if (!cancelled) { setMeterCounterTypes(counterResults); setSolutionTypes(solutionResults); } })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Unable to load service visits.');
      })
    return () => { cancelled = true; };
  }, [technicianMode]);

  useEffect(() => {
    if (lookupMode !== 'all') return;
    const timer = window.setTimeout(() => { void loadAll(page); }, 350);
    return () => window.clearTimeout(timer);
  }, [loadAll, lookupMode, page]);

  const runLookup = async () => {
    if (lookupMode === 'all') {
      await loadAll();
      return;
    }
    const id = Number(lookupId);
    if (!Number.isInteger(id) || id <= 0) {
      toast.error(`Enter a valid ${lookupMode} ID.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = technicianMode
        ? (await getServiceSchedules({ size: 100 })).content.filter((visit) => lookupMode === 'agreement'
            ? visit.agreementId === id
            : visit.machineId === id)
        : lookupMode === 'agreement'
          ? await getServiceSchedulesByAgreement(id)
          : await getServiceSchedulesByMachine(id);
      setVisits(result);
      setPage(0);
      setTotalPages(result.length ? 1 : 0);
      setTotalElements(result.length);
      setActiveLookup(`${lookupMode === 'agreement' ? 'Agreement' : 'Machine'} ID ${id}`);
    } catch (lookupError) {
      setVisits([]);
      setError(lookupError instanceof Error ? lookupError.message : 'Unable to load service visits.');
    } finally {
      setLoading(false);
    }
  };

  const machineGroups = useMemo(() => {
    const groups = new Map<number, ServiceScheduleResponse[]>();
    visits.forEach((visit) => {
      const machineVisits = groups.get(visit.machineId) ?? [];
      machineVisits.push(visit);
      groups.set(visit.machineId, machineVisits);
    });
    return Array.from(groups.entries()).map(([machineId, machineVisits]) => ({
      machineId,
      machineReferenceNumber: machineVisits[0].machineReferenceNumber,
      visits: machineVisits.sort((a, b) => a.expectedVisitDate.localeCompare(b.expectedVisitDate)),
    }));
  }, [visits]);

  const toggleMachine = (machineId: number) => {
    setExpandedMachines((current) => {
      const next = new Set(current);
      if (next.has(machineId)) next.delete(machineId); else next.add(machineId);
      return next;
    });
  };

  const openVisit = async (visit: ServiceScheduleResponse) => {
    setSelected(null);
    setDetailLoading(true);
    try {
      setSelected(await getServiceSchedule(visit.serviceScheduleId));
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : 'Unable to load service visit.');
    } finally {
      setDetailLoading(false);
    }
  };

  const currentUserId = () => {
    const raw = localStorage.getItem('currentUser') ?? sessionStorage.getItem('currentUser');
    try {
      const id = raw ? Number((JSON.parse(raw) as { userId?: number }).userId) : 0;
      if (!id) throw new Error();
      return id;
    } catch {
      throw new Error('Your user session is missing. Please sign in again.');
    }
  };

  const updateVisit = (updated: ServiceScheduleResponse) => {
    setVisits((current) => current.map((visit) => visit.serviceScheduleId === updated.serviceScheduleId ? updated : visit));
    setSelected(updated);
  };

  const openStart = (visit: ServiceScheduleResponse) => {
    setSelected(visit); setStartNote('Started preventive maintenance'); setMeterCounterTypeId(''); setMeterReading(''); setMeterReadingNote(''); setActionError(''); setStartOpen(true);
  };

  const submitStart = async () => {
    if (!selected) return;
    if (!startNote.trim()) { setActionError('Start note is required.'); return; }
    if (!Number(meterCounterTypeId)) { setActionError('Select a meter counter type.'); return; }
    if (meterReading === '' || !Number.isInteger(Number(meterReading)) || Number(meterReading) < 0) { setActionError('Enter a valid whole-number meter reading.'); return; }
    if (meterReadingNote.length > 255) { setActionError('Meter reading note must be 255 characters or fewer.'); return; }
    setSaving(true); setActionError('');
    try {
      const result = await startServiceSchedule(selected.serviceScheduleId, { startNote: startNote.trim(), meterCounterTypeId: Number(meterCounterTypeId), meterReading: Number(meterReading), capturedByUserId: currentUserId(), meterReadingNote: meterReadingNote.trim() || null });
      const updated = result.serviceSchedule;
      updateVisit(updated); setStartOpen(false); toast.success(`Service visit ${updated.visitNumber} started`);
    } catch (caught) { const message = caught instanceof Error ? caught.message : 'Unable to start service visit.'; setActionError(message); toast.error(message); }
    finally { setSaving(false); }
  };

  const openComplete = (visit: ServiceScheduleResponse) => {
    setSelected(visit); setSolutionTypeId(''); setSolutionNote('Service completed and machine tested'); setActionError(''); setCompleteOpen(true);
  };

  const submitComplete = async () => {
    if (!selected) return;
    if (!Number(solutionTypeId)) { setActionError('Select a solution type.'); return; }
    if (!solutionNote.trim()) { setActionError('Solution note is required.'); return; }
    setSaving(true); setActionError('');
    try {
      const updated = await completeServiceSchedule(selected.serviceScheduleId, { solutionTypeId: Number(solutionTypeId), solutionNote: solutionNote.trim() });
      updateVisit(updated); setCompleteOpen(false); toast.success(`Service visit ${updated.visitNumber} completed`);
    } catch (caught) { const message = caught instanceof Error ? caught.message : 'Unable to complete service visit.'; setActionError(message); toast.error(message); }
    finally { setSaving(false); }
  };

  const activeMeterCounterTypes = meterCounterTypes.filter((type) => type.isActive);
  const activeSolutionTypes = solutionTypes.filter((type) => type.isActive);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-brand-700">
            <CalendarCheckIcon className="h-4 w-4" /> Service operations
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-ink">Site Visits</h1>
          <p className="mt-1 text-sm text-ink-muted">{activeLookup} · {totalElements} visits</p>
        </div>
        {lookupMode !== 'all' && (
          <Button variant="secondary" icon={<RotateCcwIcon className="h-4 w-4" />} onClick={() => void loadAll()}>
            Show all visits
          </Button>
        )}
      </div>

      {!technicianMode && <section className="mt-6 rounded-xl border border-line bg-white p-4 shadow-sm">
        <p className="text-xs font-medium text-ink-muted">Find visits from the server</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <select
            value={lookupMode}
            onChange={(event) => {
              const mode = event.target.value as LookupMode;
              setLookupMode(mode);
              if (mode === 'all') setLookupId('');
            }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            aria-label="Visit lookup type"
          >
            <option value="all">All visits</option>
            <option value="agreement">By agreement ID</option>
            <option value="machine">By machine ID</option>
          </select>
          {lookupMode !== 'all' && (
            <input
              type="number"
              min="1"
              value={lookupId}
              onChange={(event) => setLookupId(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void runLookup(); }}
              placeholder={`Enter ${lookupMode} ID`}
              aria-label={`${lookupMode} ID`}
              className="h-10 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand-500 sm:w-56"
            />
          )}
          <Button onClick={() => void runLookup()} loading={loading}>Load visits</Button>
        </div>
      </section>}

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex h-10 flex-1 items-center rounded-lg border border-line sm:max-w-xl">
            <SearchIcon className="ml-3 h-4 w-4 text-ink-subtle" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(0); setLookupMode('all'); }}
              placeholder="Search by Q number"
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none"
              aria-label="Search site visits"
            />
            {query && <button type="button" onClick={() => { setQuery(''); setPage(0); }} aria-label="Clear search" className="mr-2"><XIcon className="h-4 w-4" /></button>}
          </div>
          <select
            value={status}
            onChange={(event) => { setStatus(event.target.value as 'ALL' | ServiceVisitStatus); setPage(0); setLookupMode('all'); }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
            aria-label="Filter visit status"
          >
            <option value="ALL">All statuses</option>
            {(['SCHEDULED', 'DUE', 'STARTED', 'COMPLETED', 'RECALLED', 'CANCELLED'] as ServiceVisitStatus[])
              .map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
          </select>
          </div>
          {!technicianMode && <div className="grid gap-3 sm:grid-cols-3">
            <select value={company} onChange={(event) => { setCompany(event.target.value as 'ALL' | ServiceVisitCompany); setPage(0); setLookupMode('all'); }} className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500" aria-label="Filter by company">
              <option value="ALL">All companies</option><option value="GESTETNER">GESTETNER</option><option value="FINTECH">FINTECH</option>
            </select>
            <select value={division} onChange={(event) => { setDivision(event.target.value as 'ALL' | ServiceVisitDivision); setPage(0); setLookupMode('all'); }} className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500" aria-label="Filter by division">
              <option value="ALL">All divisions</option><option value="RENTAL">RENTAL</option><option value="OUTRIGHT">OUTRIGHT</option><option value="WORKSHOP">WORKSHOP</option><option value="AC">AC</option><option value="PRODUCTION">PRODUCTION</option><option value="ELECTRONIC">ELECTRONIC</option>
            </select>
            <select value={agreementStatus} onChange={(event) => { setAgreementStatus(event.target.value as 'ALL' | ServiceVisitAgreementStatus); setPage(0); setLookupMode('all'); }} className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500" aria-label="Filter by agreement status">
              <option value="ALL">All agreement statuses</option><option value="ACTIVE">ACTIVE</option><option value="EXPIRED">EXPIRED</option><option value="TERMINATED">TERMINATED</option><option value="CANCELLED">CANCELLED</option>
            </select>
          </div>}
        </div>

        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-ink-muted">Loading site visits…</p>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm text-danger-700">{error}</p>
            <Button variant="secondary" className="mt-5" onClick={() => void loadAll()}>Load all visits</Button>
          </div>
        ) : machineGroups.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-line bg-canvas/60 text-xs text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Visit</th>
                  <th className="px-5 py-3 font-medium">Machine</th>
                  <th className="px-5 py-3 font-medium">Agreement</th>
                  <th className="px-5 py-3 font-medium">Expected date</th>
                  <th className="px-5 py-3 font-medium">Technician</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {machineGroups.flatMap((group) => {
                  const expanded = expandedMachines.has(group.machineId);
                  const completedCount = group.visits.filter((visit) => visit.status === 'COMPLETED').length;
                  const rows = [
                    <tr key={`machine-${group.machineId}`} className="bg-canvas/50 hover:bg-brand-50/60">
                      <td colSpan={8} className="p-0">
                        <button type="button" onClick={() => toggleMachine(group.machineId)} aria-expanded={expanded} className="flex w-full items-center gap-3 px-5 py-4 text-left">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-brand-700">{expanded ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronRightIcon className="h-4 w-4" />}</span>
                          <PrinterIcon className="h-5 w-5 shrink-0 text-brand-600" />
                          <span className="min-w-0 flex-1"><span className="block truncate font-mono font-semibold text-ink">{group.machineReferenceNumber}</span><span className="block text-xs text-ink-subtle">Machine ID {group.machineId}</span></span>
                          <span className="shrink-0 text-right"><span className="block text-sm font-medium text-ink">{group.visits.length} {group.visits.length === 1 ? 'visit' : 'visits'}</span><span className="block text-xs text-ink-subtle">{completedCount} completed</span></span>
                        </button>
                      </td>
                    </tr>,
                  ];
                  if (!expanded) return rows;
                  return rows.concat(group.visits.map((visit) => (
                  <tr key={visit.serviceScheduleId} onClick={() => void openVisit(visit)} className="group cursor-pointer hover:bg-brand-50/50">
                    <td className="py-3.5 pl-16 pr-5">
                      <p className="font-medium text-ink group-hover:text-brand-700">Visit {visit.visitNumber}</p>
                      <p className="text-xs text-ink-subtle">Year {visit.agreementYearNumber} · ID {visit.serviceScheduleId}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-medium text-ink">{visit.machineReferenceNumber}</td>
                    <td className="px-5 py-3.5 font-mono text-ink-muted">{visit.agreementNumber}</td>
                    <td className="px-5 py-3.5 text-ink-muted">{formatDate(visit.expectedVisitDate)}</td>
                    <td className="px-5 py-3.5 text-ink-muted">{visit.assignedTechnicianName || 'Unassigned'}</td>
                    <td className="px-5 py-3.5"><StatusBadge tone={statusTone(visit.status)} label={statusLabel(visit.status)} /></td>
                    <td className="px-5 py-3.5"><div className="flex justify-end gap-2">{(['SCHEDULED', 'DUE'] as ServiceVisitStatus[]).includes(visit.status) && <Button className="h-8 px-3" onClick={(event) => { event.stopPropagation(); openStart(visit); }}>Start</Button>}{visit.status === 'STARTED' && <Button className="h-8 px-3" onClick={(event) => { event.stopPropagation(); openComplete(visit); }}>Complete</Button>}</div></td>
                    <td className="pr-4"><ChevronRightIcon className="h-4 w-4 text-ink-subtle group-hover:text-brand-700" /></td>
                  </tr>
                  )));
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <SearchXIcon className="mx-auto h-8 w-8 text-ink-subtle" />
            <p className="mt-3 text-sm font-medium text-ink">No site visits found</p>
            <p className="mt-1 text-xs text-ink-subtle">Try another lookup, search term, or status.</p>
          </div>
        )}
        {!loading && !error && lookupMode === 'all' && totalElements > 0 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <p className="text-xs text-ink-muted">
              Showing {visits.length} of {totalElements} visits · Page {page + 1} of {Math.max(totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous page" disabled={page === 0 || loading} onClick={() => setPage((current) => Math.max(0, current - 1))} className="rounded-lg border border-line p-2 text-ink-muted disabled:opacity-40"><ChevronLeftIcon className="h-4 w-4" /></button>
              <button type="button" aria-label="Next page" disabled={page + 1 >= totalPages || loading} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-line p-2 text-ink-muted disabled:opacity-40"><ChevronRightIcon className="h-4 w-4" /></button>
            </div>
          </div>
        )}
      </div>

      <Drawer open={detailLoading || !!selected} onClose={() => { setSelected(null); setDetailLoading(false); }} labelledBy="site-visit-title" widthClass="max-w-2xl">
        <div className="px-6 py-7 sm:px-8">
          {detailLoading ? (
            <p className="py-16 text-center text-sm text-ink-muted">Loading visit details…</p>
          ) : selected && (
            <>
              <div className="pr-10">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">Schedule #{selected.serviceScheduleId}</span>
                  <StatusBadge tone={statusTone(selected.status)} label={statusLabel(selected.status)} />
                </div>
                <h2 id="site-visit-title" className="mt-2 text-xl font-semibold text-ink">Service visit {selected.visitNumber}</h2>
                <p className="mt-1 text-sm text-ink-muted">Agreement year {selected.agreementYearNumber}</p>
              </div>

              <div className="mt-5 flex gap-2">
                {(['SCHEDULED', 'DUE'] as ServiceVisitStatus[]).includes(selected.status) && <Button onClick={() => openStart(selected)}>Start visit</Button>}
                {selected.status === 'STARTED' && <Button onClick={() => openComplete(selected)}>Complete visit</Button>}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-line bg-canvas/50 p-4"><PrinterIcon className="h-4 w-4 text-brand-600" /><p className="mt-2 text-xs text-ink-subtle">Machine</p><p className="mt-0.5 font-mono text-sm font-medium">{selected.machineReferenceNumber}</p></div>
                <div className="rounded-lg border border-line bg-canvas/50 p-4"><FileTextIcon className="h-4 w-4 text-brand-600" /><p className="mt-2 text-xs text-ink-subtle">Agreement</p><p className="mt-0.5 font-mono text-sm font-medium">{selected.agreementNumber}</p></div>
                <div className="rounded-lg border border-line bg-canvas/50 p-4"><CalendarCheckIcon className="h-4 w-4 text-brand-600" /><p className="mt-2 text-xs text-ink-subtle">Expected visit</p><p className="mt-0.5 text-sm font-medium">{formatDate(selected.expectedVisitDate)}</p></div>
                <div className="rounded-lg border border-line bg-canvas/50 p-4"><UserRoundIcon className="h-4 w-4 text-brand-600" /><p className="mt-2 text-xs text-ink-subtle">Assigned technician</p><p className="mt-0.5 text-sm font-medium">{selected.assignedTechnicianName || 'Unassigned'}</p></div>
              </div>

              <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
                {[
                  ['Agreement ID', selected.agreementId],
                  ['Machine ID', selected.machineId],
                  ['Technician ID', selected.assignedTechnicianId ?? '—'],
                  ['Scheduled date', optionalDate(selected.scheduledDate)],
                  ['Actual visit date', optionalDate(selected.actualVisitDate)],
                  ['Created at', new Date(selected.createdAt).toLocaleString()],
                ].map(([label, value]) => <div key={String(label)}><dt className="text-xs text-ink-subtle">{label}</dt><dd className="mt-1 text-sm font-medium text-ink">{value}</dd></div>)}
              </dl>

              <section className="mt-7 border-t border-line pt-6">
                <div className="flex items-center gap-2"><Clock3Icon className="h-4 w-4 text-ink-muted" /><h3 className="text-sm font-semibold">Visit progress</h3></div>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Started at', optionalDateTime(selected.startedAt)],
                    ['Completed at', optionalDateTime(selected.completedAt)],
                    ['Start note', selected.startNote || '—'],
                    ['Meter reading', selected.meterReading ? String(selected.meterReading.readingValue) : '—'],
                    ['Meter captured at', optionalDateTime(selected.meterReading?.readingDatetime ?? null)],
                    ['Meter note', selected.meterReading?.note || '—'],
                    ['Solution type ID', selected.solutionTypeId ?? '—'],
                    ['Solution note', selected.solutionNote || '—'],
                  ].map(([label, value]) => <div key={String(label)}><dt className="text-xs text-ink-subtle">{label}</dt><dd className="mt-1 break-words text-sm text-ink">{value}</dd></div>)}
                </dl>
              </section>
            </>
          )}
        </div>
      </Drawer>

      <Modal open={startOpen} onClose={() => { if (!saving) setStartOpen(false); }} title="Start service visit" description={selected ? `${selected.machineReferenceNumber} · Visit ${selected.visitNumber}` : undefined} widthClass="max-w-xl" footer={<div className="flex justify-end gap-3"><Button variant="ghost" disabled={saving} onClick={() => setStartOpen(false)}>Cancel</Button><Button loading={saving} onClick={() => void submitStart()}>Start visit</Button></div>}>
        <div className="grid gap-4 sm:grid-cols-2">
          {actionError && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-700 sm:col-span-2">{actionError}</p>}
          <FormField label="Meter counter type" htmlFor="visit-counter-type" required><select id="visit-counter-type" value={meterCounterTypeId} disabled={saving} onChange={(event) => setMeterCounterTypeId(event.target.value)} className={fieldClass()}><option value="">Select meter counter type</option>{activeMeterCounterTypes.map((type) => <option key={type.meterCounterTypeId} value={type.meterCounterTypeId}>{type.counterName} · {type.counterCode}</option>)}</select></FormField>
          <FormField label="Meter reading" htmlFor="visit-meter-reading" required><input id="visit-meter-reading" type="number" min="0" value={meterReading} disabled={saving} onChange={(event) => setMeterReading(event.target.value)} className={fieldClass()} /></FormField>
          <FormField label="Start note" htmlFor="visit-start-note" required className="sm:col-span-2"><textarea id="visit-start-note" value={startNote} disabled={saving} onChange={(event) => setStartNote(event.target.value)} rows={3} className={`${fieldClass()} py-2`} /></FormField>
          <FormField label="Meter reading note" htmlFor="visit-meter-note" className="sm:col-span-2"><textarea id="visit-meter-note" value={meterReadingNote} disabled={saving} onChange={(event) => setMeterReadingNote(event.target.value)} rows={3} placeholder="Reading at arrival" className={`${fieldClass()} py-2`} /></FormField>
        </div>
      </Modal>

      <Modal open={completeOpen} onClose={() => { if (!saving) setCompleteOpen(false); }} title="Complete service visit" description={selected ? `${selected.machineReferenceNumber} · Visit ${selected.visitNumber}` : undefined} widthClass="max-w-lg" footer={<div className="flex justify-end gap-3"><Button variant="ghost" disabled={saving} onClick={() => setCompleteOpen(false)}>Cancel</Button><Button loading={saving} onClick={() => void submitComplete()}>Complete visit</Button></div>}>
        <div className="space-y-4">
          {actionError && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-700">{actionError}</p>}
          <FormField label="Solution type" htmlFor="visit-solution-type" required><select id="visit-solution-type" value={solutionTypeId} disabled={saving} onChange={(event) => setSolutionTypeId(event.target.value)} className={fieldClass()}><option value="">Select solution type</option>{activeSolutionTypes.map((type) => <option key={type.solutionTypeId} value={type.solutionTypeId}>{type.solutionCode.replaceAll('_', ' ')} · {type.solutionDescription}</option>)}</select></FormField>
          <FormField label="Solution note" htmlFor="visit-solution-note" required><textarea id="visit-solution-note" value={solutionNote} disabled={saving} onChange={(event) => setSolutionNote(event.target.value)} rows={4} className={`${fieldClass()} py-2`} /></FormField>
        </div>
      </Modal>
    </div>
  );
}

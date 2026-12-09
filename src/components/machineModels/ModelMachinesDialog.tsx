'use client';

import { useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react';
import { getMachinesPage, type MachineCompany, type MachineDivision, type MachineModelResponse, type MachineResponse } from '../../apis/machines';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

interface Props { model: MachineModelResponse | null; onClose: () => void }

export function ModelMachinesDialog({ model, onClose }: Props) {
  const [machines, setMachines] = useState<MachineResponse[]>([]);
  const [company, setCompany] = useState<MachineCompany | ''>('');
  const [division, setDivision] = useState<MachineDivision | ''>('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!model) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true); setError(null);
      void getMachinesPage({ page, size: 20, query, modelId: model.modelId, company: company || undefined, division: division || undefined })
        .then((result) => { if (!cancelled) { setMachines(result.content); setTotalPages(result.totalPages); setTotalElements(result.totalElements); } })
        .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unable to load model machines.'); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [company, division, model, page, query]);

  const close = () => { setCompany(''); setDivision(''); setQuery(''); setPage(0); onClose(); };
  return <Modal open={!!model} onClose={close} title="Model machines" description={model ? `${model.modelNumber} · ${model.modelName}` : undefined} widthClass="max-w-6xl" footer={<div className="flex items-center justify-between"><span className="text-sm text-ink-muted">Showing {machines.length} of {totalElements} machines · Page {page + 1} of {Math.max(totalPages, 1)}</span><div className="flex gap-2"><button type="button" aria-label="Previous page" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeftIcon className="h-4 w-4" /></button><button type="button" aria-label="Next page" disabled={page + 1 >= totalPages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRightIcon className="h-4 w-4" /></button><Button variant="secondary" onClick={close}>Close</Button></div></div>}>
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_220px_auto]"><div className="flex h-10 items-center rounded-lg border border-line"><SearchIcon className="ml-3 h-4 w-4 text-ink-subtle" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search Q number or serial number" className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none" /></div><select value={company} onChange={(event) => { setCompany(event.target.value as MachineCompany | ''); setPage(0); }} className="h-10 rounded-lg border border-line bg-white px-3 text-sm"><option value="">All companies</option><option value="GESTETNER">GESTETNER</option><option value="FINTECH">FINTECH</option></select><select value={division} onChange={(event) => { setDivision(event.target.value as MachineDivision | ''); setPage(0); }} className="h-10 rounded-lg border border-line bg-white px-3 text-sm"><option value="">All divisions</option>{(['RENTAL','OUTRIGHT','WORKSHOP','AC','PRODUCTION','ELECTRONIC'] as MachineDivision[]).map((value) => <option key={value}>{value}</option>)}</select><Button variant="secondary" disabled={!company && !division && !query} onClick={() => { setCompany(''); setDivision(''); setQuery(''); setPage(0); }}>Clear</Button></div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Filtered machine count</p><p className="mt-1 text-3xl font-semibold text-brand-900">{totalElements}</p></div><p className="text-sm text-brand-800">{company || 'All companies'} · {division || 'All divisions'}</p></div>
      {loading ? <p className="py-16 text-center text-sm text-ink-muted">Loading machines…</p> : error ? <p className="py-16 text-center text-sm text-danger-700">{error}</p> : !machines.length ? <p className="py-16 text-center text-sm text-ink-muted">No machines found for this model and filter.</p> : <div className="max-h-[50vh] overflow-auto rounded-xl border border-line"><table className="w-full min-w-[950px] text-left text-sm"><thead className="sticky top-0 bg-canvas text-xs text-ink-muted"><tr><th className="px-4 py-3">Q number</th><th className="px-4 py-3">Serial number</th><th className="px-4 py-3">Customer / site</th><th className="px-4 py-3">Company / division</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-line">{machines.map((machine) => <tr key={machine.machineId}><td className="px-4 py-3 font-mono font-medium">{machine.machineReferenceNumber}</td><td className="px-4 py-3 font-mono">{machine.serialNumber}</td><td className="px-4 py-3"><p className="font-medium">{machine.siteName ?? '—'}</p><p className="text-xs text-ink-muted">{machine.customerId ? `Customer #${machine.customerId}` : 'No customer'}</p></td><td className="px-4 py-3">{machine.company} · {machine.division}</td><td className="px-4 py-3"><StatusBadge tone={machine.currentStatus.startsWith('ACTIVE') ? 'success' : 'neutral'} label={machine.currentStatus.replaceAll('_', ' ')} /></td></tr>)}</tbody></table></div>}
    </div>
  </Modal>;
}

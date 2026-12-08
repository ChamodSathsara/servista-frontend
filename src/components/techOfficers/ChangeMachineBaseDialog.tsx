'use client';

import { useMemo, useState } from 'react';
import { SearchIcon } from 'lucide-react';
import type { TechnicianResponse } from '../../apis/technicians';
import type { TechnicianMachineBaseItem, TechnicianMachineBaseRole } from '../../apis/machines';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { fieldClass } from '../../utils/styles';

interface Props {
  open: boolean;
  source: TechnicianResponse | null;
  technicians: TechnicianResponse[];
  mainMachines: TechnicianMachineBaseItem[];
  serviceMachines: TechnicianMachineBaseItem[];
  loading: boolean;
  onClose: () => void;
  onSave: (value: { role: TechnicianMachineBaseRole; machineIds: number[]; targetTechnicianId: number; effectiveDate: string; reason: string }) => Promise<void>;
}

const today = () => new Date().toISOString().slice(0, 10);

export function ChangeMachineBaseDialog({ open, source, technicians, mainMachines, serviceMachines, loading, onClose, onSave }: Props) {
  const [role, setRole] = useState<TechnicianMachineBaseRole>('MAIN');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [targetId, setTargetId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(today());
  const [reason, setReason] = useState('Machine base reassignment');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const machines = role === 'MAIN' ? mainMachines : serviceMachines;
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase().replaceAll(' ', '');
    if (!term) return machines;
    return machines.filter((machine) => [machine.machineReferenceNumber, machine.serialNumber, machine.customerName ?? '', machine.siteName ?? '', machine.modelNumber ?? ''].some((value) => value.toLowerCase().replaceAll(' ', '').includes(term)));
  }, [machines, query]);
  const targetTechnicians = technicians.filter((technician) => technician.user.isActive && technician.technicianId !== source?.technicianId);
  const changeRole = (next: TechnicianMachineBaseRole) => { setRole(next); setSelected(new Set()); setQuery(''); setError(''); };
  const toggle = (machineId: number) => setSelected((current) => { const next = new Set(current); if (next.has(machineId)) next.delete(machineId); else next.add(machineId); return next; });
  const allFilteredSelected = filtered.length > 0 && filtered.every((machine) => selected.has(machine.machineId));
  const toggleAll = () => setSelected((current) => { const next = new Set(current); if (allFilteredSelected) filtered.forEach((machine) => next.delete(machine.machineId)); else filtered.forEach((machine) => next.add(machine.machineId)); return next; });
  const submit = async () => {
    if (!selected.size) { setError('Select at least one machine.'); return; }
    if (!targetId) { setError('Select the new technician.'); return; }
    if (!effectiveDate) { setError('Select the effective date.'); return; }
    setSaving(true); setError('');
    try { await onSave({ role, machineIds: [...selected], targetTechnicianId: Number(targetId), effectiveDate, reason }); setSelected(new Set()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to change machine base.'); }
    finally { setSaving(false); }
  };

  return <Modal open={open} onClose={onClose} title="Change machine base" description={source ? `${source.user.userName} · ${source.techCode}` : undefined} widthClass="max-w-6xl" footer={<div className="flex items-center justify-between gap-3"><span className="text-sm text-ink-muted">{selected.size} machine{selected.size === 1 ? '' : 's'} selected</span><div className="flex gap-2"><Button variant="secondary" onClick={onClose}>Close</Button><Button loading={saving} onClick={() => void submit()}>Assign selected machines</Button></div></div>}>
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2"><button type="button" onClick={() => changeRole('MAIN')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${role === 'MAIN' ? 'bg-brand-700 text-white' : 'border border-line bg-white text-ink'}`}>Main technician base ({mainMachines.length})</button><button type="button" onClick={() => changeRole('SERVICE')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${role === 'SERVICE' ? 'bg-brand-700 text-white' : 'border border-line bg-white text-ink'}`}>Service technician base ({serviceMachines.length})</button></div>
      <div className="grid gap-4 rounded-xl border border-line bg-canvas/50 p-4 md:grid-cols-3">
        <FormField label="New technician" htmlFor="base-target"><select id="base-target" value={targetId} onChange={(event) => setTargetId(event.target.value)} className={fieldClass()}><option value="">Select technician</option>{targetTechnicians.map((technician) => <option key={technician.technicianId} value={technician.technicianId}>{technician.techCode} · {technician.user.userName}</option>)}</select></FormField>
        <FormField label="Effective date" htmlFor="base-date"><input id="base-date" type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className={fieldClass()} /></FormField>
        <FormField label="Reason" htmlFor="base-reason"><input id="base-reason" value={reason} onChange={(event) => setReason(event.target.value)} className={fieldClass()} /></FormField>
      </div>
      {error && <p className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</p>}
      <div className="flex items-center gap-3"><div className="flex h-10 flex-1 items-center rounded-lg border border-line"><SearchIcon className="ml-3 h-4 w-4 text-ink-subtle" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Q number, serial number, customer or site" className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none" /></div><Button variant="secondary" onClick={toggleAll}>{allFilteredSelected ? 'Clear visible' : `Select visible (${filtered.length})`}</Button></div>
      {loading ? <p className="py-16 text-center text-sm text-ink-muted">Loading machine bases…</p> : !filtered.length ? <p className="py-16 text-center text-sm text-ink-muted">No machines found in this {role.toLowerCase()} technician base.</p> : <div className="max-h-[45vh] overflow-auto rounded-xl border border-line"><table className="w-full min-w-[900px] text-left text-sm"><thead className="sticky top-0 bg-canvas text-xs text-ink-muted"><tr><th className="w-12 px-4 py-3"><input type="checkbox" checked={allFilteredSelected} onChange={toggleAll} aria-label="Select all visible machines" /></th><th className="px-4 py-3">Q number</th><th className="px-4 py-3">Serial / model</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Site</th><th className="px-4 py-3">Company / division</th></tr></thead><tbody className="divide-y divide-line">{filtered.map((machine) => <tr key={machine.machineId} className={selected.has(machine.machineId) ? 'bg-brand-50' : ''}><td className="px-4 py-3"><input type="checkbox" checked={selected.has(machine.machineId)} onChange={() => toggle(machine.machineId)} aria-label={`Select ${machine.machineReferenceNumber}`} /></td><td className="px-4 py-3 font-mono font-medium">{machine.machineReferenceNumber}</td><td className="px-4 py-3"><p className="font-mono">{machine.serialNumber}</p><p className="text-xs text-ink-muted">{machine.modelNumber ?? '—'}</p></td><td className="px-4 py-3"><p className="font-medium">{machine.customerName ?? '—'}</p><p className="text-xs text-ink-muted">{machine.customerId ? `Customer #${machine.customerId}` : 'No customer'}</p></td><td className="px-4 py-3 text-ink-muted">{machine.siteName ?? '—'}</td><td className="px-4 py-3">{machine.company} · {machine.division}</td></tr>)}</tbody></table></div>}
    </div>
  </Modal>;
}

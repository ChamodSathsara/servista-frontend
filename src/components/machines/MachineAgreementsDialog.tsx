'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDaysIcon, FilePlus2Icon, LoaderCircleIcon } from 'lucide-react';
import type { MachineResponse } from '../../apis/machines';
import type { AgreementStatus, AgreementType, MachineAgreementRequest, MachineAgreementResponse } from '../../apis/machineAgreements';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { fieldClass } from '../../utils/styles';

interface Props {
  machine: MachineResponse | null;
  agreements: MachineAgreementResponse[];
  loading: boolean;
  onClose: () => void;
  onCreate: (request: Omit<MachineAgreementRequest, 'machineId' | 'performedBy'>) => Promise<void>;
}

const today = () => new Date().toISOString().slice(0, 10);
const nextYear = () => { const date = new Date(); date.setFullYear(date.getFullYear() + 1); return date.toISOString().slice(0, 10); };
const money = (value: number | null) => value == null ? '—' : value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function MachineAgreementsDialog({ machine, agreements, loading, onClose, onCreate }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [value, setValue] = useState({
    agreementType: 'MA' as AgreementType, startDate: today(), endDate: nextYear(), periodYears: '1.0', visitsPerYear: '4',
    annualPayment: '0', fullPayment: '0', discount: '0', vatPercentage: '18', vatAmount: '0', status: 'ACTIVE' as AgreementStatus,
    isActive: true, previousAgreementId: '', note: '', statusReason: 'New agreement created for machine',
  });
  const latest = agreements[0] ?? null;
  useEffect(() => {
    if (!machine) { setShowCreate(false); return; }
    setValue((current) => ({ ...current, previousAgreementId: latest ? String(latest.agreementId) : '' }));
  }, [machine, latest]);
  const sorted = useMemo(() => [...agreements].sort((a, b) => b.agreementStartDate.localeCompare(a.agreementStartDate) || b.agreementId - a.agreementId), [agreements]);
  const set = (key: keyof typeof value, next: string | boolean) => setValue((current) => ({ ...current, [key]: next }));
  const submit = async () => {
    const next: Record<string, string> = {};
    if (!value.startDate) next.startDate = 'Required';
    if (!value.endDate) next.endDate = 'Required';
    if (value.startDate && value.endDate && value.endDate <= value.startDate) next.endDate = 'End date must be after start date';
    if (!(Number(value.periodYears) > 0)) next.periodYears = 'Enter a value greater than 0';
    if (!(Number(value.visitsPerYear) > 0)) next.visitsPerYear = 'Enter at least one visit';
    setErrors(next); if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await onCreate({
        agreementType: value.agreementType, agreementStartDate: value.startDate, agreementEndDate: value.endDate,
        agreementPeriodYears: Number(value.periodYears), visitsPerYear: Number(value.visitsPerYear),
        annualPayment: Number(value.annualPayment || 0), fullPayment: Number(value.fullPayment || 0), discount: Number(value.discount || 0),
        vatPercentage: Number(value.vatPercentage || 0), vatAmount: Number(value.vatAmount || 0), agreementStatus: value.status,
        isActive: value.isActive, installationJobId: null, previousAgreementId: value.previousAgreementId ? Number(value.previousAgreementId) : null,
        note: value.note.trim() || null, statusReason: value.statusReason.trim() || null,
      });
      setShowCreate(false);
    } finally { setSaving(false); }
  };
  const input = (key: keyof typeof value, label: string, type = 'text') => <FormField label={label} htmlFor={`agreement-${key}`} error={errors[key]}><input id={`agreement-${key}`} type={type} step={type === 'number' ? '0.1' : undefined} value={String(value[key])} onChange={(event) => set(key, event.target.value)} className={fieldClass(!!errors[key])} /></FormField>;

  return <Modal open={!!machine} onClose={onClose} title="Machine agreements" description={machine ? `${machine.machineReferenceNumber} · ${machine.modelName} · ${machine.serialNumber}` : undefined} widthClass="max-w-4xl" footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Close</Button>{!showCreate && <Button icon={<FilePlus2Icon className="h-4 w-4" />} onClick={() => setShowCreate(true)}>Create new agreement</Button>}{showCreate && <Button loading={saving} onClick={() => void submit()}>Save agreement</Button>}</div>}>
    {loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted"><LoaderCircleIcon className="h-5 w-5 animate-spin" />Loading agreements…</div> : <div className="space-y-6">
      {showCreate && <section className="rounded-xl border border-brand-200 bg-brand-50/40 p-5"><div className="mb-4"><h3 className="font-semibold text-ink">New agreement</h3><p className="mt-1 text-xs text-ink-muted">The latest agreement is selected as the previous agreement automatically.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField label="Agreement type" htmlFor="agreement-type"><select id="agreement-type" value={value.agreementType} onChange={(event) => set('agreementType', event.target.value as AgreementType)} className={fieldClass()}><option>FS</option><option>MA</option><option>NS</option></select></FormField>
        {input('startDate', 'Start date', 'date')}{input('endDate', 'End date', 'date')}{input('periodYears', 'Period years', 'number')}{input('visitsPerYear', 'Visits per year', 'number')}{input('annualPayment', 'Annual payment', 'number')}{input('fullPayment', 'Full payment', 'number')}{input('discount', 'Discount', 'number')}{input('vatPercentage', 'VAT %', 'number')}{input('vatAmount', 'VAT amount', 'number')}
        <FormField label="Status" htmlFor="agreement-status"><select id="agreement-status" value={value.status} onChange={(event) => set('status', event.target.value as AgreementStatus)} className={fieldClass()}><option>ACTIVE</option><option>EXPIRED</option><option>TERMINATED</option><option>CANCELLED</option></select></FormField>
        <FormField label="Previous agreement" htmlFor="previous-agreement"><select id="previous-agreement" value={value.previousAgreementId} onChange={(event) => set('previousAgreementId', event.target.value)} className={fieldClass()}><option value="">None</option>{sorted.map((agreement) => <option key={agreement.agreementId} value={agreement.agreementId}>{agreement.agreementNumber} · {agreement.agreementType}</option>)}</select></FormField>
        {input('note', 'Note')}{input('statusReason', 'Status reason')}<label className="flex items-center gap-2 self-end pb-3 text-sm text-ink"><input type="checkbox" checked={value.isActive} onChange={(event) => set('isActive', event.target.checked)} />Active agreement</label>
      </div></section>}
      <section><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-ink">Agreement history</h3><span className="text-xs text-ink-muted">{agreements.length} agreement{agreements.length === 1 ? '' : 's'}</span></div>
        {!agreements.length ? <div className="rounded-xl border border-dashed border-line py-14 text-center"><CalendarDaysIcon className="mx-auto h-8 w-8 text-ink-subtle" /><p className="mt-3 text-sm font-medium">No agreements recorded</p><p className="mt-1 text-xs text-ink-muted">Create the first agreement for this machine.</p></div> : <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-canvas text-xs text-ink-muted"><tr><th className="px-4 py-3">Agreement</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Visits</th><th className="px-4 py-3">Payments</th><th className="px-4 py-3">Previous</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-line">{sorted.map((agreement) => <tr key={agreement.agreementId}><td className="px-4 py-3"><p className="font-mono font-medium">{agreement.agreementNumber}</p><p className="mt-1 text-xs text-ink-muted">{agreement.agreementType} · {agreement.agreementPeriodYears} years</p></td><td className="whitespace-nowrap px-4 py-3"><p>{agreement.agreementStartDate}</p><p className="text-xs text-ink-muted">to {agreement.agreementEndDate}</p></td><td className="px-4 py-3">{agreement.visitsPerYear}/year</td><td className="px-4 py-3"><p>Annual {money(agreement.annualPayment)}</p><p className="text-xs text-ink-muted">Full {money(agreement.fullPayment)}</p></td><td className="px-4 py-3 font-mono text-xs">{agreement.previousAgreementNumber ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={agreement.agreementStatus === 'ACTIVE' && agreement.isActive ? 'success' : 'neutral'} label={agreement.agreementStatus} /></td></tr>)}</tbody></table></div>}
      </section>
    </div>}
  </Modal>;
}

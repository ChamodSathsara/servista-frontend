'use client';

import { PrinterIcon } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import type { MachineResponse } from '../../apis/machines';
import type { TechnicianResponse } from '../../apis/technicians';

interface Props { open: boolean; technician: TechnicianResponse | null; machines: MachineResponse[]; loading: boolean; onClose: () => void }

const attention = (status: MachineResponse['currentStatus']) => status === 'OUT_OF_SERVICE' || status === 'RETURNED' || status === 'REMOVED';

export function TechnicianMachinesDialog({ open, technician, machines, loading, onClose }: Props) {
  return <Modal open={open && !!technician} onClose={onClose} title="Main technician machines" description={technician ? `${technician.user.userName} · ${technician.techCode} · ${machines.length} machines` : undefined} widthClass="max-w-5xl" footer={<div className="flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>}>
    {loading ? <p className="py-16 text-center text-sm text-ink-muted">Loading machines…</p> : machines.length === 0 ? <div className="flex flex-col items-center py-14 text-center"><PrinterIcon className="h-9 w-9 text-ink-subtle"/><p className="mt-3 text-sm font-medium text-ink">No machines assigned</p><p className="mt-1 text-sm text-ink-muted">This technician is not currently assigned as a main technician.</p></div> :
      <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-canvas text-xs text-ink-muted"><tr><th className="px-4 py-3">Q number</th><th className="px-4 py-3">Machine</th><th className="px-4 py-3">Site</th><th className="px-4 py-3">Company / division</th><th className="px-4 py-3">Agreement</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-line">{machines.map(machine => <tr key={machine.machineId}><td className="px-4 py-3 font-mono font-medium">{machine.machineReferenceNumber}</td><td className="px-4 py-3"><p className="font-medium text-ink">{machine.modelNumber} · {machine.modelName}</p><p className="font-mono text-xs text-ink-subtle">{machine.serialNumber}</p></td><td className="px-4 py-3 text-ink-muted">{machine.siteName || '—'}</td><td className="px-4 py-3 text-ink-muted">{machine.company} · {machine.division}</td><td className="px-4 py-3">{machine.agreementType ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={attention(machine.currentStatus)?'danger':'success'} label={machine.currentStatus.replaceAll('_',' ')} /></td></tr>)}</tbody></table></div>}
  </Modal>;
}

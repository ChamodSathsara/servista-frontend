'use client';

import { useMemo, useState } from 'react';
import { MailIcon, MapPinIcon, PencilIcon, PhoneIcon, PrinterIcon, UserIcon, XIcon } from 'lucide-react';
import { Drawer } from '../ui/Drawer';
import { StatusBadge } from '../ui/StatusBadge';
import { SegmentedControl } from '../ui/SegmentedControl';
import { salesmen } from '../../data/salesmen';
import type { Customer } from '../../types/customer';
import type { MachineResponse } from '../../apis/machines';

interface CustomerMachinesDrawerProps {
  customer: Customer | null;
  machines: MachineResponse[];
  loading: boolean;
  onEdit: () => void;
  onClose: () => void;
}

type MachineFilter = 'all' | 'attention';

export function CustomerMachinesDrawer({ customer, machines: customerMachines, loading, onEdit, onClose }: CustomerMachinesDrawerProps) {
  const [filter, setFilter] = useState<MachineFilter>('all');
  const [agreement, setAgreement] = useState('all');
  const [company, setCompany] = useState('all');
  const [division, setDivision] = useState('all');
  const [area, setArea] = useState('all');

  const needsAttention = (status: MachineResponse['currentStatus']) =>
    status === 'OUT_OF_SERVICE' || status === 'RETURNED' || status === 'REMOVED';
  const attentionCount = customerMachines.filter((m) => needsAttention(m.currentStatus)).length;
  const agreementOf = (machine: MachineResponse) => machine.agreementType ?? (machine.currentStatus === 'ACTIVE_FS' ? 'FS' : machine.currentStatus === 'ACTIVE_MA' ? 'MA' : 'NS');
  const companies = useMemo(() => [...new Set(customerMachines.map(m => m.company))].sort(), [customerMachines]);
  const divisions = useMemo(() => [...new Set(customerMachines.map(m => m.division))].sort(), [customerMachines]);
  const areas = useMemo(() => [...new Set(customerMachines.map(m => m.area).filter(Boolean))].sort(), [customerMachines]);
  const visible = customerMachines.filter((m) =>
    (filter === 'all' || needsAttention(m.currentStatus)) &&
    (agreement === 'all' || agreementOf(m) === agreement) &&
    (company === 'all' || m.company === company) &&
    (division === 'all' || m.division === division) &&
    (area === 'all' || m.area === area));
  const hasMachineFilters = agreement !== 'all' || company !== 'all' || division !== 'all' || area !== 'all';
  const salesman = customer ? salesmen.find((s) => s.salesmanId === customer.salesmanId) : undefined;

  return (
    <Drawer open={!!customer} onClose={onClose} labelledBy="customer-drawer-title">
      {customer &&
      <div>
          <header className="border-b border-line px-6 pb-6 pt-6 pr-16">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span className="font-mono">#{customer.customerId}</span>
              {customer.sageCode && <span>· Sage {customer.sageCode}</span>}
              <StatusBadge tone={customer.isActive ? 'success' : 'neutral'} label={customer.isActive ? 'Active' : 'Inactive'} />
            </div>
            <h2 id="customer-drawer-title" className="mt-2 text-xl font-semibold tracking-tight text-ink">
              {customer.customerName}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Grade {customer.grade} · {customer.type} · {customer.segment}
            </p>
            <button type="button" onClick={onEdit} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm hover:border-brand-300 hover:text-brand-700">
              <PencilIcon className="h-4 w-4" aria-hidden="true" /> Edit customer
            </button>

            <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="flex gap-2.5">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="sr-only">Address</dt>
                  <dd className="text-ink">{[customer.addressLine1, customer.addressLine2, customer.addressLine3].filter(Boolean).join(', ') || '—'}</dd>
                </div>
              </div>
              <div className="flex gap-2.5">
                <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="sr-only">Primary contact</dt>
                  <dd className="text-ink">{customer.primaryContact?.contactName ?? '—'}</dd>
                  {customer.primaryContact && <dd className="text-xs text-ink-muted">{customer.primaryContact.designation} · {customer.primaryContact.mobileNumber}</dd>}
                </div>
              </div>
              <div className="flex gap-2.5">
                <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="sr-only">Telephone</dt>
                  <dd className="text-ink">{customer.headOfficeTel || '—'}</dd>
                </div>
              </div>
              <div className="flex gap-2.5">
                <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="sr-only">Email</dt>
                  <dd className="truncate text-ink">{customer.headOfficeEmail || '—'}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 text-sm">
              <div>
                <span className="text-ink-subtle">Salesman </span>
                <span className="font-medium text-ink">{salesman ? `${salesman.salesmanName} (${salesman.salesmanCode})` : '—'}</span>
              </div>
              <div>
                <span className="text-ink-subtle">Serviced by </span>
                <span className="font-medium text-ink">{customer.companies.join(', ')}</span>
              </div>
            </div>

            {customerMachines.length > 0 && <div className="mt-4 rounded-xl border border-line bg-canvas/60 p-3">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <select aria-label="Filter by agreement" value={agreement} onChange={e => setAgreement(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-2.5 text-sm"><option value="all">All agreements</option><option value="FS">FS</option><option value="MA">MA</option><option value="NS">NS</option></select>
                <select aria-label="Filter by company" value={company} onChange={e => setCompany(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-2.5 text-sm"><option value="all">All companies</option>{companies.map(x => <option key={x}>{x}</option>)}</select>
                <select aria-label="Filter by division" value={division} onChange={e => setDivision(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-2.5 text-sm"><option value="all">All divisions</option>{divisions.map(x => <option key={x}>{x}</option>)}</select>
                <select aria-label="Filter by area" value={area} onChange={e => setArea(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-2.5 text-sm"><option value="all">All areas</option>{areas.map(x => <option key={x}>{x}</option>)}</select>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-ink-muted"><span>Showing {visible.length} of {customerMachines.length} machines</span>{hasMachineFilters && <button type="button" onClick={() => { setAgreement('all'); setCompany('all'); setDivision('all'); setArea('all'); }} className="inline-flex items-center gap-1 font-medium text-brand-700"><XIcon className="h-3.5 w-3.5" />Clear filters</button>}</div>
            </div>}
          </header>

          <section className="px-6 py-6" aria-labelledby="machines-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 id="machines-heading" className="text-base font-semibold text-ink">
                  Machines <span className="font-normal text-ink-subtle">({customerMachines.length})</span>
                </h3>
                {customerMachines.length > 0 &&
              <p className="mt-0.5 text-sm text-ink-muted">
                    {attentionCount === 0 ? 'All machines are running normally.' : `${attentionCount} need${attentionCount === 1 ? 's' : ''} attention.`}
                  </p>
              }
              </div>
              {customerMachines.length > 0 &&
            <SegmentedControl
              compact
              ariaLabel="Filter machines"
              value={filter}
              onChange={setFilter}
              options={[
              { value: 'all', label: 'All', count: customerMachines.length },
              { value: 'attention', label: 'Needs attention', count: attentionCount }]
              } />

            }
            </div>

            {loading ?
          <div className="mt-6 rounded-xl border border-line px-6 py-12 text-center text-sm text-ink-muted">Loading machines…</div> :
            customerMachines.length === 0 ?
          <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
                <PrinterIcon className="h-8 w-8 text-ink-subtle" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-ink">No machines registered yet</p>
                <p className="mt-1 max-w-xs text-sm text-ink-muted">Machines sold or installed for this customer will appear here.</p>
              </div> :
          visible.length === 0 ?
          <p className="mt-6 rounded-xl bg-canvas px-4 py-8 text-center text-sm text-ink-muted">No machines match the selected filters.</p> :

          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-canvas text-xs text-ink-muted">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">Machine</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Site</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Q number</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Company</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Agreement</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {visible.map((m) =>
                <tr key={m.machineId}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-ink">{m.modelNumber} · {m.modelName}</p>
                          <p className="font-mono text-xs text-ink-subtle">{m.serialNumber}</p>
                        </td>
                        <td className="px-4 py-3 text-ink-muted">{m.siteName}</td>
                        <td className="px-4 py-3">
                          <p className="font-mono text-ink">{m.machineReferenceNumber}</p>
                        </td>
                        <td className="px-4 py-3 text-ink-muted">{m.company} · {m.division}</td>
                        <td className="px-4 py-3 font-medium text-ink">{agreementOf(m)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={needsAttention(m.currentStatus) ? 'danger' : 'success'} label={m.currentStatus.replaceAll('_', ' ')} />
                        </td>
                      </tr>
                )}
                  </tbody>
                </table>
              </div>
          }
          </section>
        </div>
      }
    </Drawer>);

}

'use client';

import { useMemo, useState } from 'react';
import { CheckIcon, SearchIcon } from 'lucide-react';
import type { TechnicianResponse } from '../../apis/technicians';
import { FormField } from '../ui/FormField';
import { fieldClass } from '../../utils/styles';

interface Props {
  id: string;
  label: string;
  technicians: TechnicianResponse[];
  value: string;
  onChange: (value: string) => void;
}

export function TechnicianSelect({ id, label, technicians, value, onChange }: Props) {
  const selected = technicians.find((technician) => String(technician.technicianId) === value);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase().replaceAll(' ', '').replaceAll('-', '');
    return technicians
      .filter((technician) => technician.user.isActive)
      .filter((technician) => !search || [technician.techCode, technician.user.userName, technician.user.mobileNumber]
        .some((field) => field.toLowerCase().replaceAll(' ', '').replaceAll('-', '').includes(search)))
      .sort((a, b) => a.techCode.localeCompare(b.techCode, undefined, { numeric: true }))
      .slice(0, 30);
  }, [query, technicians]);

  return <FormField label={label} htmlFor={id} required>
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
      <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-options`} aria-autocomplete="list" autoComplete="off"
        value={open ? query : selected ? `${selected.techCode} · ${selected.user.userName}` : ''}
        placeholder="Search by tech code or name"
        onFocus={() => { setQuery(''); setOpen(true); }}
        onBlur={() => setOpen(false)}
        onChange={(event) => { setQuery(event.target.value); onChange(''); setOpen(true); }}
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
        className={`${fieldClass()} pl-9`} />
      {open && <div id={`${id}-options`} role="listbox" className="absolute z-40 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-xl">
        {filtered.map((technician) => <button key={technician.technicianId} type="button" role="option" aria-selected={String(technician.technicianId) === value}
          onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(String(technician.technicianId)); setQuery(''); setOpen(false); }}
          className="flex w-full items-start gap-2 rounded-md px-3 py-2 text-left hover:bg-brand-50">
          <CheckIcon className={`mt-0.5 h-4 w-4 shrink-0 text-brand-600 ${String(technician.technicianId) === value ? 'opacity-100' : 'opacity-0'}`} />
          <span className="min-w-0"><span className="block font-mono text-sm font-semibold text-brand-800">{technician.techCode}</span><span className="block truncate text-sm text-ink">{technician.user.userName}</span><span className="block text-xs text-ink-subtle">{technician.user.mobileNumber} · {technician.user.area}</span></span>
        </button>)}
        {!filtered.length && <p className="px-3 py-4 text-sm text-ink-muted">No technician matches “{query.trim()}”.</p>}
      </div>}
    </div>
  </FormField>;
}

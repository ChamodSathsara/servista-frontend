'use client';

import { useMemo, useState } from 'react';
import { CheckIcon, SearchIcon } from 'lucide-react';
import type { MachineResponse } from '../../apis/machines';
import { FormField } from '../ui/FormField';
import { fieldClass } from '../../utils/styles';

interface Props {
  id: string;
  machines: MachineResponse[];
  value: string;
  onChange: (value: string) => void;
}

const searchable = (value: string | number | null | undefined) =>
  String(value ?? '').toLowerCase().replaceAll(' ', '').replaceAll('-', '');

export function MachineSelect({ id, machines, value, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const selected = machines.find((machine) => String(machine.machineId) === value);
  const filtered = useMemo(() => {
    const search = searchable(query.trim());
    return machines
      .filter((machine) => machine.customerSiteId != null)
      .filter((machine) => !search || [
        machine.machineReferenceNumber,
        machine.serialNumber,
        machine.siteName,
        machine.modelNumber,
        machine.contactName,
        machine.mobileNumber,
      ].some((field) => searchable(field).includes(search)))
      .sort((a, b) => a.machineReferenceNumber.localeCompare(
        b.machineReferenceNumber,
        undefined,
        { numeric: true },
      ))
      .slice(0, 40);
  }, [machines, query]);

  return (
    <FormField label="Machine / customer" htmlFor={id} required>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-autocomplete="list"
          autoComplete="off"
          value={open
            ? query
            : selected
              ? `${selected.machineReferenceNumber} · ${selected.siteName ?? 'No customer site'}`
              : ''}
          placeholder="Search Q number, serial, model or customer"
          onFocus={() => {
            setQuery('');
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            setQuery(event.target.value);
            onChange('');
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
          className={`${fieldClass()} pl-9`}
        />
        {open && (
          <div
            id={`${id}-options`}
            role="listbox"
            className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-xl"
          >
            {filtered.map((machine) => (
              <button
                key={machine.machineId}
                type="button"
                role="option"
                aria-selected={String(machine.machineId) === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(String(machine.machineId));
                  setQuery('');
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2 rounded-md px-3 py-2 text-left hover:bg-brand-50"
              >
                <CheckIcon className={`mt-0.5 h-4 w-4 shrink-0 text-brand-600 ${
                  String(machine.machineId) === value ? 'opacity-100' : 'opacity-0'
                }`} />
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-semibold text-brand-800">
                    {machine.machineReferenceNumber}
                  </span>
                  <span className="block truncate text-sm text-ink">
                    {machine.siteName ?? 'No customer site'}
                  </span>
                  <span className="block truncate text-xs text-ink-subtle">
                    {machine.serialNumber} · {machine.modelNumber}
                  </span>
                </span>
              </button>
            ))}
            {!filtered.length && (
              <p className="px-3 py-4 text-sm text-ink-muted">
                No machine or customer matches “{query.trim()}”.
              </p>
            )}
          </div>
        )}
      </div>
    </FormField>
  );
}

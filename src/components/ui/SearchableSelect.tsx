'use client';

import { useMemo, useState } from 'react';
import { CheckIcon, SearchIcon } from 'lucide-react';
import { fieldClass } from '../../utils/styles';

export interface SearchableSelectOption {
  value: string | number;
  label: string;
  searchText?: string;
}

interface Props {
  id: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
}

const normalize = (value: string) => value.toLocaleLowerCase().replace(/[\s_-]+/g, '');

export function SearchableSelect({ id, value, options, onChange, placeholder = 'Select', searchPlaceholder = 'Search…', disabled }: Props) {
  const selected = options.find((option) => String(option.value) === value);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => {
    const search = normalize(query.trim());
    return options
      .filter((option) => !search || normalize(`${option.label} ${option.searchText ?? ''}`).includes(search))
      .slice(0, 50);
  }, [options, query]);

  return <div className="relative">
    <SearchIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
    <input
      id={id}
      role="combobox"
      aria-expanded={open}
      aria-controls={`${id}-options`}
      aria-autocomplete="list"
      autoComplete="off"
      disabled={disabled}
      value={open ? query : selected?.label ?? ''}
      placeholder={open ? searchPlaceholder : placeholder}
      onFocus={() => { setQuery(''); setOpen(true); }}
      onBlur={() => setOpen(false)}
      onChange={(event) => { setQuery(event.target.value); onChange(''); setOpen(true); }}
      onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
      className={`${fieldClass()} pl-9`}
    />
    {open && !disabled && <div id={`${id}-options`} role="listbox" className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-xl">
      {value && <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(''); setQuery(''); setOpen(false); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-ink-muted hover:bg-canvas">Clear selection</button>}
      {filtered.map((option) => <button
        key={String(option.value)}
        type="button"
        role="option"
        aria-selected={String(option.value) === value}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => { onChange(String(option.value)); setQuery(''); setOpen(false); }}
        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-brand-50"
      >
        <CheckIcon className={`h-4 w-4 shrink-0 text-brand-600 ${String(option.value) === value ? 'opacity-100' : 'opacity-0'}`} />
        <span className="min-w-0 truncate">{option.label}</span>
      </button>)}
      {!filtered.length && <p className="px-3 py-4 text-sm text-ink-muted">No matches for “{query.trim()}”.</p>}
    </div>}
  </div>;
}

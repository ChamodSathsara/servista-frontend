'use client';

import { useState } from 'react';
import { CheckIcon } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { fieldClass } from '../../utils/styles';
import type { TechnicianArea, TechnicianCompany, TechnicianDivision, TechnicianResponse, TechnicianRole, UpdateTechnicianRequest } from '../../apis/technicians';

type Values = Omit<UpdateTechnicianRequest, 'updatedBy'>;
type Errors = Partial<Record<keyof Values, string>>;
const divisionOptions: TechnicianDivision[] = ['OUTRIGHT', 'RENTAL', 'WORKSHOP', 'AC', 'PRODUCTION', 'ELECTRONIC'];

interface Props { open: boolean; technician: TechnicianResponse | null; onClose: () => void; onSave: (values: Values) => Promise<void> }

export function EditTechOfficerDialog({ open, technician, onClose, onSave }: Props) {
  const [values, setValues] = useState<Values | null>(() => technician ? ({
    userName: technician.user.userName, mobileNumber: technician.user.mobileNumber ?? '', email: technician.user.email,
    password: '', isActive: technician.user.isActive, division: technician.user.division,
    divisions: technician.divisions, area: technician.user.area, cities: technician.cities ?? '',
    companies: technician.companies, techCode: technician.techCode, technicianRole: technician.technicianRole,
  }) : null);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => { setValues(current => current ? { ...current, [key]: value } : current); setErrors(current => ({ ...current, [key]: undefined })); };
  const toggleDivision = (item: TechnicianDivision) => { if (!values) return; const next = values.divisions.includes(item) ? values.divisions.filter(x => x !== item) : [...values.divisions, item]; if (!next.length) return; set('divisions', next); if (!next.includes(values.division)) set('division', next[0]); };
  const submit = async () => {
    if (!values) return;
    const next: Errors = {};
    if (!values.userName.trim()) next.userName = 'Full name is required';
    if (!values.mobileNumber.trim()) next.mobileNumber = 'Mobile number is required';
    if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = 'Enter a valid email address';
    if (values.password && values.password.length < 8) next.password = 'Use at least 8 characters or leave blank';
    if (!values.techCode.trim()) next.techCode = 'Tech code is required';
    if (!values.divisions.length) next.divisions = 'Select at least one division';
    if (!values.companies.length) next.companies = 'Select at least one company';
    setErrors(next); if (Object.keys(next).length) return;
    setSubmitting(true);
    try { await onSave({ ...values, userName: values.userName.trim(), mobileNumber: values.mobileNumber.trim(), email: values.email.trim(), techCode: values.techCode.trim(), password: values.password?.trim() || null }); }
    catch { /* Parent shows the API error. */ } finally { setSubmitting(false); }
  };
  const input = (key: 'userName'|'mobileNumber'|'email'|'password'|'techCode', label: string, type='text', required=true) => <FormField label={label} htmlFor={`edit-tech-${key}`} required={required} error={errors[key]} hint={key === 'password' ? 'Leave blank to keep the current password.' : undefined}><input id={`edit-tech-${key}`} type={type} value={values?.[key] ?? ''} onChange={e => set(key, e.target.value)} className={fieldClass(!!errors[key])} /></FormField>;
  return <Modal open={open && !!technician} onClose={() => !submitting && onClose()} title="Edit technician" description="Update the user account, coverage and technician assignments." widthClass="max-w-2xl" footer={<div className="flex justify-end gap-3"><Button variant="ghost" disabled={submitting} onClick={onClose}>Cancel</Button><Button loading={submitting} onClick={() => void submit()}>Save changes</Button></div>}>
    {values && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {input('userName','Full name')}{input('techCode','Tech code')}{input('mobileNumber','Mobile number','tel')}{input('email','Email','email')}{input('password','New password','password',false)}
      <FormField label="Technician role" htmlFor="edit-tech-role" required><select id="edit-tech-role" value={values.technicianRole} onChange={e => set('technicianRole', e.target.value as TechnicianRole)} className={fieldClass()}><option value="TECHNICIAN">TECHNICIAN</option><option value="TEAM_LEADER">TEAM LEADER</option><option value="WORKSHOP_TECHNICIAN">WORKSHOP TECHNICIAN</option></select></FormField>
      <FormField label="Area" htmlFor="edit-tech-area" required><select id="edit-tech-area" value={values.area} onChange={e => set('area', e.target.value as TechnicianArea)} className={fieldClass()}><option>COLOMBO</option><option>SUBURB</option><option>OUTSTATION</option></select></FormField>
      <FormField label="Primary division" htmlFor="edit-tech-primary-division" required><select id="edit-tech-primary-division" value={values.division} onChange={e => set('division', e.target.value as TechnicianDivision)} className={fieldClass()}>{values.divisions.map(x => <option key={x}>{x}</option>)}</select></FormField>
      <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">Divisions *</legend><div className="flex flex-wrap gap-2">{divisionOptions.map(item => { const selected=values.divisions.includes(item); return <button key={item} type="button" onClick={() => toggleDivision(item)} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm ${selected?'border-brand-500 bg-brand-50 font-medium text-brand-700':'border-line text-ink-muted'}`}>{selected&&<CheckIcon className="h-3.5 w-3.5"/>}{item}</button>; })}</div>{errors.divisions&&<p className="mt-1 text-xs text-danger-700">{errors.divisions}</p>}</fieldset>
      <FormField label="Cities / coverage" htmlFor="edit-tech-cities" className="sm:col-span-2"><textarea id="edit-tech-cities" rows={3} value={values.cities} onChange={e => set('cities', e.target.value)} className={`${fieldClass()} py-2`} /></FormField>
      <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">Companies *</legend><div className="flex gap-2">{(['GESTETNER','FINTECH'] as TechnicianCompany[]).map(item => { const selected=values.companies.includes(item); return <button key={item} type="button" onClick={() => set('companies',selected?values.companies.filter(x=>x!==item):[...values.companies,item])} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm ${selected?'border-brand-500 bg-brand-50 font-medium text-brand-700':'border-line text-ink-muted'}`}>{selected&&<CheckIcon className="h-3.5 w-3.5"/>}{item}</button>; })}</div>{errors.companies&&<p className="mt-1 text-xs text-danger-700">{errors.companies}</p>}</fieldset>
      <label className="sm:col-span-2 flex items-center justify-between rounded-lg border border-line px-4 py-3"><span className="text-sm font-medium">Active technician</span><input type="checkbox" checked={values.isActive} onChange={e => set('isActive', e.target.checked)} /></label>
    </div>}
  </Modal>;
}

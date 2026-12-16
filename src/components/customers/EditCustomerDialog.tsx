'use client';

import { useState } from 'react';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { fieldClass } from '../../utils/styles';
import type { ApiCustomerGrade, ApiCustomerSegment, ApiCustomerType, UpdateCustomerRequest } from '../../apis/customers';
import type { Customer } from '../../types/customer';

const grades: ApiCustomerGrade[] = ['STRONG', 'GOOD', 'WEAK', 'UNKNOWN'];
const types: ApiCustomerType[] = ['DEALER', 'CREDIT_CUSTOMER', 'INTERNAL_CUSTOMER', 'EXISTING_CUSTOMER'];
const segments: ApiCustomerSegment[] = ['AIRLINE_TRAVEL_TOUR','ARMED_FORCES','BANK_GOV','BANK_PRIVATE','CONSTRUCTION','CORPORATE','DEALER','DEPARTMENTS','EDUCATION_GOV','EDUCATION_PRIVATE','EMBASSIES','FINANCIAL_INSTITUTE','GOVERNMENT','GOVERNMENT_BANKS','HEALTH','INDIVIDUAL','MANUFACTURING_DISTRIBUTION','MEDIA','MINISTRIES','NGO','OTHERS','PRIVATE','PRIVATE_BANKS','SHIPPING_FREIGHT_FORWARDING','SME','TELECOMMUNICATION'];

type FormValues = Omit<UpdateCustomerRequest, 'updatedBy'>;

interface Props {
  open: boolean;
  customer: Customer | null;
  onClose: () => void;
  onSave: (values: FormValues) => Promise<void>;
}

export function EditCustomerDialog({ open, customer, onClose, onSave }: Props) {
  const [values, setValues] = useState<FormValues | null>(() => customer ? ({
    sageCode: customer.sageCode || undefined,
    customerName: customer.customerName,
    addressLine1: customer.addressLine1 || undefined,
    addressLine2: customer.addressLine2 || undefined,
    addressLine3: customer.addressLine3 || undefined,
    headOfficeTelNumber: customer.headOfficeTel || undefined,
    headOfficeEmail: customer.headOfficeEmail || undefined,
    isActive: customer.isActive,
    isDealer: customer.isDealer ?? false,
    customerGrade: customer.grade as ApiCustomerGrade,
    customerType: customer.type as ApiCustomerType,
    customerSegment: customer.segment as ApiCustomerSegment,
  }) : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => current ? { ...current, [key]: value } : current);

  const submit = async () => {
    if (!values?.customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...values,
        sageCode: values.sageCode?.trim() || undefined,
        customerName: values.customerName.trim(),
        addressLine1: values.addressLine1?.trim() || undefined,
        addressLine2: values.addressLine2?.trim() || undefined,
        addressLine3: values.addressLine3?.trim() || undefined,
        headOfficeTelNumber: values.headOfficeTelNumber?.trim() || undefined,
        headOfficeEmail: values.headOfficeEmail?.trim() || undefined,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Customer update failed.');
    } finally {
      setSaving(false);
    }
  };

  return <Modal open={open && !!customer} onClose={() => !saving && onClose()} title="Edit customer" description="Update the selected customer's main details." widthClass="max-w-3xl" footer={<div className="flex justify-end gap-3"><Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button><Button loading={saving} onClick={() => void submit()}>Save changes</Button></div>}>
    {values && <div className="grid gap-4 sm:grid-cols-2">
      {error && <p className="sm:col-span-2 rounded-lg bg-danger-50 p-3 text-sm text-danger-700">{error}</p>}
      <FormField label="Customer name" htmlFor="edit-customer-name" required error={!values.customerName.trim() && error ? 'Customer name is required.' : undefined}><input id="edit-customer-name" value={values.customerName} maxLength={200} onChange={(e) => set('customerName', e.target.value)} className={fieldClass(!values.customerName.trim() && !!error)} autoFocus /></FormField>
      <FormField label="Sage code" htmlFor="edit-customer-sage"><input id="edit-customer-sage" value={values.sageCode ?? ''} maxLength={30} onChange={(e) => set('sageCode', e.target.value)} className={fieldClass()} /></FormField>
      <FormField label="Grade" htmlFor="edit-customer-grade" required><select id="edit-customer-grade" value={values.customerGrade} onChange={(e) => set('customerGrade', e.target.value as ApiCustomerGrade)} className={fieldClass()}>{grades.map(x => <option key={x}>{x}</option>)}</select></FormField>
      <FormField label="Customer type" htmlFor="edit-customer-type" required><select id="edit-customer-type" value={values.customerType} onChange={(e) => set('customerType', e.target.value as ApiCustomerType)} className={fieldClass()}>{types.map(x => <option key={x} value={x}>{x.replaceAll('_', ' ')}</option>)}</select></FormField>
      <FormField label="Segment" htmlFor="edit-customer-segment" required className="sm:col-span-2"><select id="edit-customer-segment" value={values.customerSegment} onChange={(e) => set('customerSegment', e.target.value as ApiCustomerSegment)} className={fieldClass()}>{segments.map(x => <option key={x} value={x}>{x.replaceAll('_', ' ')}</option>)}</select></FormField>
      <FormField label="Head office telephone" htmlFor="edit-customer-tel"><input id="edit-customer-tel" value={values.headOfficeTelNumber ?? ''} maxLength={30} onChange={(e) => set('headOfficeTelNumber', e.target.value)} className={fieldClass()} /></FormField>
      <FormField label="Head office email" htmlFor="edit-customer-email"><input id="edit-customer-email" type="email" value={values.headOfficeEmail ?? ''} maxLength={150} onChange={(e) => set('headOfficeEmail', e.target.value)} className={fieldClass()} /></FormField>
      <FormField label="Address line 1" htmlFor="edit-customer-address-1" className="sm:col-span-2"><input id="edit-customer-address-1" value={values.addressLine1 ?? ''} maxLength={150} onChange={(e) => set('addressLine1', e.target.value)} className={fieldClass()} /></FormField>
      <FormField label="Address line 2" htmlFor="edit-customer-address-2"><input id="edit-customer-address-2" value={values.addressLine2 ?? ''} maxLength={150} onChange={(e) => set('addressLine2', e.target.value)} className={fieldClass()} /></FormField>
      <FormField label="Address line 3" htmlFor="edit-customer-address-3"><input id="edit-customer-address-3" value={values.addressLine3 ?? ''} maxLength={150} onChange={(e) => set('addressLine3', e.target.value)} className={fieldClass()} /></FormField>
      <label className="sm:col-span-2 flex items-center justify-between rounded-lg border border-line px-4 py-3"><span className="text-sm font-medium text-ink">Active customer</span><input type="checkbox" checked={values.isActive} onChange={(e) => set('isActive', e.target.checked)} /></label>
      <label className="sm:col-span-2 flex items-center justify-between rounded-lg border border-line px-4 py-3"><span><span className="block text-sm font-medium text-ink">Dealer customer</span><span className="block text-xs text-ink-muted">This customer can be identified as a dealer.</span></span><input type="checkbox" checked={values.isDealer} onChange={(e) => set('isDealer', e.target.checked)} /></label>
    </div>}
  </Modal>;
}

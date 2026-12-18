'use client';

import { useState } from 'react';
import { ArrowLeftIcon, DownloadIcon, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { downloadServiceScheduleReport, getServiceScheduleReport, type ReportCompany, type ServiceScheduleReportResponse } from '../apis/reports';

const currentMonth = () => new Date().toISOString().slice(0, 7);

export function ServiceScheduleReport({ onBack }: { onBack: () => void }) {
  const [company, setCompany] = useState<ReportCompany>('GESTETNER');
  const [techCode, setTechCode] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [result, setResult] = useState<ServiceScheduleReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = async () => {
    if (!techCode.trim() || !month) return toast.error('Tech code and month are required.');
    setLoading(true);
    try { setResult(await getServiceScheduleReport(company, techCode, month)); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to load the report.'); }
    finally { setLoading(false); }
  };

  const download = async () => {
    if (!techCode.trim() || !month) return toast.error('Tech code and month are required.');
    setDownloading(true);
    try { await downloadServiceScheduleReport(company, techCode, month); toast.success('Service schedule PDF downloaded.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Download failed.'); }
    finally { setDownloading(false); }
  };

  return <div className="mx-auto max-w-7xl">
    <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-brand-700"><ArrowLeftIcon className="h-4 w-4" />All reports</button>
    <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div><h1 className="text-2xl font-semibold text-ink">Service Schedule Report</h1><p className="mt-1 text-sm text-ink-muted">Monthly service visits allocated to a technician.</p></div>
      <button type="button" onClick={() => void download()} disabled={downloading} className="flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-50"><DownloadIcon className="h-4 w-4" />{downloading ? 'Preparing…' : 'Download PDF'}</button>
    </div>
    <div className="mt-6 grid gap-4 rounded-xl border border-line bg-white p-5 shadow-sm md:grid-cols-4">
      <Field label="Company"><select className="control" value={company} onChange={(e) => setCompany(e.target.value as ReportCompany)}><option value="GESTETNER">Gestetner</option><option value="FINTECH">Fintech</option></select></Field>
      <Field label="Tech code"><input className="control" value={techCode} onChange={(e) => setTechCode(e.target.value)} placeholder="e.g. 8033" /></Field>
      <Field label="Month"><input className="control" type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
      <div className="flex items-end"><button type="button" onClick={() => void load()} disabled={loading} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-50"><SearchIcon className="h-4 w-4" />{loading ? 'Loading…' : 'Load report'}</button></div>
    </div>
    <div className="mt-5 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      {result ? <><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4"><div><p className="font-semibold text-ink">{result.technicianName} · {result.technicianCode}</p><p className="mt-1 text-xs text-ink-muted">{result.company} · {result.month}</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">{result.totalVisits} visits</span></div>
        {result.visits.length ? <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="border-b border-line bg-canvas text-xs uppercase text-ink-subtle"><tr>{['No.','Type','Customer','Q number','Serial','Model','Expected date','Visit'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-line">{result.visits.map((row,index) => <tr key={row.serviceScheduleId}><td className="px-4 py-3">{index + 1}</td><td className="px-4 py-3 font-semibold">{row.serviceType}</td><td className="px-4 py-3">{row.customerName || '—'}</td><td className="px-4 py-3 font-mono">{row.machineReferenceNumber}</td><td className="px-4 py-3 font-mono">{row.serialNumber}</td><td className="px-4 py-3">{row.modelNumber}</td><td className="px-4 py-3">{row.expectedVisitDate}</td><td className="px-4 py-3">{row.visitNumber}</td></tr>)}</tbody></table></div> : <p className="px-6 py-16 text-center text-sm text-ink-muted">No allocated service visits for this month.</p>}</> : <p className="px-6 py-20 text-center text-sm text-ink-muted">Select the company, tech code and month, then load the report.</p>}
    </div>
    <style jsx>{`.control{height:40px;width:100%;border:1px solid #e3e8ef;border-radius:8px;background:white;padding:0 12px;font-size:14px;outline:none}.control:focus{border-color:#1b64b5;box-shadow:0 0 0 3px rgba(27,100,181,.13)}`}</style>
  </div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label><span className="mb-1.5 block text-xs font-semibold text-ink-muted">{label}</span>{children}</label>; }

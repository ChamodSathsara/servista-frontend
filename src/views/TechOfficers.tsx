'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PlusIcon, SearchIcon, SearchXIcon, XIcon } from 'lucide-react';
import { toast } from 'sonner';
import { createTechnician, getTechnician, getTechnicians, updateTechnician, type CreateTechnicianRequest, type UpdateTechnicianRequest, type TechnicianArea, type TechnicianCompany, type TechnicianDivision, type TechnicianResponse, type TechnicianRole } from '../apis/technicians';
import { ApiError } from '../apis/http';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TechOfficersTable } from '../components/techOfficers/TechOfficersTable';
import { TechOfficerDrawer } from '../components/techOfficers/TechOfficerDrawer';
import { CreateTechOfficerDialog } from '../components/techOfficers/CreateTechOfficerDialog';
import { EditTechOfficerDialog } from '../components/techOfficers/EditTechOfficerDialog';
import { TechnicianMachinesDialog } from '../components/techOfficers/TechnicianMachinesDialog';
import { getMachinesByMainTechnician, getTechnicianMachineBase, reassignTechnicianMachineBase, type MachineResponse, type TechnicianMachineBaseItem, type TechnicianMachineBaseRole } from '../apis/machines';
import { TechnicianPerformanceDialog } from '../components/techOfficers/TechnicianPerformanceDialog';
import { ChangeMachineBaseDialog } from '../components/techOfficers/ChangeMachineBaseDialog';

type CreateValues = Omit<CreateTechnicianRequest, 'createdBy'>;
type EditValues = Omit<UpdateTechnicianRequest, 'updatedBy'>;
type StatusFilter = 'all' | 'active' | 'inactive';
type DivisionFilter = 'all' | TechnicianDivision;
type CompanyFilter = 'all' | TechnicianCompany;
type RoleFilter = 'all' | TechnicianRole;
type AreaFilter = 'all' | TechnicianArea;

export function TechOfficers() {
  const [technicians, setTechnicians] = useState<TechnicianResponse[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [division, setDivision] = useState<DivisionFilter>('all');
  const [company, setCompany] = useState<CompanyFilter>('all');
  const [role, setRole] = useState<RoleFilter>('all');
  const [area, setArea] = useState<AreaFilter>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<TechnicianResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mainMachines, setMainMachines] = useState<MachineResponse[]>([]);
  const [mainMachinesLoading, setMainMachinesLoading] = useState(false);
  const [serviceMachineCount, setServiceMachineCount] = useState(0);
  const [serviceMachinesLoading, setServiceMachinesLoading] = useState(false);
  const [machinesOpen, setMachinesOpen] = useState(false);
  const [performanceOpen, setPerformanceOpen] = useState(false);
  const [machineBaseOpen, setMachineBaseOpen] = useState(false);
  const [mainMachineBase, setMainMachineBase] = useState<TechnicianMachineBaseItem[]>([]);
  const [serviceMachineBase, setServiceMachineBase] = useState<TechnicianMachineBaseItem[]>([]);

  const loadTechnicians = useCallback(async () => {
    setLoading(true); setLoadError(null);
    try { setTechnicians(await getTechnicians()); }
    catch (error) { setLoadError(error instanceof Error ? error.message : 'Unable to load technicians.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getTechnicians().then((data) => { if (!cancelled) setTechnicians(data); })
      .catch((error: unknown) => { if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Unable to load technicians.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase().replaceAll(' ', '');
    return technicians.filter((technician) => {
      if (status === 'active' && !technician.user.isActive) return false;
      if (status === 'inactive' && technician.user.isActive) return false;
      if (division !== 'all' && !technician.divisions.includes(division)) return false;
      if (company !== 'all' && !technician.companies.includes(company)) return false;
      if (role !== 'all' && technician.technicianRole !== role) return false;
      if (area !== 'all' && technician.user.area !== area) return false;
      if (!search) return true;
      return technician.user.userName.toLowerCase().replaceAll(' ', '').includes(search)
        || technician.techCode.toLowerCase().replaceAll('-', '').includes(search.replaceAll('-', ''))
        || (technician.cities ?? '').toLowerCase().replaceAll(' ', '').includes(search)
        || technician.divisions.some((division) => division.toLowerCase().includes(search));
    });
  }, [area, company, division, query, role, status, technicians]);

  const activeCount = technicians.filter((technician) => technician.user.isActive).length;
  const currentUserId = () => {
    const raw = localStorage.getItem('currentUser') ?? sessionStorage.getItem('currentUser');
    const userId = raw ? Number((JSON.parse(raw) as { userId?: number }).userId) : 0;
    if (!userId) throw new Error('Your user session is missing. Please sign in again.');
    return userId;
  };

  const handleCreate = async (values: CreateValues) => {
    try {
      const created = await createTechnician({ ...values, createdBy: currentUserId() });
      setTechnicians((previous) => [created, ...previous]); setCreateOpen(false);
      toast.success(`${created.user.userName} created`, { description: `Technician ID ${created.technicianId}` });
    } catch (error) {
      toast.error(error instanceof ApiError || error instanceof Error ? error.message : 'Technician creation failed.');
      throw error;
    }
  };

  const openDetails = async (technician: TechnicianResponse) => {
    setSelected(null); setDetailError(null); setDetailLoading(true);
    setMainMachines([]); setMainMachinesLoading(true); setMachinesOpen(false);
    setMainMachineBase([]); setServiceMachineBase([]); setServiceMachineCount(0); setServiceMachinesLoading(true); setMachineBaseOpen(false);
    void getMachinesByMainTechnician(technician.technicianId)
      .then(setMainMachines)
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load technician machines.'))
      .finally(() => setMainMachinesLoading(false));
    void Promise.all([
      getTechnicianMachineBase(technician.technicianId, 'MAIN'),
      getTechnicianMachineBase(technician.technicianId, 'SERVICE'),
    ]).then(([main, service]) => { setMainMachineBase(main); setServiceMachineBase(service); setServiceMachineCount(service.length); })
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load technician machine bases.'))
      .finally(() => setServiceMachinesLoading(false));
    try { setSelected(await getTechnician(technician.technicianId)); }
    catch (error) { setDetailError(error instanceof Error ? error.message : 'Unable to load technician details.'); }
    finally { setDetailLoading(false); }
  };
  const changeMachineBase = async (value: { role: TechnicianMachineBaseRole; machineIds: number[]; targetTechnicianId: number; effectiveDate: string; reason: string }) => {
    if (!selected) return;
    const result = await reassignTechnicianMachineBase(selected.technicianId, {
      assignmentRole: value.role, machineIds: value.machineIds, targetTechnicianId: value.targetTechnicianId,
      effectiveDate: value.effectiveDate, performedBy: currentUserId(), reason: value.reason.trim() || null,
    });
    const [main, service, mainDetails] = await Promise.all([
      getTechnicianMachineBase(selected.technicianId, 'MAIN'),
      getTechnicianMachineBase(selected.technicianId, 'SERVICE'),
      getMachinesByMainTechnician(selected.technicianId),
    ]);
    setMainMachineBase(main); setServiceMachineBase(service); setMainMachines(mainDetails); setServiceMachineCount(service.length);
    toast.success(`${result.reassignedMachines} machines reassigned`);
  };
  const handleUpdate = async (values: EditValues) => {
    if (!selected) return;
    try {
      const updated = await updateTechnician(selected.technicianId, { ...values, updatedBy: currentUserId() });
      setSelected(updated);
      setTechnicians(current => current.map(item => item.technicianId === updated.technicianId ? updated : item));
      setEditOpen(false);
      toast.success(`${updated.user.userName} updated`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Technician update failed.');
      throw error;
    }
  };
  const closeDetails = () => { setEditOpen(false); setMachinesOpen(false); setMachineBaseOpen(false); setPerformanceOpen(false); setSelected(null); setMainMachines([]); setMainMachineBase([]); setServiceMachineBase([]); setServiceMachineCount(0); setDetailError(null); setDetailLoading(false); setMainMachinesLoading(false); setServiceMachinesLoading(false); };

  return <div className="mx-auto max-w-7xl">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-semibold tracking-tight text-ink">Tech Officers</h1>
      <p className="mt-1 text-sm text-ink-muted">{technicians.length} technicians · {activeCount} active. Select a technician to see all details.</p></div>
      <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>Create technician</Button></div>
    <div className="mt-6 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-line p-4"><div className="flex flex-col gap-3 xl:flex-row xl:items-center"><div className="flex h-10 flex-1 items-center rounded-lg border border-line focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 xl:max-w-sm">
        <SearchIcon className="ml-3 h-4 w-4 text-ink-subtle" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or tech code" aria-label="Search technicians" className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none" />
        {query && <button type="button" onClick={() => setQuery('')} className="mr-2 p-1 text-ink-subtle" aria-label="Clear search"><XIcon className="h-4 w-4" /></button>}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:flex xl:items-center">
          <select aria-label="Filter by division" value={division} onChange={(event) => setDivision(event.target.value as DivisionFilter)} className="h-10 min-w-36 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20">
            <option value="all">All divisions</option><option value="OUTRIGHT">OUTRIGHT</option><option value="RENTAL">RENTAL</option><option value="WORKSHOP">WORKSHOP</option><option value="AC">AC</option><option value="PRODUCTION">PRODUCTION</option><option value="ELECTRONIC">ELECTRONIC</option>
          </select>
          <select aria-label="Filter by company" value={company} onChange={(event) => setCompany(event.target.value as CompanyFilter)} className="h-10 min-w-36 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20">
            <option value="all">All companies</option><option value="GESTETNER">GESTETNER</option><option value="FINTECH">FINTECH</option>
          </select>
          <select aria-label="Filter by area" value={area} onChange={(event) => setArea(event.target.value as AreaFilter)} className="h-10 min-w-36 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20">
            <option value="all">All areas</option><option value="COLOMBO">COLOMBO</option><option value="SUBURB">SUBURB</option><option value="OUTSTATION">OUTSTATION</option>
          </select>
          <select aria-label="Filter by technician role" value={role} onChange={(event) => setRole(event.target.value as RoleFilter)} className="h-10 min-w-40 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20">
            <option value="all">All roles</option><option value="TECHNICIAN">TECHNICIAN</option><option value="TEAM_LEADER">TEAM LEADER</option><option value="WORKSHOP_TECHNICIAN">WORKSHOP TECHNICIAN</option>
          </select>
        </div>
        <div className="xl:ml-auto"><SegmentedControl ariaLabel="Filter by status" value={status} onChange={setStatus} options={[
          { value: 'all', label: 'All', count: technicians.length }, { value: 'active', label: 'Active', count: activeCount }, { value: 'inactive', label: 'Inactive', count: technicians.length - activeCount },
        ]} /></div></div>
        {(division !== 'all' || company !== 'all' || area !== 'all' || role !== 'all') && <button type="button" onClick={() => { setDivision('all'); setCompany('all'); setArea('all'); setRole('all'); }} className="self-start text-xs font-semibold text-brand-700 hover:text-brand-900">Clear division, company, area and role filters</button>}</div>
      {loading ? <p className="px-6 py-16 text-center text-sm text-ink-muted">Loading technicians…</p> : loadError ?
        <div className="px-6 py-16 text-center"><p className="text-sm text-danger-700">{loadError}</p><Button variant="secondary" className="mt-5" onClick={() => void loadTechnicians()}>Try again</Button></div> : filtered.length ?
        <TechOfficersTable technicians={filtered} onSelect={(technician) => void openDetails(technician)} /> :
        <div className="px-6 py-16 text-center"><SearchXIcon className="mx-auto h-8 w-8 text-ink-subtle" /><p className="mt-3 text-sm font-medium text-ink">No technicians found</p><p className="mt-1 text-sm text-ink-muted">Try another name or tech code.</p></div>}
      <div className="border-t border-line px-5 py-3 text-xs text-ink-muted">Showing {filtered.length} of {technicians.length} technicians</div>
    </div>
    <CreateTechOfficerDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />
    <TechOfficerDrawer technician={selected} loading={detailLoading} error={detailError} mainMachineCount={mainMachineBase.length} serviceMachineCount={serviceMachineCount} machinesLoading={mainMachinesLoading} serviceMachinesLoading={serviceMachinesLoading} onShowMachines={() => setMachinesOpen(true)} onChangeMachineBase={() => setMachineBaseOpen(true)} onViewPerformance={() => setPerformanceOpen(true)} onEdit={() => setEditOpen(true)} onClose={closeDetails} />
    <EditTechOfficerDialog key={`edit-${selected?.technicianId ?? 'none'}-${editOpen}`} open={editOpen} technician={selected} onClose={() => setEditOpen(false)} onSave={handleUpdate} />
    <TechnicianMachinesDialog open={machinesOpen} technician={selected} machines={mainMachines} loading={mainMachinesLoading} onClose={() => setMachinesOpen(false)} />
    <ChangeMachineBaseDialog key={`machine-base-${selected?.technicianId ?? 'none'}-${machineBaseOpen}`} open={machineBaseOpen} source={selected} technicians={technicians} mainMachines={mainMachineBase} serviceMachines={serviceMachineBase} loading={mainMachinesLoading || serviceMachinesLoading} onClose={() => setMachineBaseOpen(false)} onSave={changeMachineBase} />
    <TechnicianPerformanceDialog key={`performance-${selected?.technicianId ?? 'none'}-${performanceOpen}`} open={performanceOpen} technician={selected} onClose={() => setPerformanceOpen(false)} />
  </div>;
}

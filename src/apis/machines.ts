import { api } from './http';

export type MachineCompany = 'FINTECH' | 'GESTETNER';
export type MachineDivision = 'RENTAL' | 'OUTRIGHT' | 'WORKSHOP' | 'AC' | 'PRODUCTION' | 'ELECTRONIC';
export type MachineArea = 'COLOMBO' | 'OUTSTATION' | 'SUBURB' | 'UNKNOWN';
export type MachineCurrentStatus = 'INSTALLATION_PENDING' | 'ACTIVE_FS' | 'ACTIVE_MA' | 'NO_SERVICE' | 'OUT_OF_SERVICE' | 'RETURNED' | 'REMOVED';

export interface MachineRequest {
  customerSite: { customerId: number; siteName: string; addressLine1: string; addressLine2: string | null; addressLine3: string | null; area: MachineArea; cityId: number; latitude: number | null; longitude: number | null; isHeadOffice: boolean; isActive: boolean };
  siteContact: { contactName: string; mobileNumber: string | null; email: string; designation: string | null; isPrimary: boolean; isActive: boolean };
  machineInvoice: { invoiceNumber: string; belitaInvoiceNumber: string | null; invoiceDate: string | null; note: string | null };
  machine: { serialNumber: string; company: MachineCompany; division: MachineDivision; modelId: number; currentStatus: MachineCurrentStatus; currentMainTechnicianId: number | null; currentServiceTechnicianId: number | null; dealerId: number | null; repId: number | null; salesmanId: number | null; originalInstallDate: string | null; note: string | null; creditNoteNumber: string | null };
  performedBy: number;
  statusReason: string | null;
}

export interface MachineResponse {
  machineId: number; machineReferenceNumber: string; serialNumber: string; company: MachineCompany; division: MachineDivision;
  modelId: number; modelNumber: string; modelName: string; currentStatus: MachineCurrentStatus; agreementType: 'FS' | 'MA' | 'NS' | null;
  currentMainTechnicianId: number | null; currentServiceTechnicianId: number | null; dealerId: number | null; repId: number | null; salesmanId: number | null;
  originalInstallDate: string | null; machineNote: string | null; creditNoteNumber: string | null;
  customerSiteId: number | null; customerId: number | null; siteName: string | null; addressLine1: string | null; addressLine2: string | null; addressLine3: string | null;
  area: MachineArea | null; cityId: number | null; latitude: number | null; longitude: number | null; isHeadOffice: boolean | null; siteActive: boolean | null;
  siteContactId: number | null; contactName: string | null; mobileNumber: string | null; email: string | null; designation: string | null; isPrimaryContact: boolean | null; contactActive: boolean | null;
  machineInvoiceId: number | null; invoiceNumber: string | null; belitaInvoiceNumber: string | null; invoiceDate: string | null; invoiceNote: string | null;
  createdBy: number; createdAt: string; updatedBy: number | null; updatedAt: string | null;
}

export interface MachineModelResponse { modelId: number; company: MachineCompany; companies: MachineCompany[]; manufacturerId: number; manufacturerName: string; machineTypeId: number; machineTypeName: string; modelNumber: string; modelName: string; description: string | null; isActive: boolean; createdAt: string; createdBy: number }
export interface MachineModelRequest { company: MachineCompany; companies?: MachineCompany[]; manufacturerId: number; machineTypeId: number; modelNumber: string; modelName: string; description: string | null; isActive: boolean; createdBy?: number }

export interface MachinePage {
  content: MachineResponse[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export const getMachines = async () => (await api.get<MachineResponse[]>('/api/machines')).data;
export const getMachinesPage = async (params: { page?: number; size?: number; query?: string; company?: MachineCompany; division?: MachineDivision; status?: MachineCurrentStatus; modelId?: number } = {}) =>
  (await api.get<MachinePage>('/api/machines/page', { params: {
    page: params.page ?? 0,
    size: params.size ?? 20,
    query: params.query?.trim() || undefined,
    company: params.company,
    division: params.division,
    status: params.status,
    modelId: params.modelId,
  } })).data;
export const searchMachines = async (query: string) => (await api.get<MachineResponse[]>('/api/machines/search', { params: { query } })).data;
export const getMachine = async (id: number) => (await api.get<MachineResponse>(`/api/machines/${id}`)).data;
export const getMachinesByCustomer = async (customerId: number) =>
  (await api.get<MachineResponse[]>(`/api/machines/customer/${customerId}`)).data;
export const getMachinesByMainTechnician = async (technicianId: number) =>
  (await api.get<MachineResponse[]>(`/api/machines/main-technician/${technicianId}`)).data;
export const getServiceTechnicianMachineCount = async (technicianId: number) =>
  (await api.get<number>(`/api/machines/service-technician/${technicianId}/count`)).data;
export const getCustomerMachineCounts = async (customerIds: number[]) =>
  (await api.get<Record<string, number>>('/api/machines/customer-counts', {
    params: { customerIds: customerIds.join(',') },
  })).data;
export const createMachine = async (request: MachineRequest) => (await api.post<MachineResponse>('/api/machines', request)).data;
export const updateMachine = async (id: number, request: MachineRequest) => (await api.put<MachineResponse>(`/api/machines/${id}`, request)).data;
export const deleteMachine = async (id: number) => { await api.delete(`/api/machines/${id}`); };
export interface CustomerSiteOption { customerSiteId: number; customerId: number; siteName: string; address: string; area: MachineArea }
export interface MachineHistoryEvent { eventType: 'STATUS' | 'CUSTOMER' | 'TECHNICIAN'; title: string; description: string; occurredAt: string; performedBy: string }
export type TechnicianMachineBaseRole = 'MAIN' | 'SERVICE';
export interface TechnicianMachineBaseItem {
  machineId: number; machineReferenceNumber: string; serialNumber: string; modelNumber: string | null;
  customerId: number | null; customerName: string | null; siteName: string | null;
  company: MachineCompany; division: MachineDivision; mainTechnicianId: number | null; mainTechnicianCode: string | null; serviceTechnicianId: number | null;
}
export interface BulkTechnicianReassignmentResponse { assignmentRole: TechnicianMachineBaseRole; sourceTechnicianId: number; targetTechnicianId: number; reassignedMachines: number }
export const getCustomerSites = async (customerId: number) => (await api.get<CustomerSiteOption[]>('/api/machines/customer-sites', { params: { customerId } })).data;
export const createCustomerSite = async (request: { site: { customerId: number; siteName: string; addressLine1: string; addressLine2: string | null; addressLine3: string | null; area: MachineArea; cityId: number; latitude: number | null; longitude: number | null; isHeadOffice: boolean; isActive: boolean }; contact: { contactName: string; mobileNumber: string | null; email: string; designation: string | null; isPrimary: boolean; isActive: boolean }; performedBy: number }) => (await api.post<CustomerSiteOption>('/api/machines/customer-sites', request)).data;
export const getMachineHistory = async (id: number) => (await api.get<MachineHistoryEvent[]>(`/api/machines/${id}/history`)).data;
export const transferMachineCustomer = async (id: number, request: { customerId: number; customerSiteId: number; assignmentType: 'OUTRIGHT_SALE' | 'RENTAL'; effectiveDate: string; performedBy: number; reason: string | null }) => (await api.post<MachineResponse>(`/api/machines/${id}/customer-transfer`, request)).data;
export const changeMachineTechnicians = async (id: number, request: { mainTechnicianId: number | null; serviceTechnicianId: number | null; effectiveDate: string; performedBy: number; reason: string | null }) => (await api.post<MachineResponse>(`/api/machines/${id}/technicians`, request)).data;
export const getTechnicianMachineBase = async (technicianId: number, role: TechnicianMachineBaseRole) =>
  (await api.get<TechnicianMachineBaseItem[]>(`/api/machines/technician/${technicianId}/machine-base`, { params: { role } })).data;
export const reassignTechnicianMachineBase = async (technicianId: number, request: { assignmentRole: TechnicianMachineBaseRole; machineIds: number[]; targetTechnicianId: number; effectiveDate: string; performedBy: number; reason: string | null }) =>
  (await api.post<BulkTechnicianReassignmentResponse>(`/api/machines/technician/${technicianId}/machine-base/reassign`, request)).data;
export const changeMachineStatus = async (id: number, request: { status: MachineCurrentStatus; performedBy: number; reason: string }) => (await api.post<MachineResponse>(`/api/machines/${id}/status`, request)).data;
export const returnMachineToStock = async (id: number, request: { returnDate: string; performedBy: number; reason: string }) => (await api.post<MachineResponse>(`/api/machines/${id}/return-to-stock`, request)).data;
export const getMachineModels = async () => (await api.get<MachineModelResponse[]>('/api/machine-models')).data;
export const createMachineModel = async (request: MachineModelRequest) => (await api.post<MachineModelResponse>('/api/machine-models', request)).data;
export const updateMachineModel = async (id: number, request: MachineModelRequest) => (await api.put<MachineModelResponse>(`/api/machine-models/${id}`, request)).data;
export const deleteMachineModel = async (id: number) => { await api.delete(`/api/machine-models/${id}`); };

export interface InitialMachineImportResult {
  importedMachines: number;
  generatedVisits: number;
  autoCompletedVisits: number;
  machineIds: number[];
}

export interface InitialMachineImportProgress {
  importId: string;
  stage: 'READING' | 'VALIDATING' | 'IMPORTING' | 'COMPLETED' | 'FAILED';
  processedRows: number;
  totalRows: number;
  percent: number;
  message: string;
  complete: boolean;
  failed: boolean;
  error: string | null;
}

export const downloadInitialMachineTemplate = async () => {
  const response = await api.get('/api/initial-machine-import/template', { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'initial-machine-import-template.xlsx';
  link.click();
  URL.revokeObjectURL(url);
};

export const importInitialMachines = async (
  file: File,
  performedBy: number,
  importId: string,
  onProgress?: (progress: number) => void,
) => {
  const form = new FormData();
  form.append('file', file);
  return (await api.post<InitialMachineImportResult>(
    `/api/initial-machine-import/import?performedBy=${performedBy}&importId=${encodeURIComponent(importId)}`,
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (!event.total) return;
        onProgress?.(Math.min(5, Math.round((event.loaded / event.total) * 5)));
      },
    },
  )).data;
};

export const getInitialMachineImportProgress = async (importId: string) =>
  (await api.get<InitialMachineImportProgress>(`/api/initial-machine-import/progress/${encodeURIComponent(importId)}`)).data;

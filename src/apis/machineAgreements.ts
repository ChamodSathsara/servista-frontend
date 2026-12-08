import { api } from './http';

export type AgreementType = 'FS' | 'MA' | 'NS';
export type AgreementStatus = 'ACTIVE' | 'EXPIRED' | 'TERMINATED' | 'CANCELLED';

export interface AgreementStatusHistory {
  agreementStatusHistoryId: number;
  previousStatus: AgreementStatus | null;
  newStatus: AgreementStatus;
  changedAt: string;
  changedBy: number;
  reason: string | null;
}

export interface MachineAgreementResponse {
  agreementId: number;
  agreementNumber: string;
  machineId: number;
  machineReferenceNumber: string;
  serialNumber: string;
  agreementType: AgreementType;
  agreementStartDate: string;
  agreementEndDate: string;
  agreementPeriodYears: number;
  visitsPerYear: number;
  annualPayment: number | null;
  fullPayment: number | null;
  discount: number | null;
  vatPercentage: number | null;
  vatAmount: number | null;
  agreementStatus: AgreementStatus;
  isActive: boolean;
  installationJobId: number | null;
  installationJobNumber: string | null;
  previousAgreementId: number | null;
  previousAgreementNumber: string | null;
  note: string | null;
  createdBy: number;
  createdAt: string;
  updatedBy: number | null;
  updatedAt: string | null;
  statusHistory: AgreementStatusHistory[];
}

export interface MachineAgreementRequest {
  machineId: number;
  agreementType: AgreementType;
  agreementStartDate: string;
  agreementEndDate: string;
  agreementPeriodYears: number;
  visitsPerYear: number;
  annualPayment: number;
  fullPayment: number;
  discount: number;
  vatPercentage: number;
  vatAmount: number;
  agreementStatus: AgreementStatus;
  isActive: boolean;
  installationJobId: number | null;
  previousAgreementId: number | null;
  note: string | null;
  performedBy: number;
  statusReason: string | null;
}

export const getMachineAgreements = async (machineId: number) =>
  (await api.get<MachineAgreementResponse[]>(`/api/machine-agreements/machine/${machineId}`)).data;

export const createMachineAgreement = async (request: MachineAgreementRequest) =>
  (await api.post<MachineAgreementResponse>('/api/machine-agreements', request)).data;

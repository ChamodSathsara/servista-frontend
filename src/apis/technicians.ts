import { api } from './http';

export type TechnicianCompany = 'GESTETNER' | 'FINTECH';
export type TechnicianDivision = 'OUTRIGHT' | 'RENTAL' | 'WORKSHOP' | 'AC' | 'PRODUCTION' | 'ELECTRONIC';
export type TechnicianArea = 'COLOMBO' | 'SUBURB' | 'OUTSTATION';
export type TechnicianRole = 'TECHNICIAN' | 'TEAM_LEADER' | 'WORKSHOP_TECHNICIAN';

export interface TechnicianUser {
  userId: number;
  userName: string;
  mobileNumber: string;
  email: string;
  isActive: boolean;
  division: TechnicianDivision;
  area: TechnicianArea;
  role: 'TECHNICIAN';
  createdAt: string;
  createdBy: number;
}

export interface TechnicianResponse {
  user: TechnicianUser;
  technicianId: number;
  techCode: string;
  technicianRole: TechnicianRole;
  companies: TechnicianCompany[];
  divisions: TechnicianDivision[];
  cities: string | null;
}

export interface CreateTechnicianRequest {
  userName: string;
  mobileNumber: string;
  email: string;
  password: string;
  isActive: boolean;
  division: TechnicianDivision;
  divisions: TechnicianDivision[];
  area: TechnicianArea;
  cities: string;
  createdBy: number;
  companies: TechnicianCompany[];
  techCode: string;
  technicianRole: TechnicianRole;
}

export interface UpdateTechnicianRequest extends Omit<CreateTechnicianRequest, 'createdBy' | 'password'> {
  password?: string | null;
  updatedBy: number;
}

export interface PerformanceMetric {
  allJobs: number;
  cancelledJobs: number;
  eligibleJobs: number;
  completedJobs: number;
  percentage: number;
}

export interface TechnicianPerformanceResponse {
  technicianId: number;
  fromDate: string | null;
  toDate: string | null;
  serviceVisits: PerformanceMetric;
  breakdowns: PerformanceMetric;
}

export async function getTechnicians(): Promise<TechnicianResponse[]> {
  const { data } = await api.get<TechnicianResponse[]>('/api/users/technician');
  return data;
}

export async function getTechnician(technicianId: number): Promise<TechnicianResponse> {
  const { data } = await api.get<TechnicianResponse>(`/api/users/technician/${technicianId}`);
  return data;
}

export async function getTechnicianPerformance(
  technicianId: number,
  fromDate?: string,
  toDate?: string,
): Promise<TechnicianPerformanceResponse> {
  const { data } = await api.get<TechnicianPerformanceResponse>(
    `/api/users/technician/${technicianId}/performance`,
    { params: { fromDate: fromDate || undefined, toDate: toDate || undefined } },
  );
  return data;
}

export async function createTechnician(request: CreateTechnicianRequest): Promise<TechnicianResponse> {
  const { data } = await api.post<TechnicianResponse>('/api/users/technician', request);
  return data;
}

export async function updateTechnician(technicianId: number, request: UpdateTechnicianRequest): Promise<TechnicianResponse> {
  const { data } = await api.put<TechnicianResponse>(`/api/users/technician/${technicianId}`, request);
  return data;
}

export async function deleteTechnician(technicianId: number): Promise<void> {
  await api.delete(`/api/users/technician/${technicianId}`);
}

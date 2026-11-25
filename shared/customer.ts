export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
}
export interface CustomField {
  label: string;
  value: string;
}
export interface CustomerData {
  name: string;
  ruc: string;
  address: string;
  atencion?: string;
  contacts: Contact[];
  notes?: string;
  customFields?: CustomField[];
}
export interface Customer {
  id: string;
  code?: string;
  revision: number;
  data: CustomerData;
  updatedAt: string;
}
export interface Bulletin {
  number: string;
  date: string;
  component: string;
  planner: string;
  plannerDni: string;
  workGroup: string;
  mainWork: string;
  description: string;
  rework: string;
}

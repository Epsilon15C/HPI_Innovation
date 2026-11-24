export type Measurement = {
  label: string;
  value: string | number | null;
  unit: string | null;
  criterion: string | null;
};
export type Component = {
  id: string;
  name: string;
  observation: string;
  recommendation: string;
  plannedWork: string;
  completedWork: string;
  measurements: Measurement[];
  photos: { evidenceId: string; page: number; caption: string }[];
};
export type Content = {
  title: string;
  reportType: string;
  chart: string;
  header: Record<string, string | null>;
  components: Component[];
  conclusions: string;
  notes: string;
};
export type Summary = {
  id: string;
  ot: string;
  revision: number;
  status: string;
  title: string;
  client?: string;
  filename?: string;
};
export type Report = Summary & {
  content: Content;
  source: any;
  pages: { page: number; text: string }[];
  evidence: { id: string; page: number; classification: string; width: number; height: number }[];
  exports: { id: string; revision: number; sha256: string }[];
};

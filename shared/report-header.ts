/** Documentary source: original HPI PDF and official Word template; not a report identifier. */
export const sourceReportHeader = {
  code: 'HPI-OP-F004',
  date: '2024-07-04',
  revision: '01',
} as const;
export function reportHeader(report: { formatCode?: string; formatDate?: string; fecha: string }) {
  const date = report.formatDate ?? sourceReportHeader.date;
  return {
    code: report.formatCode ?? sourceReportHeader.code,
    date,
    dateText: date.split('-').reverse().join('/'),
    revision: sourceReportHeader.revision,
  };
}

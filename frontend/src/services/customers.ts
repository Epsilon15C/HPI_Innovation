import type { Customer, CustomerData } from '../../../shared/customer';
export async function localJson(path: string, body?: unknown, method?: string) {
  const finalMethod = method || (body === undefined ? 'GET' : 'POST');
  const response = await fetch('/api/local/' + path, {
    signal: AbortSignal.timeout(20000),
    method: finalMethod,
    ...(body !== undefined
      ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación');
  return data;
}
export const listCustomers = (): Promise<Customer[]> => localJson('customers');
export const saveCustomer = (
  id: string,
  expectedRevision: number,
  data: CustomerData,
): Promise<Customer> => localJson('customers/' + id, { expectedRevision, data }, 'PUT');
export const deleteCustomer = (id: string): Promise<{ ok: boolean; id: string; code: string }> =>
  localJson('customers/' + id, undefined, 'DELETE');

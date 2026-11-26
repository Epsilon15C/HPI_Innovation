import { useEffect, useRef, useState } from 'react';
import {
  Users,
  Wrench,
  Truck,
  Layers,
  Upload,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { Customer } from '../../../shared/customer';
import { filterComponentCatalog, type HydraulicComponent } from '../../../shared/component-catalog';
import { filterMachineCatalog, type MachineCatalogItem } from '../../../shared/machine-catalog';
import { filterSealCatalog, type SealKit } from '../../../shared/seal-catalog';
import { listCustomers, deleteCustomer } from '../services/customers';
import { listComponentCatalog, deleteComponentCatalog } from '../services/componentCatalog';
import { listMachineCatalog, deleteMachineCatalog } from '../services/machineCatalog';
import {
  listSealKits,
  deleteSealKit,
  importSealKits,
  parseSealExcelFile,
} from '../services/sealCatalog';
import { DialogFrame } from './DialogFrame';
import { CustomerEditorDialog } from './CustomerEditorDialog';
import { ComponentCatalogEditorDialog } from './ComponentCatalogDialogs';
import { MachineCatalogEditorDialog } from './MachineCatalogDialogs';
import { SealKitEditorDialog } from './SealKitEditorDialog';
import './management.css';
import './page-navigator.css';

type Tab = 'clientes' | 'componentes' | 'equipos' | 'sellos';

interface DeleteTarget {
  id: string;
  code: string;
  name: string;
  type: Tab;
}

const searchText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
}

export function MasterDataView() {
  const [tab, setTab] = useState<Tab>('clientes');
  const [query, setQuery] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [components, setComponents] = useState<HydraulicComponent[]>([]);
  const [machines, setMachines] = useState<MachineCatalogItem[]>([]);
  const [sealKits, setSealKits] = useState<SealKit[]>([]);
  const [loading, setLoading] = useState(true);
  const [importingSeals, setImportingSeals] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const sealExcelInputRef = useRef<HTMLInputElement>(null);

  const [customerEditor, setCustomerEditor] = useState<Customer | null | false>(false);
  const [componentEditor, setComponentEditor] = useState<HydraulicComponent | null | false>(false);
  const [machineEditor, setMachineEditor] = useState<MachineCatalogItem | null | false>(false);
  const [sealEditor, setSealEditor] = useState<SealKit | null | false>(false);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [c, comp, mach, seals] = await Promise.all([
        listCustomers(),
        listComponentCatalog(),
        listMachineCatalog(),
        listSealKits(),
      ]);
      setCustomers(c);
      setComponents(comp);
      setMachines(mach);
      setSealKits(seals);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const saved = () => {
    setMessage('Cambios guardados. Los informes anteriores conservan sus datos.');
    void refresh();
  };

  const matches = (...values: unknown[]) =>
    searchText(values.join(' ')).includes(searchText(query.trim()));

  const tabs = [
    { id: 'clientes' as const, label: 'Clientes', icon: Users, count: customers.length },
    { id: 'componentes' as const, label: 'Componentes', icon: Wrench, count: components.length },
    { id: 'equipos' as const, label: 'Equipos', icon: Truck, count: machines.length },
    { id: 'sellos' as const, label: 'Sellos', icon: Layers, count: sealKits.length },
  ];

  const add = () =>
    tab === 'clientes'
      ? setCustomerEditor(null)
      : tab === 'componentes'
        ? setComponentEditor(null)
        : tab === 'equipos'
          ? setMachineEditor(null)
          : setSealEditor(null);

  const handleImportSealExcel = async (file: File | undefined) => {
    if (!file) return;
    setImportingSeals(true);
    setError('');
    setMessage('');
    try {
      const parsed = await parseSealExcelFile(file);
      const res = await importSealKits(parsed);
      setMessage(
        `Catálogo de sellos importado: ${res.created} nuevos, ${res.updated} actualizados (${res.total} kits en total).`,
      );
      await refresh();
    } catch (e) {
      setError((e as Error).message || 'No se pudo importar el archivo Excel de sellos.');
    } finally {
      setImportingSeals(false);
      if (sealExcelInputRef.current) sealExcelInputRef.current.value = '';
    }
  };

  const handleTabChange = (newTab: Tab) => {
    setTab(newTab);
    setQuery('');
    setMessage('');
    setCurrentPage(1);
    setDeleteTarget(null);
    setDeleteError('');
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const filteredCustomers = customers.filter((c) =>
    matches(
      c.code,
      c.data.name,
      c.data.atencion,
      ...c.data.contacts.map((contact) => contact.name),
    ),
  );
  const filteredComponents = filterComponentCatalog(components, query);
  const filteredMachines = filterMachineCatalog(machines, query);
  const filteredSeals = filterSealCatalog(sealKits, query);

  const currentList =
    tab === 'clientes'
      ? filteredCustomers
      : tab === 'componentes'
        ? filteredComponents
        : tab === 'equipos'
          ? filteredMachines
          : filteredSeals;

  const totalRows = currentList.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRows);
  const paginatedList = currentList.slice(startIndex, endIndex);

  const entityLabels: Record<Tab, { singular: string; plural: string }> = {
    clientes: { singular: 'cliente', plural: 'clientes' },
    componentes: { singular: 'componente', plural: 'componentes' },
    equipos: { singular: 'equipo', plural: 'equipos' },
    sellos: { singular: 'kit de sellos', plural: 'kits de sellos' },
  };
  const entityLabel = totalRows === 1 ? entityLabels[tab].singular : entityLabels[tab].plural;

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      if (deleteTarget.type === 'clientes') {
        await deleteCustomer(deleteTarget.id);
      } else if (deleteTarget.type === 'componentes') {
        await deleteComponentCatalog(deleteTarget.id);
      } else if (deleteTarget.type === 'equipos') {
        await deleteMachineCatalog(deleteTarget.id);
      } else if (deleteTarget.type === 'sellos') {
        await deleteSealKit(deleteTarget.id);
      }
      const label = entityLabels[deleteTarget.type].singular;
      setMessage(`Se eliminó el registro de ${label} ${deleteTarget.code} (${deleteTarget.name}).`);
      setDeleteTarget(null);
      await refresh();
    } catch (err) {
      setDeleteError((err as Error).message || 'No se pudo eliminar el registro.');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="management-view">
      <div className="page-head">
        <div>
          <h1>Gestión de datos</h1>
          <p>Organiza clientes, componentes hidráulicos y equipos para completar tus informes.</p>
        </div>
        <button className="outline" disabled={loading} onClick={() => void refresh()}>
          Actualizar
        </button>
      </div>

      <div className="management-tabs" role="tablist" aria-label="Datos a gestionar">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => handleTabChange(item.id)}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
            <b>{item.count}</b>
          </button>
        ))}
      </div>

      <section className="section management-list">
        <div className="management-toolbar">
          <label className="management-search">
            <Search size={17} />
            <input
              type="search"
              aria-label={'Buscar en ' + tabs.find((t) => t.id === tab)?.label.toLowerCase()}
              placeholder="Buscar por código, nombre o detalle…"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {tab === 'sellos' && (
              <>
                <input
                  ref={sealExcelInputRef}
                  type="file"
                  accept=".xlsx"
                  style={{ display: 'none' }}
                  onChange={(e) => void handleImportSealExcel(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="outline"
                  disabled={importingSeals}
                  onClick={() => sealExcelInputRef.current?.click()}
                >
                  <Upload size={16} />
                  {importingSeals ? 'Importando Excel…' : 'Importar Excel (.xlsx)'}
                </button>
              </>
            )}
            <button className="primary" onClick={add}>
              <Plus size={17} />
              {tab === 'clientes'
                ? 'Nuevo cliente'
                : tab === 'componentes'
                  ? 'Nuevo componente'
                  : tab === 'equipos'
                    ? 'Nuevo equipo'
                    : 'Nuevo kit de sellos'}
            </button>
          </div>
        </div>

        {message && (
          <p role="status" className="management-message">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}

        {loading ? (
          <p>Cargando datos…</p>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {(tab === 'clientes'
                      ? ['CÓDIGO', 'CLIENTE / RAZÓN SOCIAL', 'ATENCIÓN SR.', '']
                      : tab === 'componentes'
                        ? ['CÓDIGO', 'COMPONENTE', 'MARCA / MODELO', 'N° PARTE / APLICACIÓN', '']
                        : tab === 'equipos'
                          ? ['CÓDIGO', 'DESCRIPCIÓN DE LA MÁQUINA', 'MARCA', 'MODELO', '']
                          : ['CÓDIGO', 'P/N CILINDRO / KIT', 'COMPONENTE / EQUIPO', 'SELLOS', '']
                    ).map((label, i) => (
                      <th key={i}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tab === 'clientes' &&
                    (paginatedList as Customer[]).map((customer) => (
                      <tr key={customer.id}>
                        <td>
                          <b>{customer.code}</b>
                        </td>
                        <td>
                          <b>{customer.data.name}</b>
                          {!!customer.data.customFields?.length && (
                            <small>{customer.data.customFields.length} campos adicionales</small>
                          )}
                        </td>
                        <td>
                          {customer.data.atencion ||
                            customer.data.contacts[0]?.name ||
                            'Sin especificar'}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="outline icon-action-btn"
                              aria-label={'Editar cliente ' + customer.code}
                              title="Editar cliente"
                              onClick={() => setCustomerEditor(customer)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="outline icon-action-btn action-delete-btn"
                              aria-label={'Eliminar cliente ' + customer.code}
                              title="Eliminar cliente"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget({
                                  id: customer.id,
                                  code: customer.code || 'Sin código',
                                  name: customer.data.name,
                                  type: 'clientes',
                                });
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {tab === 'componentes' &&
                    (paginatedList as HydraulicComponent[]).map((component) => (
                      <tr key={component.id}>
                        <td>
                          <b>{component.code}</b>
                        </td>
                        <td>
                          <b>{component.data.descripcion}</b>
                        </td>
                        <td>
                          {[component.data.marca, component.data.modelo]
                            .filter(Boolean)
                            .join(' · ') || 'Sin especificar'}
                        </td>
                        <td>
                          {[
                            component.data.parte ? 'N/P ' + component.data.parte : '',
                            component.data.aplicacion,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Sin especificar'}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="outline icon-action-btn"
                              aria-label={'Editar componente ' + component.code}
                              title="Editar componente"
                              onClick={() => setComponentEditor(component)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="outline icon-action-btn action-delete-btn"
                              aria-label={'Eliminar componente ' + component.code}
                              title="Eliminar componente"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget({
                                  id: component.id,
                                  code: component.code || 'Sin código',
                                  name: component.data.descripcion,
                                  type: 'componentes',
                                });
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {tab === 'equipos' &&
                    (paginatedList as MachineCatalogItem[]).map((machine) => (
                      <tr key={machine.id}>
                        <td>
                          <b>{machine.code}</b>
                        </td>
                        <td>
                          <b>{machine.data.descripcion}</b>
                        </td>
                        <td>{machine.data.marca}</td>
                        <td>{machine.data.modelo}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="outline icon-action-btn"
                              aria-label={'Editar equipo ' + machine.code}
                              title="Editar equipo"
                              onClick={() => setMachineEditor(machine)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="outline icon-action-btn action-delete-btn"
                              aria-label={'Eliminar equipo ' + machine.code}
                              title="Eliminar equipo"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget({
                                  id: machine.id,
                                  code: machine.code || 'Sin código',
                                  name: machine.data.descripcion,
                                  type: 'equipos',
                                });
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {tab === 'sellos' &&
                    (paginatedList as SealKit[]).map((kit) => (
                      <tr key={kit.id}>
                        <td>
                          <b>{kit.code}</b>
                        </td>
                        <td>
                          <b>{kit.data.cylinderPn || 'Sin P/N cilindro'}</b>
                          {kit.data.kitPn && <small>Kit: {kit.data.kitPn}</small>}
                        </td>
                        <td>
                          <b>{kit.data.componentName || 'Sin descripción'}</b>
                          {(kit.data.brand || kit.data.model) && (
                            <small>
                              {[kit.data.brand, kit.data.model].filter(Boolean).join(' · ')}
                            </small>
                          )}
                        </td>
                        <td>{kit.data.items.length} ítems</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="outline icon-action-btn"
                              aria-label={'Editar kit ' + kit.code}
                              title="Editar kit de sellos"
                              onClick={() => setSealEditor(kit)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="outline icon-action-btn action-delete-btn"
                              aria-label={'Eliminar kit ' + kit.code}
                              title="Eliminar kit de sellos"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget({
                                  id: kit.id,
                                  code: kit.code || 'Sin código',
                                  name:
                                    kit.data.cylinderPn ||
                                    kit.data.kitPn ||
                                    kit.data.componentName ||
                                    'Kit de sellos',
                                  type: 'sellos',
                                });
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {totalRows === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <div className="management-empty">
                          <b>{query ? 'No hay coincidencias' : 'Aún no hay registros'}</b>
                          <p>
                            {query
                              ? 'Prueba con otro código o nombre.'
                              : 'Agrega un registro para reutilizar sus datos al crear informes.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <div className="pagination-info">
                {totalRows > 0 ? (
                  <>
                    Mostrando{' '}
                    <strong>
                      {startIndex + 1}–{endIndex}
                    </strong>{' '}
                    de <strong>{totalRows}</strong> {entityLabel}
                    {query.trim() && ' (filtrados)'}
                  </>
                ) : (
                  `0 ${entityLabel} encontrados`
                )}
              </div>

              <div className="pagination-controls">
                <div className="page-size-selector">
                  <span>Filas por página:</span>
                  <select
                    aria-label="Filas por página"
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                  </select>
                </div>

                {totalPages > 1 && (
                  <div className="page-nav-buttons">
                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === 1}
                      onClick={() => setCurrentPage(1)}
                      title="Primera página"
                    >
                      <ChevronsLeft size={15} />
                    </button>

                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      title="Página anterior"
                    >
                      <ChevronLeft size={15} />
                    </button>

                    {getPageNumbers(safePage, totalPages).map((pageNum, idx) =>
                      pageNum === '...' ? (
                        <span key={`ellipsis-${idx}`} className="page-ellipsis">
                          …
                        </span>
                      ) : (
                        <button
                          key={pageNum}
                          type="button"
                          className={`page-btn ${safePage === pageNum ? 'page-btn-active' : ''}`}
                          onClick={() => setCurrentPage(pageNum as number)}
                        >
                          {pageNum}
                        </button>
                      ),
                    )}

                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      title="Página siguiente"
                    >
                      <ChevronRight size={15} />
                    </button>

                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === totalPages}
                      onClick={() => setCurrentPage(totalPages)}
                      title="Última página"
                    >
                      <ChevronsRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {deleteTarget && (
        <DialogFrame
          label={`Eliminar ${entityLabels[deleteTarget.type].singular}`}
          onClose={() => {
            if (!deleteBusy) {
              setDeleteTarget(null);
              setDeleteError('');
            }
          }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '480px', padding: '24px' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    background: '#fee2e2',
                    color: '#dc2626',
                    padding: '10px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a', fontWeight: 600 }}>
                    ¿Eliminar {entityLabels[deleteTarget.type].singular}?
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    Confirmación de eliminación
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={deleteBusy}
                className="outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                style={{
                  padding: '4px',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
                title="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '12px 14px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '13px', color: '#334155', marginBottom: '4px' }}>
                <strong>Código:</strong>{' '}
                <span style={{ fontFamily: 'monospace', color: '#0369a1' }}>
                  {deleteTarget.code}
                </span>
              </div>
              <div style={{ fontSize: '13px', color: '#334155' }}>
                <strong>Descripción / Razón:</strong> {deleteTarget.name}
              </div>
            </div>

            <p
              style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, margin: '0 0 16px 0' }}
            >
              Esta acción eliminará el registro del catálogo de gestión. Los informes técnicos
              previamente guardados o exportados conservan sus datos e historial de forma inmutable.
            </p>

            {deleteError && (
              <div
                role="alert"
                style={{
                  background: '#fff1f2',
                  border: '1px solid #fecdd3',
                  color: '#be123c',
                  borderRadius: '6px',
                  padding: '10px 12px',
                  fontSize: '13px',
                  lineHeight: 1.4,
                  marginBottom: '16px',
                }}
              >
                {deleteError}
              </div>
            )}

            <div
              style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}
            >
              <button
                type="button"
                className="outline"
                disabled={deleteBusy}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="primary"
                disabled={deleteBusy}
                onClick={() => void confirmDelete()}
                style={{
                  padding: '8px 16px',
                  fontSize: '13px',
                  background: '#dc2626',
                  borderColor: '#dc2626',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Trash2 size={15} />
                {deleteBusy ? 'Eliminando…' : 'Eliminar registro'}
              </button>
            </div>
          </div>
        </DialogFrame>
      )}

      {customerEditor !== false && (
        <CustomerEditorDialog
          customer={customerEditor || undefined}
          onClose={() => setCustomerEditor(false)}
          onSaved={saved}
        />
      )}
      {componentEditor !== false && (
        <ComponentCatalogEditorDialog
          component={componentEditor || undefined}
          onClose={() => setComponentEditor(false)}
          onSaved={saved}
        />
      )}
      {machineEditor !== false && (
        <MachineCatalogEditorDialog
          machine={machineEditor || undefined}
          onClose={() => setMachineEditor(false)}
          onSaved={saved}
        />
      )}
      {sealEditor !== false && (
        <SealKitEditorDialog
          kit={sealEditor || undefined}
          onClose={() => setSealEditor(false)}
          onSaved={saved}
        />
      )}
    </div>
  );
}

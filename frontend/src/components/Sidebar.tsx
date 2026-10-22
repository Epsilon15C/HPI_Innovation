import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  FileText,
  Users,
  Database,
  ShoppingCart,

  History
} from 'lucide-react';
import { PageId } from '../types/hpi';

interface SidebarProps {
  active: PageId;
  onNavigate: (page: PageId) => void;
  open: boolean;
}

export const navigationItems = [
  { id: 'inicio' as PageId, label: 'Resumen', icon: LayoutDashboard },
  { id: 'evaluaciones' as PageId, label: 'Evaluaciones', icon: ClipboardList },
  { id: 'documentos' as PageId, label: 'Informes guardados', icon: FileText },
  { id: 'maestros' as PageId, label: 'Gestión de datos', icon: Users },
  { id: 'cotizaciones' as PageId, label: 'Cotizaciones', icon: ShoppingCart },
  { id: 'rag' as PageId, label: 'Administración RAG', icon: Database },
  { id: 'historial' as PageId, label: 'Historial', icon: History }
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onNavigate,
  open
}) => {
  return (
    <aside id="workspace-sidebar" className={`sidebar ${open ? 'sidebar-open' : ''}`} aria-label="Navegación principal">
      <div className="brand">
        <div className="brand-mark">HPI</div>
        <div>
          <strong>HPI MANUFACTURING</strong>
          <small>Evaluación de cilindros</small>
        </div>
      </div>

      <div className="nav-title">ESPACIO DE TRABAJO</div>

      <nav>
        {navigationItems.map(item => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'nav-active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>


      <div className="side-bottom">
        <div className="demo-dot" /> HPI Manufacturing
        <small>Informes técnicos</small>
      </div>
    </aside>
  );
};

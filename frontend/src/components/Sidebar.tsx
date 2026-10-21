import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  FileText,
  Users,

  History,
  PanelLeftClose
} from 'lucide-react';
import { PageId } from '../types/hpi';

interface SidebarProps {
  active: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const navigationItems = [
  { id: 'inicio' as PageId, label: 'Resumen', icon: LayoutDashboard },
  { id: 'evaluaciones' as PageId, label: 'Evaluaciones', icon: ClipboardList },
  { id: 'documentos' as PageId, label: 'Informes guardados', icon: FileText },
  { id: 'maestros' as PageId, label: 'Clientes y OT', icon: Users },
  { id: 'historial' as PageId, label: 'Historial', icon: History }
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onNavigate,
  mobileOpen,
  onCloseMobile
}) => {
  return (
    <aside id="workspace-sidebar" className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`} aria-label="Navegación principal">
      <div className="brand">
        <div className="brand-mark">HPI</div>
        <div>
          <strong>HPI MANUFACTURING</strong>
          <small>Evaluación de cilindros</small>
        </div>
      </div>

      <div className="sidebar-hide-row"><button className="nav-item" type="button" onClick={onCloseMobile} aria-label="Ocultar barra lateral"><PanelLeftClose size={18}/>Ocultar barra lateral</button></div>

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

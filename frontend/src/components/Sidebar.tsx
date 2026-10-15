import React from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  FileText, 
  CircleCheck, 
  History, 
  X 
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
  { id: 'documentos' as PageId, label: 'Documentos', icon: FileText },
  { id: 'revision' as PageId, label: 'Revisión y aprobación', icon: CircleCheck },
  { id: 'historial' as PageId, label: 'Historial', icon: History }
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onNavigate,
  mobileOpen,
  onCloseMobile
}) => {
  return (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <div className="brand-mark">HPI</div>
        <div>
          <strong>HPI MANUFACTURING</strong>
          <small>Evaluación de cilindros</small>
        </div>
        <button 
          className="close-mobile" 
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
        >
          <X size={20} />
        </button>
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
        <div className="demo-dot" /> Entorno de demostración
        <small>Sin sesión obligatoria · sin AWS · datos ficticios</small>
      </div>
    </aside>
  );
};

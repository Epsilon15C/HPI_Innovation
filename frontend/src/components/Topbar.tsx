import React from 'react';
import { Menu, ChevronRight } from 'lucide-react';
import { PageId } from '../types/hpi';
import { navigationItems } from './Sidebar';

interface TopbarProps {
  active: PageId;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ active, onToggleSidebar, sidebarOpen }) => {
  const currentNav = navigationItems.find(n => n.id === active);
  const pageLabel = active === 'formulario' ? 'Ficha de evaluación' : (currentNav?.label || 'Panel');

  return (
    <header className="topbar">
      <button 
        id="show-workspace-sidebar"
        className="sidebar-toggle"
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen?'Cerrar barra lateral':'Abrir barra lateral'}
        aria-expanded={sidebarOpen}
        aria-controls="workspace-sidebar"
        title={sidebarOpen?'Cerrar barra lateral':'Abrir barra lateral'}
      >
        <Menu size={22} />
      </button>

      <div className="breadcrumbs">
        <span>HPI</span> 
        <ChevronRight size={15} /> 
        <span>{pageLabel}</span>
      </div>

      <div className="top-actions">
        <span className="pill-demo">HPI</span>
        <span className="avatar" title="Usuario activo en sesión">H</span>
      </div>
    </header>
  );
};

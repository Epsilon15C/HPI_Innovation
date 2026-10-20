import React from 'react';
import { Menu, ChevronRight } from 'lucide-react';
import { PageId } from '../types/hpi';
import { navigationItems } from './Sidebar';

interface TopbarProps {
  active: PageId;
  onOpenMobile: () => void;
  sidebarHidden: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ active, onOpenMobile, sidebarHidden }) => {
  const currentNav = navigationItems.find(n => n.id === active);
  const pageLabel = active === 'formulario' ? 'Ficha de evaluación' : (currentNav?.label || 'Panel');

  return (
    <header className="topbar">
      <button 
        id="show-workspace-sidebar"
        className={'menu-mobile'+(sidebarHidden?' sidebar-restore':'')}
        onClick={onOpenMobile}
        aria-label="Mostrar barra lateral"
        aria-controls="workspace-sidebar"
        title="Mostrar barra lateral"
      >
        <Menu size={22} />
      </button>

      <div className="breadcrumbs">
        <span>HPI</span> 
        <ChevronRight size={15} /> 
        <span>{pageLabel}</span>
      </div>

      <div className="top-actions">
        <span className="pill-demo">PROTOTIPO MODULAR V0.1</span>
        <span className="avatar" title="Usuario activo en sesión">H</span>
      </div>
    </header>
  );
};

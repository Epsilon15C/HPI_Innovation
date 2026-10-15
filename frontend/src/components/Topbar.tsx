import React from 'react';
import { Menu, ChevronRight } from 'lucide-react';
import { PageId } from '../types/hpi';
import { navigationItems } from './Sidebar';

interface TopbarProps {
  active: PageId;
  onOpenMobile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ active, onOpenMobile }) => {
  const currentNav = navigationItems.find(n => n.id === active);
  const pageLabel = active === 'formulario' ? 'Ficha de evaluación' : (currentNav?.label || 'Panel');

  return (
    <header className="topbar">
      <button 
        className="menu-mobile" 
        onClick={onOpenMobile}
        aria-label="Abrir menú"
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

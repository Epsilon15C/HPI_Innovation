import React from 'react';
import { Menu, ChevronRight, LogOut } from 'lucide-react';
import { PageId } from '../types/hpi';
import { navigationItems } from './Sidebar';

interface TopbarProps {
  active: PageId;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ active, onToggleSidebar, sidebarOpen }) => {
  const currentNav = navigationItems.find((n) => n.id === active);
  const pageLabel = active === 'formulario' ? 'Ficha de evaluación' : currentNav?.label || 'Panel';

  return (
    <header className="topbar">
      <button
        id="show-workspace-sidebar"
        className="sidebar-toggle"
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Cerrar barra lateral' : 'Abrir barra lateral'}
        aria-expanded={sidebarOpen}
        aria-controls="workspace-sidebar"
        title={sidebarOpen ? 'Cerrar barra lateral' : 'Abrir barra lateral'}
      >
        <Menu size={22} />
      </button>

      <div className="breadcrumbs">
        <span>HPI</span>
        <ChevronRight size={15} />
        <span>{pageLabel}</span>
      </div>

      <div className="top-actions">
        <button
          type="button"
          className="outline"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={async () => {
            const response = await fetch('/api/auth/logout', { method: 'POST' });
            if (response.ok) location.assign('/ingreso/');
          }}
        >
          <LogOut size={16} />
          <span className="session-label">Cerrar sesión</span>
        </button>
      </div>
    </header>
  );
};

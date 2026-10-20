import React from 'react';
import { Menu, ChevronRight, Wifi, WifiOff } from 'lucide-react';
import { PageId } from '../types/hpi';
import { navigationItems } from './Sidebar';

interface TopbarProps {
  active: PageId;
  onOpenMobile: () => void;
  isOnline?: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ active, onOpenMobile, isOnline }) => {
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
        {isOnline !== undefined && (
          isOnline ? (
            <span className="connection-pill connection-online" title="Conectado al servidor central Fastify">
              <Wifi size={13} /> En línea
            </span>
          ) : (
            <span className="connection-pill connection-offline" title="Operando con persistencia local">
              <WifiOff size={13} /> Modo local
            </span>
          )
        )}
        <span className="pill-version">HPI v1.0</span>
        <span className="avatar" title="Usuario activo en sesión">H</span>
      </div>
    </header>
  );
};

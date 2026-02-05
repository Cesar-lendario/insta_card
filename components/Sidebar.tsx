import React, { useState } from 'react';
import { LayoutDashboard, PlusCircle, Settings, Menu, X, LogOut, Lock, Sun, Moon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavigationItem } from '../types';
import Logo from './Logo';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onLogout: () => void;
  isProfileComplete: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView, onLogout, isProfileComplete, theme, setTheme, collapsed = false, onToggleCollapsed }) => {
  const [isOpen, setIsOpen] = useState(false);

  const navItems: NavigationItem[] = [
    { name: 'Painel', icon: <LayoutDashboard size={20} />, id: 'dashboard' },
    { name: 'Gerar Card', icon: <PlusCircle size={20} />, id: 'generate' },
    { name: 'Perfil', icon: <Settings size={20} />, id: 'profile' },
  ];

  const handleNavigation = (id: string) => {
    // If user tries to access generate without profile, redirect to profile
    if (id === 'generate' && !isProfileComplete) {
      setCurrentView('profile');
      setIsOpen(false);
      return;
    }
    
    setCurrentView(id);
    setIsOpen(false);
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <>
      {/* Botão Mobile Hamburger (Só aparece em telas pequenas) */}
      <button 
        onClick={() => setIsOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 p-2 bg-slate-900 text-white rounded-lg shadow-lg hover:bg-slate-800 transition-colors"
        aria-label="Abrir Menu"
      >
        <Menu size={24} />
      </button>

      {/* Overlay Escuro (Fundo) para Mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed top-0 left-0 h-full bg-slate-900 text-white flex flex-col justify-between 
        transition-all duration-300 z-50 shadow-2xl md:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0
        ${collapsed ? 'md:w-20' : 'w-64 md:w-64'}
      `}>
        <div>
          {/* Header do Menu */}
          <div className={`flex items-center justify-between ${collapsed ? 'p-3 md:flex-col md:gap-2' : 'p-6 flex'}`}>
            <div className={`flex items-center gap-3 ${collapsed ? 'md:flex-col md:gap-2' : ''}`}>
              <Logo className="w-8 h-8 rounded-lg shrink-0" />
              {!collapsed && <span className="font-bold text-xl tracking-tight">InstaCard</span>}
            </div>
            {/* Botão Fechar (Mobile) */}
            <button 
              onClick={() => setIsOpen(false)}
              className="md:hidden text-slate-400 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Navegação */}
          <nav className={`mt-4 flex flex-col gap-2 ${collapsed ? 'px-2 md:px-2' : 'px-4'}`}>
            {navItems.map((item) => {
              const isLocked = item.id === 'generate' && !isProfileComplete;
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  title={isLocked ? "Complete seu perfil para liberar a geração" : (collapsed ? item.name : undefined)}
                  className={`flex items-center rounded-xl transition-all duration-200 group w-full text-left relative ${
                    collapsed ? 'justify-center md:justify-center px-0 py-3.5' : 'gap-3 px-4 py-3.5'
                  } ${
                    currentView === item.id
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50 translate-x-1'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
                  } ${isLocked ? 'opacity-60' : ''}`}
                >
                  <span className={currentView === item.id ? 'text-white' : 'text-slate-500 group-hover:text-white'}>
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <>
                      <span className="font-medium">{item.name}</span>
                      {isLocked && (
                        <div className="ml-auto text-slate-500 group-hover:text-white">
                          <Lock size={14} />
                        </div>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rodapé do Menu */}
        <div className={`border-t border-slate-800 space-y-2 ${collapsed ? 'p-2 md:p-2' : 'p-4'}`}>
          {onToggleCollapsed && (
            <button
              onClick={onToggleCollapsed}
              className="hidden md:flex items-center justify-center w-full py-2.5 text-slate-400 hover:bg-slate-800 hover:text-white rounded-xl transition-colors"
              title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            >
              {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </button>
          )}
          <button 
            onClick={toggleTheme}
            title={collapsed ? (theme === 'light' ? 'Modo Claro' : 'Modo Escuro') : undefined}
            className={`flex items-center w-full text-left text-slate-400 hover:bg-slate-800 hover:text-white rounded-xl transition-colors ${collapsed ? 'justify-center md:justify-center py-3 px-0' : 'gap-3 px-4 py-3'}`}
          >
            {theme === 'light' ? <Sun size={20} /> : <Moon size={20} />}
            {!collapsed && <span className="font-medium">{theme === 'light' ? 'Modo Claro' : 'Modo Escuro'}</span>}
          </button>
          <button 
            onClick={onLogout}
            title={collapsed ? 'Sair' : undefined}
            className={`flex items-center w-full text-left text-red-400 hover:bg-slate-800 hover:text-red-300 rounded-xl transition-colors ${collapsed ? 'justify-center md:justify-center py-3 px-0' : 'gap-3 px-4 py-3'}`}
          >
            <LogOut size={20} />
            {!collapsed && <span className="font-medium">Sair</span>}
          </button>
          
          {!collapsed && (
            <div className="bg-slate-800/50 rounded-lg p-3 text-center">
              <p className="text-xs text-slate-500 font-medium">InstaCard Generator</p>
              <p className="text-[10px] text-slate-600 mt-1">Versão 1.0.0 Free</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
import React, { useState } from 'react';
import { Menu, X, ChevronLeft, ChevronRight } from 'lucide-react';

export function Sidebar({ navigation, activeNavItem, onNavItemClick }) {
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-40 lg:hidden bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all"
      >
        {isOpen ? <X size={22} className="text-slate-600" /> : <Menu size={22} className="text-slate-600" />}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-white border-r border-slate-100 flex flex-col transform transition-all duration-300 z-30 lg:translate-x-0 lg:static shadow-sm ${
          collapsed ? 'w-20' : 'w-64'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Logo Section */}
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg" style={{
              background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
              boxShadow: '0 8px 20px -4px rgba(249, 115, 22, 0.4)'
            }}>
              <span className="text-white font-bold text-lg">H</span>
            </div>
            {!collapsed && (
              <div className="mt-8 lg:mt-0">
                <h1 className="text-lg font-bold text-slate-800">HEMS</h1>
                <p className="text-xs text-slate-400">Engineering System</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 mt-2">
          <div className="space-y-1.5">
            {navigation.map((item) => {
              const isActive = activeNavItem === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavItemClick(item.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive
                      ? 'text-white shadow-lg'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  style={isActive ? {
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    boxShadow: '0 8px 20px -4px rgba(249, 115, 22, 0.4)'
                  } : {}}
                >
                  <span className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-orange-500'}`}>
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <span className={`font-medium text-sm ${isActive ? 'text-white' : ''}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Collapse Button (Desktop) */}
        <div className="hidden lg:block p-4 border-t border-slate-100">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-all"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && <span className="text-sm">Collapse</span>}
          </button>
        </div>

        {/* User Section */}
        <div className="p-4 border-t border-slate-100">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm" style={{
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
            }}>
              A
            </div>
            {!collapsed && (
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">Admin</p>
                <p className="text-xs text-slate-400">Administrator</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

export default Sidebar;

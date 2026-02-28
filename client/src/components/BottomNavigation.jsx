import React from 'react';

export function BottomNavigation({ navigation, activeNavItem, onNavItemClick }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-slate-100 lg:hidden z-40 shadow-lg overflow-x-auto">
      {navigation.map((item) => {
        const isActive = activeNavItem === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNavItemClick(item.id)}
            className={`relative min-w-[72px] flex-1 flex flex-col items-center justify-center py-2.5 transition-all duration-200 ${
              isActive
                ? 'text-orange-600'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1 rounded-xl transition-all ${isActive ? 'bg-orange-50' : ''}`}>
              {item.icon}
            </div>
            <span className={`text-[10px] sm:text-xs mt-1 font-medium whitespace-nowrap ${isActive ? 'text-orange-600' : ''}`}>
              {item.label}
            </span>
            {isActive && (
              <div className="absolute bottom-1 w-1 h-1 rounded-full bg-orange-500"></div>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default BottomNavigation;

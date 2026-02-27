import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/arena', label: 'Arena', icon: '⚡' },
  { to: '/analytics', label: 'Analytics', icon: '📊' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col font-body" style={{ background: '#0B0B09' }}>
      {/* Top nav */}
      <header className="border-b border-[#2A2620] px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C4956A] to-[#7D8E63] flex items-center justify-center text-base">🧠</div>
            <span className="text-base font-display font-bold tracking-widest text-[#C4956A]">NEUROVA</span>
          </div>
          <nav className="flex items-center gap-1">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1A1710] text-[#C4956A]'
                      : 'text-[#E8E2D6]/60 hover:text-[#E8E2D6] hover:bg-[#1A1710]/50'
                  }`
                }
              >
                <span className="mr-1.5">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-6 py-8">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#2A2620] px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs text-[#E8E2D6]/30">
          <span>Neurova v1.0.0</span>
          <span>Stay sharp in the age of AI</span>
        </div>
      </footer>
    </div>
  );
}

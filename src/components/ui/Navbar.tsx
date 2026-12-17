import { motion } from 'framer-motion';
import { Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, LocalizedStrings } from '@/src/types/nexa';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewChat: () => void;
  copy: LocalizedStrings;
}

export function Navbar({ activeView, onNavigate, onNewChat, copy }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: copy.navHome },
    { id: 'chat', label: copy.navChat },
    { id: 'tools', label: copy.navTools },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#04060d]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg py-1"
          aria-label="NEXA AI Home"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/20 to-violet-600/25 border border-blue-400/30">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5 text-sky-400 transition-transform duration-300 group-hover:rotate-45"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(30 12 12)" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-50">
            NEXA <span className="bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">AI</span>
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded ${
                  isActive ? 'text-slate-50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nexa-nav-indicator"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-sky-400 to-violet-500"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-[0_8px_24px_-6px_rgba(59,130,246,0.5)] transition-all duration-200 hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.navNewChat}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#060914] px-4 py-3">
          <div className="flex items-center gap-2">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-500/15 text-sky-300 border border-blue-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

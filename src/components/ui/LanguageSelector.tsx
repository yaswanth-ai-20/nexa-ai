import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '@/src/data/languages';
import type { LanguageCode } from '@/src/types/nexa';

interface LanguageSelectorProps {
  value: LanguageCode;
  onChange: (code: LanguageCode) => void;
  compact?: boolean;
}

export function LanguageSelector({ value, onChange, compact = false }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = LANGUAGES.find((l) => l.code === value) ?? LANGUAGES[0];

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select interface language"
        className={`inline-flex items-center gap-2 rounded-xl border border-slate-800/90 bg-slate-900/80 text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
      >
        <Globe className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
        <span className="font-medium">{selected.nativeName}</span>
        {!compact && selected.code !== 'en' && (
          <span className="text-xs text-slate-400">{selected.name}</span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="listbox"
            aria-label="Supported languages"
            className="absolute end-0 z-50 mt-2 w-64 max-h-80 overflow-y-auto rounded-2xl border border-slate-800 bg-[#080d1d] p-1.5 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.9)]"
          >
            {LANGUAGES.map((lang) => {
              const isSelected = lang.code === value;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(lang.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors ${
                    isSelected
                      ? 'bg-blue-500/15 text-sky-200'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{lang.nativeName}</span>
                      {lang.dir === 'rtl' && (
                        <span className="text-[11px] text-violet-300">RTL</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      {lang.name} <span aria-hidden="true">·</span> {lang.regionLabel}
                    </div>
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-sky-400 shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

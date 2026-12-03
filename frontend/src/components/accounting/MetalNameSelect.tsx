import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface MetalNameSelectProps {
  metalType: 'INR' | 'GOLD' | 'SILVER';
  metalName?: string;
  itemNames: string[];
  onChange: (metalType: 'INR' | 'GOLD' | 'SILVER', metalName: string) => void;
}

const mapMetalType = (name: string): 'GOLD' | 'SILVER' =>
  name.toUpperCase().includes('GOLD') ? 'GOLD' : 'SILVER';

export const MetalNameSelect: React.FC<MetalNameSelectProps> = ({
  metalType,
  metalName,
  itemNames,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const uniqueNames = Array.from(new Set(itemNames.filter(Boolean)));
  const filtered = query.trim()
    ? uniqueNames.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase()))
    : uniqueNames;

  const display = metalName || metalType;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => { setOpen((p) => !p); setQuery(''); }}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-indigo-400 transition"
      >
        <span className="truncate">{display}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-64 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-white/[0.06] flex items-center gap-1.5 bg-slate-50 dark:bg-[#11151e]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search metal name..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-600">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04]">
            {filtered.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">No metal found</div>
            ) : (
              filtered.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => { onChange(mapMetalType(name), name); setOpen(false); setQuery(''); }}
                  className={`w-full px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition ${display === name ? 'bg-indigo-50/70 dark:bg-indigo-500/15 font-semibold' : ''}`}
                >
                  {name}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
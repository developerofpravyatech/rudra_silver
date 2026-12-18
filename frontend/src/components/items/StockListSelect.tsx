import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { StockListOption } from '../../types';

interface StockListSelectProps {
  value: number | null;
  options: StockListOption[];
  onChange: (stockId: number | null) => void;
  disabled?: boolean;
  loading?: boolean;
  error?: string | null;
}

export const StockListSelect: React.FC<StockListSelectProps> = ({
  value,
  options,
  onChange,
  disabled = false,
  loading = false,
  error = null,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = value ? options.find((o) => Number(o.id) === Number(value)) : undefined;
  const filtered = options.filter((o) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.item_name || '').toLowerCase().includes(q) ||
      (o.unit || '').toLowerCase().includes(q)
    );
  });

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 cursor-pointer text-left"
      >
        <span className="truncate font-medium">
          {selected
            ? `${selected.item_name}${selected.unit ? ` (${selected.unit})` : ''}`
            : loading
            ? 'Loading stock list...'
            : '-- Select Stock List --'}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-1">
          {selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              title="Clear selection"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </div>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-full min-w-[240px] bg-white dark:bg-[#161b26] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-white/[0.06] flex items-center gap-1.5 bg-slate-50 dark:bg-[#11151e]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stock list..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04]">
            {loading ? (
              <div className="p-3 text-center text-xs text-slate-400">Loading...</div>
            ) : error ? (
              <div className="p-3 text-center text-xs text-red-500">{error}</div>
            ) : filtered.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">No Records Found</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(Number(opt.id));
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-blue-500/10 transition flex items-center justify-between gap-2 cursor-pointer ${
                    Number(opt.id) === Number(value)
                      ? 'bg-blue-50/80 dark:bg-blue-500/15 font-semibold text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="truncate">{opt.item_name}</span>
                  {opt.unit && (
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{opt.unit}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

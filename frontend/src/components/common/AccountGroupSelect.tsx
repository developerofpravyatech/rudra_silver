import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { fetchAccountGroupsDropdown } from '../../services/api';
import type { AccountGroup } from '../../types';

interface AccountGroupSelectProps {
  value: number | null | undefined;
  onChange: (groupId: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  defaultGroupName?: string;
}

export const AccountGroupSelect: React.FC<AccountGroupSelectProps> = ({
  value,
  onChange,
  placeholder = '-- Select Account Group --',
  disabled = false,
  defaultGroupName,
}) => {
  const [groups, setGroups] = useState<AccountGroup[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    fetchAccountGroupsDropdown()
      .then((list) => {
        if (!mounted) return;
        const items = Array.isArray(list) ? list : [];
        setGroups(items);
        if (!value && defaultGroupName && items.length > 0) {
          const match = items.find((g) => g.name.toLowerCase().includes(defaultGroupName.toLowerCase()));
          if (match) onChange(Number(match.id));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = value ? groups.find((g) => Number(g.id) === Number(value)) : undefined;
  const filtered = groups.filter((g) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      (g.nature || '').toLowerCase().includes(q)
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
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50 cursor-pointer text-left"
      >
        <span className="truncate font-medium">
          {selected ? selected.name : placeholder}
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
              placeholder="Search account group..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04]">
            {filtered.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">No account groups found.</div>
            ) : (
              filtered.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    onChange(Number(grp.id));
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-blue-500/10 transition flex items-center justify-between gap-2 cursor-pointer ${
                    Number(grp.id) === Number(value)
                      ? 'bg-blue-50/80 dark:bg-blue-500/15 font-semibold text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="truncate">{grp.name}</span>
                  {grp.nature && (
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{grp.nature}</span>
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

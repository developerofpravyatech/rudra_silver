import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2, RefreshCw, Search, X } from 'lucide-react';

export interface StockListOption {
  id: number | string;
  label: string;
  raw: any;
}

interface Props {
  /** Your EXISTING Stock List fetch function (e.g. from services/api). No hardcoded options. */
  fetchStockList: () => Promise<any>;
  /** Selected Stock List id (the value saved on the item). Used to show the saved selection when editing. */
  value: number | string | null | undefined;
  onChange: (id: number | string | null, option: StockListOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Pick the display text if your records use unusual field names. */
  getLabel?: (record: any) => string;
  getId?: (record: any) => number | string;
}

/** Accepts [..], {items:[..]}, {data:[..]}, {records:[..]}, {data:{items:[..]}} and similar API shapes. */
const toArray = (res: any): any[] => {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== 'object') return [];
  for (const k of ['items', 'data', 'records', 'rows', 'results', 'stock_lists', 'stockLists', 'list']) {
    if (Array.isArray(res[k])) return res[k];
    if (res[k] && typeof res[k] === 'object') {
      const inner = toArray(res[k]);
      if (inner.length) return inner;
    }
  }
  return [];
};

const defaultId = (r: any) => r.id ?? r.stock_list_id ?? r.stock_id ?? r.value ?? r.code;
const defaultLabel = (r: any) =>
  String(r.name ?? r.stock_list_name ?? r.stock_name ?? r.list_name ?? r.title ?? r.label ?? r.code ?? defaultId(r) ?? '');

export const StockListSelect: React.FC<Props> = ({
  fetchStockList, value, onChange, placeholder = 'Select Stock List', disabled, getLabel = defaultLabel, getId = defaultId,
}) => {
  const [options, setOptions] = useState<StockListOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetchStockList();
      const list = toArray(res)
        .map((r) => ({ id: getId(r), label: getLabel(r), raw: r }))
        .filter((o) => o.id !== undefined && o.id !== null && o.label !== '');
      setOptions(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load Stock List.');
      setOptions([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchStockList]);

  // Load on mount, and again whenever the dropdown is opened, so newly added records appear automatically.
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (open) void load(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const selected = useMemo(
    () => options.find((o) => String(o.id) === String(value ?? '')) || null,
    [options, value],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d1017] text-sm text-slate-800 dark:text-slate-100 disabled:opacity-50 cursor-pointer"
      >
        <span className={selected ? '' : 'text-slate-400'}>
          {selected ? selected.label : value ? `Saved selection (#${value})` : placeholder}
        </span>
        <span className="flex items-center gap-1">
          {value ? (
            <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-700" onClick={(e) => { e.stopPropagation(); onChange(null, null); }} />
          ) : null}
          <ChevronDown className="w-4 h-4 text-slate-400" />
        </span>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12161f] shadow-xl">
          <div className="p-2 border-b border-slate-100 dark:border-white/10 relative">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stock list..."
              className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0d1017] text-xs text-slate-800 dark:text-slate-100"
            />
          </div>
          <ul role="listbox" className="max-h-56 overflow-auto py-1">
            {loading ? (
              <li className="px-3 py-3 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</li>
            ) : error ? (
              <li className="px-3 py-3 text-xs text-rose-600 flex items-center justify-between gap-2">
                <span>{error}</span>
                <button type="button" onClick={() => void load()} className="flex items-center gap-1 font-semibold underline cursor-pointer"><RefreshCw className="w-3 h-3" /> Retry</button>
              </li>
            ) : filtered.length === 0 ? (
              <li className="px-3 py-3 text-xs text-slate-500">{options.length === 0 ? 'No Stock List records available.' : 'No matching records.'}</li>
            ) : (
              filtered.map((o) => (
                <li
                  key={String(o.id)}
                  role="option"
                  aria-selected={String(o.id) === String(value ?? '')}
                  onClick={() => { onChange(o.id, o); setOpen(false); setQuery(''); }}
                  className={`px-3 py-2 text-xs cursor-pointer hover:bg-amber-50 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100 ${String(o.id) === String(value ?? '') ? 'font-bold bg-amber-50/60 dark:bg-white/5' : ''}`}
                >
                  {o.label}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

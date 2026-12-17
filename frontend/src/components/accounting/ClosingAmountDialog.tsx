import React, { useEffect, useRef, useState } from 'react';
import { X, Save } from 'lucide-react';

interface Props {
  isOpen: boolean;
  /** Current signed Net Balance (positive = DR, negative = CR). */
  netBalance: number;
  onApply: (closingSigned: number) => void;
  onCancel: () => void;
}

/**
 * F3 - Change To Closing Amt.
 * Opens on top of the existing Final Amount popup. The user types the closing
 * amount they want; the parent converts it into the cash adjustment that the
 * existing Net Balance formula already understands.
 */
export const ClosingAmountDialog: React.FC<Props> = ({ isOpen, netBalance, onApply, onCancel }) => {
  const [amount, setAmount] = useState('');
  const [side, setSide] = useState<'DR' | 'CR'>('DR');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAmount(Math.abs(netBalance).toFixed(2));
    setSide(netBalance >= 0 ? 'DR' : 'CR');
    const t = window.setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 30);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const parsed = parseFloat(amount);
  const valid = amount !== '' && Number.isFinite(parsed) && parsed >= 0;
  const signed = valid ? (side === 'DR' ? parsed : -parsed) : 0;

  const apply = () => { if (valid) onApply(Number(signed.toFixed(2))); };

  // Keep keys typed in this dialog from reaching other window-level shortcuts.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'F3') { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); e.stopPropagation(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); onCancel(); return; }
    if (e.key === 'Enter') { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); apply(); }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Change to closing amount"
        onKeyDown={onKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141822] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-w-sm w-full overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">F3 – Change To Closing Amt</h3>
          <button type="button" onClick={onCancel} aria-label="Close" className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>Current Net Balance</span>
            <span className="font-mono font-semibold">{Math.abs(netBalance).toFixed(2)} {netBalance >= 0 ? 'DR' : 'CR'}</span>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Closing Amount</label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '' || /^\d*\.?\d{0,2}$/.test(v)) setAmount(v);
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-right font-mono text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <select
                value={side}
                onChange={(e) => setSide(e.target.value as 'DR' | 'CR')}
                className="px-2 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0d1017] text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                <option value="DR">DR</option>
                <option value="CR">CR</option>
              </select>
            </div>
          </div>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>Adjustment needed</span>
            <span className="font-mono font-semibold">{valid ? (signed - netBalance).toFixed(2) : '—'}</span>
          </div>
        </div>
        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-200 dark:border-white/10">
          <button type="button" onClick={onCancel} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">Cancel</button>
          <button type="button" disabled={!valid} onClick={apply} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Save className="w-3.5 h-3.5" /> Apply
          </button>
        </div>
      </div>
    </div>
  );
};

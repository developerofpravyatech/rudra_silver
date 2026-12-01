import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';
import { fetchItemsApi } from '../../services/api';
import type { ItemRecord } from '../../types';

export interface MaterialEntryRow {
  mode: 'RECEIPT' | 'PAYMENT';
  item_id: number;
  item_name: string;
  metal_type: 'GOLD' | 'SILVER';
  gross_weight: string;
  tunch: string;
  fine_weight: string;
  rate: string;
  amount: string;
  pieces: string;
}

interface Props {
  isOpen: boolean;
  initialMode: 'RECEIPT' | 'PAYMENT';
  entries: MaterialEntryRow[];
  narration: string;
  onSave: (entries: MaterialEntryRow[], narration: string) => void;
  onCancel: () => void;
}

const createBlankMaterialRow = (mode: 'RECEIPT' | 'PAYMENT'): MaterialEntryRow => ({
  mode,
  item_id: 0,
  item_name: '',
  metal_type: 'SILVER',
  gross_weight: '',
  tunch: '',
  fine_weight: '',
  rate: '',
  amount: '',
  pieces: '0',
});

const round3 = (n: number) => (Number.isFinite(n) ? (Math.round(n * 1000) / 1000).toFixed(3) : '0.000');
const round2 = (n: number) => (Number.isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : '0.00');

export const PurchaseMaterialEntryModal: React.FC<Props> = ({
  isOpen,
  initialMode,
  entries,
  narration,
  onSave,
  onCancel,
}) => {
  const [mode, setMode] = useState<'RECEIPT' | 'PAYMENT'>(initialMode);
  const [draftEntries, setDraftEntries] = useState<MaterialEntryRow[]>([]);
  const [draftNarration, setDraftNarration] = useState('');
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setDraftEntries(entries.length > 0 ? entries.map((e) => ({ ...e })) : [createBlankMaterialRow(initialMode)]);
    setDraftNarration(narration || '');
    setError(null);
  }, [isOpen, initialMode, entries, narration]);

  useEffect(() => {
    if (!isOpen || items.length > 0) return;
    fetchItemsApi({ limit: 500 })
      .then((res) => {
        const list = Array.isArray(res?.items) ? res.items : [];
        setItems(list);
      })
      .catch(() => {});
  }, [isOpen, items.length]);

  const visibleIndices = useMemo(() => {
    const idxs: number[] = [];
    draftEntries.forEach((r, i) => {
      if (r.mode === mode) idxs.push(i);
    });
    return idxs;
  }, [draftEntries, mode]);

  const ensureModeHasRow = (targetMode: 'RECEIPT' | 'PAYMENT') => {
    setMode(targetMode);
    if (!draftEntries.some((r) => r.mode === targetMode)) {
      setDraftEntries((prev) => [...prev, createBlankMaterialRow(targetMode)]);
    }
  };

  const handleItemSelect = (index: number, itemId: number) => {
    const item = items.find((it) => Number(it.id) === itemId);
    const mtRaw = String((item as any)?.metal_type || item?.group_name || item?.name || '').toUpperCase();
    const metalType: 'GOLD' | 'SILVER' = mtRaw.includes('GOLD') ? 'GOLD' : 'SILVER';
    const defaultTunch = item?.tunch !== undefined && item?.tunch !== null ? String(item.tunch) : '99.90';

    setDraftEntries((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const gr = parseFloat(row.gross_weight) || 0;
        const tn = parseFloat(defaultTunch) || 0;
        const fine = gr > 0 ? (gr * tn) / 100 : 0;
        const rate = parseFloat(row.rate) || 0;
        const amt = fine * rate;
        return {
          ...row,
          item_id: itemId,
          item_name: item?.name || '',
          metal_type: metalType,
          tunch: defaultTunch,
          fine_weight: gr > 0 ? round3(fine) : row.fine_weight,
          amount: rate > 0 && fine > 0 ? round2(amt) : row.amount,
        };
      })
    );
  };

  const handleFieldChange = (index: number, field: keyof MaterialEntryRow, val: string) => {
    if (['gross_weight', 'tunch', 'fine_weight', 'rate', 'amount'].includes(field)) {
      if (val !== '' && !/^\d*\.?\d{0,3}$/.test(val)) return;
    }
    if (field === 'pieces' && val !== '' && !/^\d+$/.test(val)) return;

    setDraftEntries((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, [field]: val };
        if (field === 'gross_weight' || field === 'tunch') {
          const gr = parseFloat(field === 'gross_weight' ? val : next.gross_weight) || 0;
          const tn = parseFloat(field === 'tunch' ? val : next.tunch) || 0;
          const fine = (gr * tn) / 100;
          next.fine_weight = gr > 0 ? round3(fine) : '';
          const rate = parseFloat(next.rate) || 0;
          next.amount = fine > 0 && rate > 0 ? round2(fine * rate) : '';
        } else if (field === 'fine_weight' || field === 'rate') {
          const fine = parseFloat(field === 'fine_weight' ? val : next.fine_weight) || 0;
          const rate = parseFloat(field === 'rate' ? val : next.rate) || 0;
          next.amount = fine > 0 && rate > 0 ? round2(fine * rate) : '';
        }
        return next;
      })
    );
  };

  const addRow = () => {
    setDraftEntries((prev) => [...prev, createBlankMaterialRow(mode)]);
  };

  const removeRow = (index: number) => {
    setDraftEntries((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (!next.some((r) => r.mode === mode)) {
        next.push(createBlankMaterialRow(mode));
      }
      return next;
    });
  };

  const summarizeMetal = (metal: 'GOLD' | 'SILVER') => {
    const active = draftEntries.filter((r) => r.mode === mode && r.metal_type === metal && r.item_id > 0);
    const grWt = active.reduce((s, r) => s + (parseFloat(r.gross_weight) || 0), 0);
    const fine = active.reduce((s, r) => s + (parseFloat(r.fine_weight) || 0), 0);
    const pc = active.reduce((s, r) => s + (parseInt(r.pieces || '0', 10) || 0), 0);
    const tunch = grWt > 0 ? (fine / grWt) * 100 : 0;
    return { grWt, tunch, fine, pc };
  };

  const goldSummary = summarizeMetal('GOLD');
  const silverSummary = summarizeMetal('SILVER');

  const handleSave = () => {
    setError(null);
    const nonEmpty = draftEntries.filter(
      (r) =>
        r.item_id > 0 ||
        (parseFloat(r.gross_weight) || 0) > 0 ||
        (parseFloat(r.rate) || 0) > 0 ||
        (parseFloat(r.amount) || 0) > 0
    );

    for (let i = 0; i < nonEmpty.length; i++) {
      const r = nonEmpty[i];
      if (r.item_id <= 0) {
        setError(`Row ${i + 1}: Please select a metal item.`);
        return;
      }
      const gr = parseFloat(r.gross_weight) || 0;
      const tn = parseFloat(r.tunch) || 0;
      if (gr <= 0) {
        setError(`Row ${i + 1} (${r.item_name}): Gr.Wt. must be greater than zero.`);
        return;
      }
      if (tn < 0 || tn > 100) {
        setError(`Row ${i + 1} (${r.item_name}): Tunch must be between 0 and 100.`);
        return;
      }
    }

    onSave(nonEmpty, draftNarration.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Material Entry</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Purchase Metal Receipt / Metal Payment details</p>
          </div>
          <button type="button" onClick={onCancel} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Receipt / Payment Radio Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-4 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="material_mode"
                  checked={mode === 'RECEIPT'}
                  onChange={() => ensureModeHasRow('RECEIPT')}
                  className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span>Receipt</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  name="material_mode"
                  checked={mode === 'PAYMENT'}
                  onChange={() => ensureModeHasRow('PAYMENT')}
                  className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span>Payment</span>
              </label>
            </div>

            <button
              type="button"
              onClick={addRow}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 text-xs font-semibold border border-indigo-200 dark:border-indigo-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
            </div>
          )}

          {/* Material Entry Grid */}
          <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300 min-w-[180px]">Item</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-24">Gr.Wt.</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-20">Tunch</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-24">Fine</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-24">Rate</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-28">Amount</th>
                  <th className="px-2.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300 w-16">Pc</th>
                  <th className="px-2 py-2 text-center font-semibold text-slate-600 dark:text-slate-300 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {visibleIndices.map((idx) => {
                  const row = draftEntries[idx];
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                      <td className="px-2.5 py-1.5">
                        <select
                          value={row.item_id}
                          onChange={(e) => handleItemSelect(idx, Number(e.target.value))}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        >
                          <option value={0}>-- Select Metal Item --</option>
                          {items.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.gross_weight}
                          onChange={(e) => handleFieldChange(idx, 'gross_weight', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.tunch}
                          onChange={(e) => handleFieldChange(idx, 'tunch', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.fine_weight}
                          onChange={(e) => handleFieldChange(idx, 'fine_weight', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.rate}
                          onChange={(e) => handleFieldChange(idx, 'rate', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.amount}
                          onChange={(e) => handleFieldChange(idx, 'amount', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.pieces}
                          onChange={(e) => handleFieldChange(idx, 'pieces', e.target.value)}
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Gold and Silver Summary Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/20 bg-amber-50/60 dark:bg-amber-500/10 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-2">Gold Summary</div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Gr.Wt.</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{goldSummary.grWt.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Tunch</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{goldSummary.tunch.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Fine</div>
                  <div className="font-mono font-bold text-amber-700 dark:text-amber-300">{goldSummary.fine.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Pc</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{goldSummary.pc}</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">Silver Summary</div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Gr.Wt.</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{silverSummary.grWt.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Tunch</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{silverSummary.tunch.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Fine</div>
                  <div className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{silverSummary.fine.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Pc</div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{silverSummary.pc}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Narration Field */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
            <input
              type="text"
              value={draftNarration}
              onChange={(e) => setDraftNarration(e.target.value)}
              placeholder="Enter material entry narration..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>
    </div>
  );
};

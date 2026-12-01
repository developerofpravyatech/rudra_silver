import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';
import type { PaymentEntryRow } from './PurchasePaymentModal';

interface LedgerOpt {
  id: number;
  ledger_name: string;
  ledger_code: string;
  group_name: string;
}

interface Props {
  isOpen: boolean;
  paymentModes: string[];
  ledgerOptions: LedgerOpt[];
  entries: PaymentEntryRow[];
  voucherTotal: number;
  onSave: (entries: PaymentEntryRow[]) => void;
  onCancel: () => void;
}

const SCREENSHOT_MODES = ['CASH', 'CARD', 'CHEQUE', 'OTHER', 'UPI', 'OG', 'ONLINE'];

const createBlankReceiptRow = (defaultMode: string): PaymentEntryRow => ({
  payment_mode: defaultMode || 'CASH',
  ledger_id: 0,
  ledger_name: '',
  amount: '',
  metal_type: 'GOLD',
  batch_no: '',
  txn_type: 'RECEIPT',
  narration: '',
  expiry_date: '',
  approval_code: '',
  rate: '',
  tunch: '',
  fine: '',
});

export const PurchaseReceiptModal: React.FC<Props> = ({
  isOpen,
  paymentModes,
  ledgerOptions,
  entries,
  voucherTotal,
  onSave,
  onCancel,
}) => {
  const mergedModes = Array.from(new Set([...SCREENSHOT_MODES, ...paymentModes]));
  const defaultMode = mergedModes[0] || 'CASH';
  const [draft, setDraft] = useState<PaymentEntryRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(entries.length > 0 ? entries.map((e) => ({ ...e, txn_type: 'RECEIPT' })) : [createBlankReceiptRow(defaultMode)]);
    setError(null);
  }, [isOpen, entries, defaultMode]);

  const updateField = (index: number, field: keyof PaymentEntryRow, val: any) => {
    if ((field === 'amount' || field === 'rate' || field === 'tunch') && val !== '' && !/^\d*\.?\d{0,2}$/.test(val)) return;
    if (field === 'fine' && val !== '' && !/^\d*\.?\d{0,3}$/.test(val)) return;
    setDraft((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r;
        if (field === 'ledger_id') {
          const lid = Number(val);
          const opt = ledgerOptions.find((l) => l.id === lid);
          return { ...r, ledger_id: lid, ledger_name: opt?.ledger_name || '' };
        }
        const updated = { ...r, [field]: val };
        const rate = parseFloat(updated.rate || '0') || 0;
        const tunch = parseFloat(updated.tunch || '0') || 0;
        const factor = tunch > 0 ? tunch / 100 : 1;
        if ((field === 'amount' || field === 'rate' || field === 'tunch') && rate > 0) {
          const amt = parseFloat(updated.amount || '0') || 0;
          updated.fine = amt > 0 ? ((amt / rate) * factor).toFixed(3) : '';
        } else if (field === 'fine' && rate > 0) {
          const fine = parseFloat(updated.fine || '0') || 0;
          updated.amount = fine > 0 ? ((fine * rate) / factor).toFixed(2) : '';
        }
        return updated;
      })
    );
  };

  const addRow = () => setDraft((prev) => [...prev, createBlankReceiptRow(defaultMode)]);
  const removeRow = (index: number) => {
    setDraft((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [createBlankReceiptRow(defaultMode)];
    });
  };

  const totalReceived = draft.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);

  const handleSave = () => {
    setError(null);
    const nonEmpty = draft.filter((r) => (parseFloat(r.amount) || 0) > 0 || r.ledger_id > 0);
    for (let i = 0; i < nonEmpty.length; i++) {
      const r = nonEmpty[i];
      const amt = parseFloat(r.amount) || 0;
      if (amt <= 0) {
        setError(`Row ${i + 1}: Amount must be greater than zero.`);
        return;
      }
      if (r.ledger_id <= 0) {
        setError(`Row ${i + 1}: Please select an Account / Ledger.`);
        return;
      }
    }
    onSave(nonEmpty.map((r) => ({ ...r, txn_type: 'RECEIPT' })));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Receipt Entry </h3>
          </div>
          <button type="button" onClick={onCancel} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200">
                Voucher Total: <span className="font-mono font-bold">₹{voucherTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                Total Receipt: <span className="font-mono font-bold">₹{totalReceived.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            {draft.map((row, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Receipt </span>

                </div>

                {/* Top Row: Payment Mode | Account / Ledger | Amount */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Mode</label>
                    <select
                      value={row.payment_mode}
                      onChange={(e) => updateField(idx, 'payment_mode', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      {mergedModes.map((m) => (
                        <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Account / Ledger</label>
                    <select
                      value={row.ledger_id}
                      onChange={(e) => updateField(idx, 'ledger_id', Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      <option value={0}>-- Select Account / Ledger --</option>
                      {ledgerOptions.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.ledger_name} ({l.group_name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) => updateField(idx, 'amount', e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                </div>

                {/* Bottom Split: Left (Rate, Tunch + Gold/Sil, Fine) | Right (Narration, Batch, Type, Exp Date, Ap.Code) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
                  {/* Left: Metal Rate / Tunch / Gold-Sil / Fine */}
                  <div className="lg:col-span-5 space-y-2.5 bg-white dark:bg-[#12161f] p-3 rounded-xl border border-slate-200/80 dark:border-white/5">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Rate</label>
                      <div className="col-span-9">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.rate || ''}
                          onChange={(e) => updateField(idx, 'rate', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Tunch</label>
                      <div className="col-span-4">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.tunch || ''}
                          onChange={(e) => updateField(idx, 'tunch', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>
                      <div className="col-span-5 flex items-center gap-3 pl-1">
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="radio"
                            name={`receipt-metal-${idx}`}
                            checked={row.metal_type === 'GOLD'}
                            onChange={() => updateField(idx, 'metal_type', 'GOLD')}
                            className="text-amber-500 focus:ring-amber-400 cursor-pointer"
                          />
                          Gold
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="radio"
                            name={`receipt-metal-${idx}`}
                            checked={row.metal_type === 'SILVER'}
                            onChange={() => updateField(idx, 'metal_type', 'SILVER')}
                            className="text-slate-500 focus:ring-slate-400 cursor-pointer"
                          />
                          Sil
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Fine</label>
                      <div className="col-span-9">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.fine || ''}
                          onChange={(e) => updateField(idx, 'fine', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right: Narration, Batch, Type, Exp Date, Ap.Code */}
                  <div className="lg:col-span-7 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
                      <textarea
                        rows={2}
                        value={row.narration}
                        onChange={(e) => updateField(idx, 'narration', e.target.value)}
                        placeholder="Receipt narration..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Batch</label>
                        <input
                          type="text"
                          value={row.batch_no}
                          onChange={(e) => updateField(idx, 'batch_no', e.target.value)}
                          placeholder="Batch"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Type</label>
                        <input
                          type="text"
                          value={row.txn_type}
                          onChange={(e) => updateField(idx, 'txn_type', e.target.value)}
                          placeholder="RECEIPT"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Exp Date</label>
                        <input
                          type="date"
                          value={row.expiry_date}
                          onChange={(e) => updateField(idx, 'expiry_date', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Ap.Code</label>
                        <input
                          type="text"
                          value={row.approval_code}
                          onChange={(e) => updateField(idx, 'approval_code', e.target.value)}
                          placeholder="Ap.Code"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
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
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';

export interface PaymentEntryRow {
  payment_mode: string;
  ledger_id: number;
  ledger_name: string;
  amount: string;
  metal_type: 'INR' | 'GOLD' | 'SILVER';
  batch_no: string;
  txn_type: string;
  narration: string;
  expiry_date: string;
  approval_code: string;
  rate?: string;
  tunch?: string;
  fine?: string;
}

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

const createBlankPaymentRow = (defaultMode: string): PaymentEntryRow => ({
  payment_mode: defaultMode || 'CASH',
  ledger_id: 0,
  ledger_name: '',
  amount: '',
  metal_type: 'INR',
  batch_no: '',
  txn_type: 'PAYMENT',
  narration: '',
  expiry_date: '',
  approval_code: '',
});

export const PurchasePaymentModal: React.FC<Props> = ({
  isOpen,
  paymentModes,
  ledgerOptions,
  entries,
  voucherTotal,
  onSave,
  onCancel,
}) => {
  const defaultMode = paymentModes[0] || 'CASH';
  const [draft, setDraft] = useState<PaymentEntryRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(entries.length > 0 ? entries.map((e) => ({ ...e })) : [createBlankPaymentRow(defaultMode)]);
    setError(null);
  }, [isOpen, entries, defaultMode]);

  const updateField = (index: number, field: keyof PaymentEntryRow, val: any) => {
    if (field === 'amount' && val !== '' && !/^\d*\.?\d{0,2}$/.test(val)) return;
    setDraft((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r;
        if (field === 'ledger_id') {
          const lid = Number(val);
          const opt = ledgerOptions.find((l) => l.id === lid);
          return { ...r, ledger_id: lid, ledger_name: opt?.ledger_name || '' };
        }
        return { ...r, [field]: val };
      })
    );
  };

  const addRow = () => setDraft((prev) => [...prev, createBlankPaymentRow(defaultMode)]);
  const removeRow = (index: number) => {
    setDraft((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [createBlankPaymentRow(defaultMode)];
    });
  };

  const totalPaid = draft.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const balance = Math.max(0, voucherTotal - totalPaid);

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
        setError(`Row ${i + 1}: Please select a Ledger / Bank Account.`);
        return;
      }
    }
    onSave(nonEmpty);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Payment Entry</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Record Cash / Bank / Card / UPI / Cheque payments for this Purchase Voucher</p>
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
                Total Paid: <span className="font-mono font-bold">₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300">
                Balance: <span className="font-mono font-bold">₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={addRow}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 text-xs font-semibold border border-indigo-200 dark:border-indigo-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Payment Row
            </button>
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
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Payment #{idx + 1}</span>
                  <button type="button" onClick={() => removeRow(idx)} className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer" title="Remove">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Mode</label>
                    <select
                      value={row.payment_mode}
                      onChange={(e) => updateField(idx, 'payment_mode', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      {paymentModes.map((m) => (
                        <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Ledger / Bank Account</label>
                    <select
                      value={row.ledger_id}
                      onChange={(e) => updateField(idx, 'ledger_id', Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value={0}>-- Select Cash / Bank Ledger --</option>
                      {ledgerOptions.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.ledger_name} ({l.group_name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) => updateField(idx, 'amount', e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Gold / Silver</label>
                    <select
                      value={row.metal_type}
                      onChange={(e) => updateField(idx, 'metal_type', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="INR">INR (Cash/Bank)</option>
                      <option value="GOLD">Gold</option>
                      <option value="SILVER">Silver</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Batch</label>
                    <input
                      type="text"
                      value={row.batch_no}
                      onChange={(e) => updateField(idx, 'batch_no', e.target.value)}
                      placeholder="Batch no."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Type</label>
                    <select
                      value={row.txn_type}
                      onChange={(e) => updateField(idx, 'txn_type', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="PAYMENT">Payment</option>
                      <option value="ADVANCE">Advance</option>
                      <option value="ADJUSTMENT">Adjustment</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Expiry Date</label>
                    <input
                      type="date"
                      value={row.expiry_date}
                      onChange={(e) => updateField(idx, 'expiry_date', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Approval Code</label>
                    <input
                      type="text"
                      value={row.approval_code}
                      onChange={(e) => updateField(idx, 'approval_code', e.target.value)}
                      placeholder="Auth / Ref code"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
                    <input
                      type="text"
                      value={row.narration}
                      onChange={(e) => updateField(idx, 'narration', e.target.value)}
                      placeholder="Payment remarks"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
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
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';
import { MetalNameSelect } from './MetalNameSelect';
import { SearchableItemDropdown } from '../common/SearchableItemDropdown';
import { fetchMetalStockFilterOptions } from '../../services/api';

export interface PaymentEntryRow {
  payment_mode: string;
  ledger_id: number;
  ledger_name: string;
  amount: string;
  metal_type: 'INR' | 'GOLD' | 'SILVER';
  metal_name?: string;
  batch_no: string;
  txn_type: string;
  narration: string;
  expiry_date: string;
  approval_code: string;
  bank_name?: string;
  bank_chg_customer?: string;
  bank_chg_customer_type?: string;
  bank_chg?: string;
  bank_chg_type?: string;
  rate?: string;
  tunch?: string;
  fine?: string;
}

const SCREENSHOT_MODES = ['CASH', 'CARD', 'CHEQUE', 'OTHER', 'UPI', 'OG', 'ONLINE'];

interface LedgerOpt {
  id: number;
  ledger_name: string;
  ledger_code: string;
  group_name: string;
}

interface Props {
  // Hide the Account picker; the ledger then follows the payment mode.
  hideAccount?: boolean;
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
  metal_type: 'GOLD',
  batch_no: '',
  txn_type: 'PAYMENT',
  narration: '',
  expiry_date: '',
  approval_code: '',
  bank_name: '',
  bank_chg_customer: '',
  bank_chg_customer_type: '',
  bank_chg: '',
  bank_chg_type: '',
  rate: '',
  tunch: '',
  fine: '',
});

export const PurchasePaymentModal: React.FC<Props> = ({
  isOpen,
  paymentModes,
  ledgerOptions,
  entries,
  voucherTotal,
  onSave,
  onCancel,
  hideAccount = false,
}) => {
  const mergedModes = Array.from(new Set([...SCREENSHOT_MODES, ...paymentModes]));
  const defaultMode = mergedModes[0] || 'CASH';
  const [draft, setDraft] = useState<PaymentEntryRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Account Group chosen per row; it only narrows the Account list and is not saved.
  const [rowGroups, setRowGroups] = useState<Record<number, string>>({});
  const [metalNames, setMetalNames] = useState<string[]>([]);

  useEffect(() => {
    fetchMetalStockFilterOptions().then((o: any) => setMetalNames(o?.items || [])).catch(() => { });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(entries.length > 0 ? entries.map((e) => ({ ...e })) : [createBlankPaymentRow(defaultMode)]);
    setError(null);
    setRowGroups({});
  }, [isOpen, entries, defaultMode]);

  const updateField = (index: number, field: keyof PaymentEntryRow, val: any) => {
    if ((field === 'amount' || field === 'rate' || field === 'tunch') && val !== '' && !/^\d*\.?\d{0,2}$/.test(val)) return;
    if ((field === 'fine' || field === 'bank_chg_customer' || field === 'bank_chg') && val !== '' && !/^\d*\.?\d{0,3}$/.test(val)) return;
    setDraft((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r;
        if (field === 'ledger_id') {
          const lid = Number(val);
          const opt = ledgerOptions.find((l) => l.id === lid);
          return { ...r, ledger_id: lid, ledger_name: opt?.ledger_name || '', bank_name: opt?.ledger_name || r.bank_name || '' };
        }
        const updated = { ...r, [field]: val };
        if (hideAccount && field === 'payment_mode') Object.assign(updated, { ledger_id: 0, ledger_name: '' });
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
    const rowsToSave = draft.map((r) => {
      if (!hideAccount || r.ledger_id > 0 || !(parseFloat(r.amount) > 0)) return r;
      const name = r.payment_mode === 'CASH' ? 'cash in hand' : 'bank account';
      const l = ledgerOptions.find((o) => o.ledger_name.trim().toLowerCase() === name);
      return l ? { ...r, ledger_id: l.id, ledger_name: l.ledger_name } : r;
    });
    const nonEmpty = rowsToSave.filter((r) => (parseFloat(r.amount) || 0) > 0 || r.ledger_id > 0);
    for (let i = 0; i < nonEmpty.length; i++) {
      const r = nonEmpty[i];
      const amt = parseFloat(r.amount) || 0;
      if (amt <= 0) {
        setError(`Row ${i + 1}: Amount must be greater than zero.`);
        return;
      }
      if (r.ledger_id <= 0) {
        setError(`Row ${i + 1}: ${hideAccount ? `No default ledger found for ${r.payment_mode}.` : 'Please select an Account.'}`);
        return;
      }
    }
    onSave(nonEmpty);
  };

  // SearchableItemDropdown works on strings, so keep a unique label for every ledger.
  const accountByLabel = new Map<string, number>();
  const labelById = new Map<number, string>();
  ledgerOptions.forEach((l) => {
    let label = l.group_name ? `${l.ledger_name} (${l.group_name})` : l.ledger_name;
    if (accountByLabel.has(label)) label = `${label} [${l.ledger_code || l.id}]`;
    accountByLabel.set(label, l.id);
    labelById.set(l.id, label);
  });
  const ALL_GROUPS = 'All Groups';
  const groupNames = [ALL_GROUPS, ...ledgerOptions.map((l) => l.group_name)];
  const labelsForGroup = (group: string) =>
    ledgerOptions.filter((l) => !group || l.group_name === group).map((l) => labelById.get(l.id) as string);

  const selectGroup = (idx: number, name: string) => {
    const group = name === ALL_GROUPS ? '' : name;
    setRowGroups((prev) => ({ ...prev, [idx]: group }));
    const current = ledgerOptions.find((l) => l.id === draft[idx].ledger_id);
    if (group && current && current.group_name !== group) updateField(idx, 'ledger_id', 0);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Payment Entry</h3>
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


          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            {draft.map((row, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] space-y-3">

                {/* Top Row: Payment Mode | Ledger / Bank Name | Amount */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Mode</label>
                    <select
                      value={row.payment_mode}
                      onChange={(e) => updateField(idx, 'payment_mode', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      {mergedModes.map((m) => (
                        <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>


                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Account Group</label>
                    <SearchableItemDropdown
                      value={rowGroups[idx] ?? ledgerOptions.find((l) => l.id === row.ledger_id)?.group_name ?? ''}
                      items={groupNames}
                      onChange={(name) => selectGroup(idx, name)}
                      placeholder="All Groups"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>

                  {!hideAccount && (
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Account</label>
                    <SearchableItemDropdown
                      value={row.ledger_id > 0 ? labelById.get(row.ledger_id) || row.ledger_name : ''}
                      items={labelsForGroup(rowGroups[idx] || '')}
                      onChange={(label) => updateField(idx, 'ledger_id', accountByLabel.get(label) || 0)}
                      placeholder="Search account..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                  )}

                  <div className={hideAccount ? 'sm:col-span-6' : 'sm:col-span-2'}>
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
                </div>

                {/* Bottom Split: Left (Bank Chg. Customer, Rate, Tunch + Gold/Sil, Fine) | Right (Narration, Batch, Type, Exp Date, Ap.Code, Bank Chg.) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
                  {/* Left Panel */}
                  <div className="lg:col-span-5 space-y-2.5 bg-white dark:bg-[#12161f] p-3 rounded-xl border border-slate-200/80 dark:border-white/5">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">Bank Chg. Customer</label>
                      <div className="col-span-6">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.bank_chg_customer || ''}
                          onChange={(e) => updateField(idx, 'bank_chg_customer', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={row.bank_chg_customer_type || ''}
                          onChange={(e) => updateField(idx, 'bank_chg_customer_type', e.target.value)}
                          placeholder="%"
                          className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-center font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Rate</label>
                      <div className="col-span-8">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.rate || ''}
                          onChange={(e) => updateField(idx, 'rate', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Tunch</label>
                      <div className="col-span-4">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.tunch || ''}
                          onChange={(e) => updateField(idx, 'tunch', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                      <div className="col-span-4 pl-1">
                        <MetalNameSelect
                          metalType={row.metal_type}
                          metalName={row.metal_name}
                          itemNames={metalNames}
                          onChange={(mt, mn) => { updateField(idx, 'metal_type', mt); updateField(idx, 'metal_name', mn); }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Fine</label>
                      <div className="col-span-8">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.fine || ''}
                          onChange={(e) => updateField(idx, 'fine', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-right font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Panel */}
                  <div className="lg:col-span-7 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
                      <textarea
                        rows={2}
                        value={row.narration}
                        onChange={(e) => updateField(idx, 'narration', e.target.value)}
                        placeholder="Payment remarks..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                        <input
                          type="text"
                          value={row.txn_type}
                          onChange={(e) => updateField(idx, 'txn_type', e.target.value)}
                          placeholder="PAYMENT"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Exp Date</label>
                        <input
                          type="date"
                          value={row.expiry_date}
                          onChange={(e) => updateField(idx, 'expiry_date', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Ap.Code</label>
                        <input
                          type="text"
                          value={row.approval_code}
                          onChange={(e) => updateField(idx, 'approval_code', e.target.value)}
                          placeholder="Auth / Ref code"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2 pt-0.5">
                      <label className="col-span-3 sm:col-span-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Bank Chg.</label>
                      <div className="col-span-6 sm:col-span-4">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.bank_chg || ''}
                          onChange={(e) => updateField(idx, 'bank_chg', e.target.value)}
                          placeholder="0.000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={row.bank_chg_type || ''}
                          onChange={(e) => updateField(idx, 'bank_chg_type', e.target.value)}
                          placeholder="%"
                          className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-center font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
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
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>
    </div>
  );
};

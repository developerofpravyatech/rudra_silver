import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';

export type AdjustmentCategory =
  | 'ADJUST'
  | 'GOLD_BHAV'
  | 'SILVER_BHAV'
  | 'TRANSFER'
  | 'BALANCE_ADJUST'
  | 'COMMISSION'
  | 'ADD'
  | 'LESS'
  | 'ROUND_OFF';

export interface VoucherAdjustmentItem {
  adj_category: AdjustmentCategory;
  txn_side: string; // SALE | PURCHASE | DR | CR
  account_id: number;
  account_name?: string;
  related_account_name: string;
  weight: string;
  gold_weight: string;
  silver_weight: string;
  tunch: string;
  second_tunch: string;
  rate: string;
  comm_on: string;
  percentage: string;
  amount: string;
  narration: string;
}

interface LedgerOpt {
  id: number;
  ledger_name: string;
  ledger_code: string;
  group_name: string;
}

/* ------------------------------------------------------------------
 * 1. Gold Bhav / Silver Bhav Modal (6-Gold Bhav & 7-Silver Bhav)
 * ------------------------------------------------------------------ */
export const BhavModal: React.FC<{
  isOpen: boolean;
  metal: 'GOLD' | 'SILVER';
  initial?: VoucherAdjustmentItem | null;
  onSave: (item: VoucherAdjustmentItem) => void;
  onCancel: () => void;
}> = ({ isOpen, metal, initial, onSave, onCancel }) => {
  const cat: AdjustmentCategory = metal === 'GOLD' ? 'GOLD_BHAV' : 'SILVER_BHAV';
  const [side, setSide] = useState<'SALE' | 'PURCHASE'>('PURCHASE');
  const [weight, setWeight] = useState('');
  const [tunch, setTunch] = useState(metal === 'GOLD' ? '99.50' : '99.90');
  const [secondTunch, setSecondTunch] = useState('100.00');
  const [rate, setRate] = useState('');
  const [value, setValue] = useState('');
  const [narration, setNarration] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSide((initial?.txn_side === 'SALE' ? 'SALE' : 'PURCHASE'));
    setWeight(initial?.weight || '');
    setTunch(initial?.tunch || (metal === 'GOLD' ? '99.50' : '99.90'));
    setSecondTunch(initial?.second_tunch || '100.00');
    setRate(initial?.rate || '');
    setValue(initial?.amount || '');
    setNarration(initial?.narration || '');
    setError(null);
  }, [isOpen, initial, metal]);

  const recalc = (wStr: string, tStr: string, stStr: string, rStr: string) => {
    const w = parseFloat(wStr) || 0;
    const t = parseFloat(tStr) || 0;
    const st = parseFloat(stStr) || 100;
    const r = parseFloat(rStr) || 0;
    const fine = (w * t) / 100;
    const adjFine = st > 0 ? (fine * 100) / st : fine;
    const val = adjFine * r;
    setValue(w > 0 && r > 0 ? val.toFixed(2) : '');
  };

  const handleSave = () => {
    const w = parseFloat(weight) || 0;
    const r = parseFloat(rate) || 0;
    const v = parseFloat(value) || 0;
    if (w <= 0 || r <= 0 || v <= 0) {
      setError('Weight, Rate, and Value must be greater than zero.');
      return;
    }
    onSave({
      adj_category: cat,
      txn_side: side,
      account_id: 0,
      related_account_name: '',
      weight: w.toFixed(3),
      gold_weight: metal === 'GOLD' ? w.toFixed(3) : '0.000',
      silver_weight: metal === 'SILVER' ? w.toFixed(3) : '0.000',
      tunch: (parseFloat(tunch) || 0).toFixed(2),
      second_tunch: (parseFloat(secondTunch) || 100).toFixed(2),
      rate: r.toFixed(2),
      comm_on: '',
      percentage: '0',
      amount: v.toFixed(2),
      narration: narration.trim(),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-slate-100">
            {metal === 'GOLD' ? 'GOLD BHAV' : 'SILVER BHAV'}
          </h3>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3.5 text-xs">
          {error && <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          <div className="flex items-center gap-6 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
              <input type="radio" className="accent-blue-600 cursor-pointer" checked={side === 'SALE'} onChange={() => setSide('SALE')} /> Sale
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
              <input type="radio" className="accent-blue-600 cursor-pointer" checked={side === 'PURCHASE'} onChange={() => setSide('PURCHASE')} /> Purchase
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Weight (g)</label>
              <input type="text" value={weight} onChange={(e) => { setWeight(e.target.value); recalc(e.target.value, tunch, secondTunch, rate); }} placeholder="0.000"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Tunch (%)</label>
              <input type="text" value={tunch} onChange={(e) => { setTunch(e.target.value); recalc(weight, e.target.value, secondTunch, rate); }} placeholder="99.50"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Rate (₹/g)</label>
              <input type="text" value={rate} onChange={(e) => { setRate(e.target.value); recalc(weight, tunch, secondTunch, e.target.value); }} placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Tunch 2 (%)</label>
              <input type="text" value={secondTunch} onChange={(e) => { setSecondTunch(e.target.value); recalc(weight, tunch, e.target.value, rate); }} placeholder="100.00"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Value (₹)</label>
            <input type="text" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] font-mono font-bold text-right text-blue-700 dark:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
            <textarea rows={2} value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Bhav narration..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2 bg-slate-50 dark:bg-white/[0.02]">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer">Cancel</button>
          <button type="button" onClick={handleSave} className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"><Save className="w-3.5 h-3.5" /> Save</button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------
 * 2. Transfer / Balance Adjust / Adjust Modal (3-Adjust, 8-Transfer, 9-Balance Adjust)
 * ------------------------------------------------------------------ */
export const TransferBalanceModal: React.FC<{
  isOpen: boolean;
  category: 'ADJUST' | 'TRANSFER' | 'BALANCE_ADJUST';
  title: string;
  ledgerOptions: LedgerOpt[];
  accountBalances?: Record<number, { balance?: number | string; balance_type?: string }>;
  initial?: VoucherAdjustmentItem | null;
  /** Optional: ledger pre-selected (by name) when there is no saved entry yet. */
  defaultLedgerName?: string;
  onSave: (item: VoucherAdjustmentItem) => void;
  onCancel: () => void;
}> = ({ isOpen, category, title, ledgerOptions, accountBalances, initial, defaultLedgerName, onSave, onCancel }) => {
  const [side, setSide] = useState<'DR' | 'CR'>('DR');
  const [accountId, setAccountId] = useState<number>(0);
  const [relatedName, setRelatedName] = useState('');
  const [goldWt, setGoldWt] = useState('0.000');
  const [silverWt, setSilverWt] = useState('0.000');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSide(initial?.txn_side === 'CR' ? 'CR' : 'DR');
    const defaultLedgerId = defaultLedgerName
      ? ledgerOptions.find((l) => (l.ledger_name || '').trim().toLowerCase() === defaultLedgerName.trim().toLowerCase())?.id || 0
      : 0;
    setAccountId(initial?.account_id || defaultLedgerId);
    setRelatedName(initial?.related_account_name || '');
    setGoldWt(initial?.gold_weight || '0.000');
    setSilverWt(initial?.silver_weight || '0.000');
    setAmount(initial?.amount || '');
    setNarration(initial?.narration || '');
    setError(null);
  }, [isOpen, initial]);

  const handleSave = () => {
    const g = parseFloat(goldWt) || 0;
    const s = parseFloat(silverWt) || 0;
    const a = parseFloat(amount) || 0;
    if (category !== 'ADJUST' && accountId <= 0) {
      setError('Please select an Account.');
      return;
    }
    if (g === 0 && s === 0 && a === 0) {
      setError('Enter Gold weight, Silver weight, or Amount.');
      return;
    }
    const acc = ledgerOptions.find((l) => l.id === accountId);
    onSave({
      adj_category: category,
      txn_side: side,
      account_id: accountId,
      account_name: acc?.ledger_name || '',
      related_account_name: relatedName.trim(),
      weight: '0.000',
      gold_weight: g.toFixed(3),
      silver_weight: s.toFixed(3),
      tunch: '0.00',
      second_tunch: '0.00',
      rate: '0.00',
      comm_on: '',
      percentage: '0',
      amount: a.toFixed(2),
      narration: narration.trim(),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          {error && <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
          <div className="flex gap-4 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
              <input type="radio" checked={side === 'DR'} onChange={() => setSide('DR')} /> Dr (Debit)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
              <input type="radio" checked={side === 'CR'} onChange={() => setSide('CR')} /> Cr (Credit)
            </label>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Account</label>
            <select value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-slate-900 dark:text-slate-100">
              <option value={0}>-- Select Account --</option>
              {ledgerOptions.map((l) => <option key={l.id} value={l.id}>{l.ledger_name} ({l.group_name})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Account Name</label>
              <input type="text" readOnly value={ledgerOptions.find((l) => l.id === accountId)?.ledger_name || ''}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Balance</label>
              <input type="text" readOnly value={accountId > 0 && accountBalances?.[accountId] ? `${accountBalances[accountId].balance_type || ''} ${Number(accountBalances[accountId].balance ?? 0).toFixed(2)}` : '—'}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] font-mono text-right text-slate-900 dark:text-slate-100" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Gold Wt (g)</label>
              <input type="text" value={goldWt} onChange={(e) => setGoldWt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Silver Wt (g)</label>
              <input type="text" value={silverWt} onChange={(e) => setSilverWt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
              <input type="text" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
            <input type="text" value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Narration..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2 bg-slate-50 dark:bg-white/[0.02]">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
          <button type="button" onClick={handleSave} className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"><Save className="w-3.5 h-3.5" /> Save</button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------
 * 3. Commission Modal (10-Commission)
 * ------------------------------------------------------------------ */
export const CommissionModal: React.FC<{
  isOpen: boolean;
  ledgerOptions: LedgerOpt[];
  billAmount: number;
  metalValue: number;
  labourTotal: number;
  netWeight: number;
  initial?: VoucherAdjustmentItem | null;
  onSave: (item: VoucherAdjustmentItem) => void;
  onCancel: () => void;
}> = ({ isOpen, ledgerOptions, billAmount, metalValue, labourTotal, netWeight, initial, onSave, onCancel }) => {
  const [accountId, setAccountId] = useState<number>(0);
  const [commOn, setCommOn] = useState('BILL_AMOUNT');
  const [pct, setPct] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAccountId(initial?.account_id || 0);
    setCommOn(initial?.comm_on || 'BILL_AMOUNT');
    setPct(initial?.percentage || '');
    setAmount(initial?.amount || '');
    setNarration(initial?.narration || '');
    setError(null);
  }, [isOpen, initial]);

  const recalc = (basis: string, pctStr: string) => {
    const p = parseFloat(pctStr) || 0;
    let calc = 0;
    if (basis === 'BILL_AMOUNT') calc = (billAmount * p) / 100;
    else if (basis === 'METAL_VALUE') calc = (metalValue * p) / 100;
    else if (basis === 'LABOUR') calc = (labourTotal * p) / 100;
    else if (basis === 'NET_WEIGHT') calc = netWeight * p;
    setAmount(p > 0 ? calc.toFixed(2) : '');
  };

  const handleSave = () => {
    const a = parseFloat(amount) || 0;
    if (accountId <= 0) { setError('Please select Commission A/c Name.'); return; }
    if (a <= 0) { setError('Commission Amount must be greater than zero.'); return; }
    const acc = ledgerOptions.find((l) => l.id === accountId);
    onSave({
      adj_category: 'COMMISSION',
      txn_side: 'DR',
      account_id: accountId,
      account_name: acc?.ledger_name || '',
      related_account_name: '',
      weight: '0.000',
      gold_weight: '0.000',
      silver_weight: '0.000',
      tunch: '0.00',
      second_tunch: '0.00',
      rate: '0.00',
      comm_on: commOn,
      percentage: (parseFloat(pct) || 0).toFixed(3),
      amount: a.toFixed(2),
      narration: narration.trim(),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">10-Commission</h3>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          {error && <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">A/c Name</label>
            <select value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-slate-900 dark:text-slate-100">
              <option value={0}>-- Select Commission Account --</option>
              {ledgerOptions.map((l) => <option key={l.id} value={l.id}>{l.ledger_name} ({l.group_name})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Comm. On</label>
              <select value={commOn} onChange={(e) => { setCommOn(e.target.value); recalc(e.target.value, pct); }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-slate-900 dark:text-slate-100">
                <option value="BILL_AMOUNT">Bill Amount</option>
                <option value="METAL_VALUE">Metal Value</option>
                <option value="LABOUR">Labour</option>
                <option value="NET_WEIGHT">Net Weight (Rate/g)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">{commOn === 'NET_WEIGHT' ? 'Rate (₹/g)' : 'Percentage (%)'}</label>
              <input type="text" value={pct} onChange={(e) => { setPct(e.target.value); recalc(commOn, e.target.value); }} placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
            <input type="text" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] font-mono font-bold text-right text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
            <input type="text" value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Commission narration..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2 bg-slate-50 dark:bg-white/[0.02]">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
          <button type="button" onClick={handleSave} className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"><Save className="w-3.5 h-3.5" /> Save</button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------
 * 4. Final Amount Dialog (F3)
 * ------------------------------------------------------------------ */
export const FinalAmountModal: React.FC<{
  isOpen: boolean;
  ledgerOptions: LedgerOpt[];
  billTotal: number;
  discount: number;
  cashPaid: number;
  changeToAccountId: number;
  gold: number;
  fine: number;
  onSave: (vals: { discount: number; cashPaid: number; finalAmount: number; changeToAccountId: number; gold: number; fine: number }) => void;
  onCancel: () => void;
}> = ({ isOpen, ledgerOptions, billTotal, discount, cashPaid, changeToAccountId, gold, fine, onSave, onCancel }) => {
  const [discStr, setDiscStr] = useState('0.00');
  const [paidStr, setPaidStr] = useState('0.00');
  const [accId, setAccId] = useState<number>(0);
  const [goldStr, setGoldStr] = useState('0.000');
  const [fineStr, setFineStr] = useState('0.000');
  const [error, setError] = useState<string | null>(null);

  const setWeight = (val: string, set: (v: string) => void) => {
    if (val === '' || /^\d*\.?\d{0,3}$/.test(val)) set(val);
  };

  useEffect(() => {
    if (!isOpen) return;
    setGoldStr(gold.toFixed(3));
    setFineStr(fine.toFixed(3));
    setDiscStr(discount.toFixed(2));
    setPaidStr(cashPaid.toFixed(2));
    setAccId(changeToAccountId || 0);
    setError(null);
  }, [isOpen, discount, cashPaid, changeToAccountId, gold, fine]);

  const d = Math.max(0, parseFloat(discStr) || 0);
  const p = Math.max(0, parseFloat(paidStr) || 0);
  const finalAmt = Math.max(0, billTotal - d);
  const netBal = Math.max(0, finalAmt - p);

  const handleSave = () => {
    if (d > billTotal) { setError('Discount cannot exceed Bill Total.'); return; }
    if (p > 0 && accId <= 0) { setError('Please select Change To A/c for Cash Paid.'); return; }
    onSave({ discount: d, cashPaid: p, finalAmount: finalAmt, changeToAccountId: accId, gold: parseFloat(goldStr) || 0, fine: parseFloat(fineStr) || 0 });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm max-h-[90vh] bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-y-auto">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Final Amount / Adjust</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">F3- Change To Closing Amt</p>
          </div>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 space-y-2 text-xs">
          {error && <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Final Amount</label>
            <input type="text" readOnly value={finalAmt.toFixed(2)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] font-mono font-bold text-right text-blue-700 dark:text-blue-300" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Discount</label>
            <input type="text" value={discStr} onChange={(e) => setDiscStr(e.target.value)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Cash Paid</label>
            <input type="text" value={paidStr} onChange={(e) => setPaidStr(e.target.value)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Net.Bal.</label>
            <input type="text" readOnly value={netBal.toFixed(2)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] font-mono font-bold text-right text-amber-700 dark:text-amber-300" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Gold</label>
            <input type="text" inputMode="decimal" value={goldStr} placeholder="0.000" onChange={(e) => setWeight(e.target.value, setGoldStr)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Fine</label>
            <input type="text" inputMode="decimal" value={fineStr} placeholder="0.000" onChange={(e) => setWeight(e.target.value, setFineStr)}
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-mono text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">Change To A/c</label>
            <select value={accId} onChange={(e) => setAccId(Number(e.target.value))}
              className="w-40 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161b26] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value={0}>-- Select A/c --</option>
              {ledgerOptions.map((l) => <option key={l.id} value={l.id}>{l.ledger_name} ({l.group_name})</option>)}
            </select>
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setPaidStr(finalAmt.toFixed(2))}
              className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              F3- Change To Closing Amt
            </button>
          </div>
        </div>
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2 bg-slate-50 dark:bg-white/[0.02]">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer">Cancel</button>
          <button type="button" onClick={handleSave} className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"><Save className="w-3.5 h-3.5" /> Save</button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  AlertCircle,
  Loader2,
  Printer,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  CheckCircle2,
  Search,
  ChevronDown,
  X,
  CreditCard,
  Download,
  Upload,
  BookOpen,
  Ban,
  Eye,
  MessageCircle,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { notify, confirmDelete } from '../../utils/notify';
import { buildPurchaseVoucherPdf, type PurchaseVoucherPdfData } from '../../utils/reportPdf';
import { focusFirstError } from '../../utils/validation';
import { PurchaseMaterialEntryModal, type MaterialEntryRow } from './PurchaseMaterialEntryModal';
import { removePostedPair } from '../../utils/removePostedPair';
import { PurchasePaymentModal, type PaymentEntryRow } from './PurchasePaymentModal';
import { PurchaseReceiptModal } from './PurchaseReceiptModal';
import { ClosingAmountDialog } from './ClosingAmountDialog';
import {
  BhavModal,
  TransferBalanceModal,
  CommissionModal,
  FinalAmountModal,
  type VoucherAdjustmentItem,
  type AdjustmentCategory,
} from './PurchaseAdjustmentModals';
import {
  fetchLedgerDropdown,
  fetchLedgerBalance,
  fetchLedgerBook,
  fetchNextVoucherNo,
  fetchVoucherSeriesList,
  fetchVoucherBranches,
  fetchPurchaseVoucherMeta,
  fetchItemsApi,
  fetchAdjacentVoucherId,
  createAccountingVoucher,
  updateAccountingVoucher,
  deleteAccountingVoucher,
  cancelAccountingVoucherInvoice,
  fetchAccountingVoucherById,
  whatsappShareDocument,
  type LedgerBalanceResult,
  type LedgerBookEntry,
} from '../../services/api';
import type { ItemRecord } from '../../types';

interface LedgerOption {
  id: number;
  ledger_code: string;
  ledger_name: string;
  group_name: string;
  account_ref_id?: number | null;
  account_type?: string;
  mobile?: string;
  city?: string;
  account_balance_inr?: number;
  account_fine_gold?: number;
  account_fine_silver?: number;
}

interface VoucherRow {
  type: 'Dr' | 'Cr';
  ledger_id: number;
  ledger_name: string;
  sub_account: string;
  debit_amount: string;
  credit_amount: string;
  narration: string;
}

export interface LessEntryRow {
  remarks: string;
  qty: string;
  pc_wt: string;
  wt: string;
}

export interface PurchaseItemRow {
  type: string;
  item_id: number;
  item_name: string;
  remarks: string;
  pieces: string;
  gross_weight: string;
  less_weight: string;
  less_details?: LessEntryRow[];
  net_weight: string;
  unit: string;
  tunch: string;
  wastage: string;
  rate: string;
  dia_wt: string;
  stn_wt: string;
  labour: string;
  labour_on: 'PER_GRAM_NET' | 'PER_GRAM_GROSS' | 'PER_GRAM_FINE' | 'GM' | 'PER_PIECE' | 'FIXED' | 'PERCENTAGE';
  other: string;
  fine_weight: string;
  total_amount: string;
}

interface Props {
  voucherType?: 'PURCHASE' | 'SALE';
  voucherId?: number | null;
  onBack: () => void;
  onSuccess?: () => void;
}

const createBlankRow = (type: 'Dr' | 'Cr' = 'Dr'): VoucherRow => ({
  type,
  ledger_id: 0,
  ledger_name: '',
  sub_account: '',
  debit_amount: '',
  credit_amount: '',
  narration: '',
});

const createBlankPurchaseItem = (defaultUnit = 'GM', type = 'P'): PurchaseItemRow => ({
  type,
  item_id: 0,
  item_name: '',
  remarks: '',
  pieces: '0',
  gross_weight: '',
  less_weight: '0.000',
  net_weight: '0.000',
  unit: 'defaultUnit',
  tunch: '',
  wastage: '0.00',
  rate: '',
  dia_wt: '0.000',
  stn_wt: '0.000',
  labour: '0.00',
  labour_on: 'PER_GRAM_NET',
  other: '0.00',
  fine_weight: '0.000',
  total_amount: '0.00',
});

const normalizeLabourOn = (val?: string | null): PurchaseItemRow['labour_on'] => {
  const up = String(val || 'PER_GRAM_NET').toUpperCase().trim();
  if (up === 'GROSS_WT' || up === 'PER_GRAM_GROSS') return 'PER_GRAM_GROSS';
  if (up === 'FINE_WT' || up === 'PER_GRAM_FINE') return 'PER_GRAM_FINE';
  if (up === 'GM') return 'GM';
  if (up === 'PIECE' || up === 'PER_PIECE') return 'PER_PIECE';
  if (up === 'FIXED') return 'FIXED';
  if (up === 'PERCENTAGE') return 'PERCENTAGE';
  return 'PER_GRAM_NET';
};

const computePurchaseAmounts = (row: PurchaseItemRow) => {
  const gr = parseFloat(row.gross_weight) || 0;
  const less = parseFloat(row.less_weight) || 0;
  const net = Math.max(0, Math.round((gr - less) * 1000) / 1000);
  const tunch = parseFloat(row.tunch) || 0;
  const wstg = parseFloat(row.wastage) || 0;
  const effPurity = tunch + wstg;
  // Legacy rule: per-row Fine is rounded to a whole number.
  const fine = Math.round((net * effPurity) / 100);
  const rate = parseFloat(row.rate) || 0;
  // Rate is entered per kg (old-software convention); convert to per gram.
  const metalAmt = fine * (rate / 1000);
  const labourRate = parseFloat(row.labour) || 0;
  const pcs = parseInt(row.pieces || '1', 10) || 1;
  // Weight-based labour rate (Wt, Gr.Wt, Fine) is entered per kg (old-software convention); convert to per gram.
  const labourRatePerGram = labourRate / 1000;
  const mode = normalizeLabourOn(row.labour_on);
  let labourAmt = 0;
  if (mode === 'PER_GRAM_GROSS') labourAmt = gr * labourRatePerGram;
  else if (mode === 'PER_GRAM_FINE') labourAmt = fine * labourRatePerGram;
  else if (mode === 'GM') labourAmt = net * labourRate;
  else if (mode === 'PER_PIECE') labourAmt = pcs * labourRate;
  else if (mode === 'FIXED') labourAmt = labourRate;
  else if (mode === 'PERCENTAGE') labourAmt = (metalAmt * labourRate) / 100;
  else labourAmt = net * labourRatePerGram;
  const otherAmt = parseFloat(row.other) || 0;
  // Legacy rule: row Total is rounded to a whole number per row.
  const total = Math.round(metalAmt + labourAmt + otherAmt);
  return { net, fine, metalAmt, labourAmt, otherAmt, total };
};

const recalcPurchaseItem = (row: PurchaseItemRow): PurchaseItemRow => {
  const { net, fine, total } = computePurchaseAmounts(row);
  return {
    ...row,
    net_weight: net.toFixed(3),
    fine_weight: fine.toFixed(3),
    total_amount: total.toFixed(2),
  };
};

// Purchase/Sales control accounts are nominal ledgers, not parties.
// They must never be treated as the supplier when resolving the party balance.
const isNominalLedgerGroup = (groupName?: string): boolean =>
  /purchase\s*accounts?|sales\s*accounts?/i.test((groupName || '').trim());

// The old software labels the carried Bal. with the party's last bill before this
// voucher (e.g. "Bal. [276-04/11/26]"), so pick that same entry from the ledger book.
const priorLedgerEntry = (entries: LedgerBookEntry[] | undefined, currentVoucherId: number | null) => {
  const list = Array.isArray(entries) ? entries : [];
  return [...list].reverse().find((e) => !currentVoucherId || Number(e.voucher_id) !== currentVoucherId);
};

const shortDate = (iso?: string): string => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y.slice(2)}` : iso;
};

const SearchablePartySelect: React.FC<{
  value: number;
  options: LedgerOption[];
  onChange: (ledgerId: number) => void;
  hasError?: boolean;
  placeholder?: string;
}> = ({ value, options, onChange, hasError, placeholder = '-- Select Supplier / Account --' }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.id === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = options.filter((o) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      o.ledger_name.toLowerCase().includes(q) ||
      (o.group_name || '').toLowerCase().includes(q) ||
      (o.ledger_code || '').toLowerCase().includes(q) ||
      (o.mobile || '').toLowerCase().includes(q) ||
      (o.city || '').toLowerCase().includes(q)
    );
  });

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left text-xs transition bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 ${hasError
          ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20'
          : 'border-slate-200 dark:border-white/10 hover:border-indigo-400'
          }`}
      >
        <span className="truncate font-medium">
          {selected ? selected.ledger_name : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-72 sm:w-80 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-white/[0.06] flex items-center gap-1.5 bg-slate-50 dark:bg-[#11151e]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search account name, group, mobile..."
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
              <div className="p-3 text-center text-xs text-slate-400">No Records Found</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition flex items-center justify-between gap-2 ${opt.id === value ? 'bg-indigo-50/70 dark:bg-indigo-500/15 font-semibold' : ''
                    }`}
                >
                  <div className="min-w-0">
                    <div className="text-slate-800 dark:text-slate-100 truncate">{opt.ledger_name}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {opt.group_name}
                      {opt.city ? ` • ${opt.city}` : ''}
                      {opt.mobile ? ` • ${opt.mobile}` : ''}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 shrink-0">
                    {opt.ledger_code}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const PurchaseVoucherForm: React.FC<Props> = ({ voucherId: initialVoucherId, onBack, voucherType = 'PURCHASE' }) => {
  const VT = voucherType;
  const isSale = VT === 'SALE';
  const LABEL = isSale ? 'Sale' : 'Purchase';
  const ITEM_TYPE = isSale ? 'S' : 'P';
  const DEF_SERIES = isSale ? 'ESTIMATE' : 'PURCHASE M';
  const navigate = useNavigate();
  const [currentId, setCurrentId] = useState<number | null>(initialVoucherId || null);
  const isEdit = Boolean(currentId);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [creditDays, setCreditDays] = useState<number>(0);
  const [series, setSeries] = useState('');
  const [seriesOptions, setSeriesOptions] = useState<string[]>([]);
  const [seriesOpen, setSeriesOpen] = useState(false);
  const seriesRef = useRef<HTMLDivElement>(null);

  const [branchId, setBranchId] = useState<number>(1);
  const [isFinalVoucher, setIsFinalVoucher] = useState<boolean>(false);
  const [voucherNo, setVoucherNo] = useState<number>(1);
  const [voucherStatus, setVoucherStatus] = useState<string>('NEW');
  const [commonNarration, setCommonNarration] = useState('');

  const [prevId, setPrevId] = useState<number | null>(null);
  const [nextId, setNextId] = useState<number | null>(null);

  // 1. Purchase Item Entry Grid
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItemRow[]>([createBlankPurchaseItem(undefined, ITEM_TYPE)]);

  // 2. Double-entry accounting grid (Dr Purchase Account, Cr Supplier Account)
  const [rows, setRows] = useState<VoucherRow[]>([createBlankRow('Dr'), createBlankRow('Cr')]);
  const [activeRowIndex, setActiveRowIndex] = useState<number>(0);

  // Master data
  const [branches, setBranches] = useState<Array<{ id: number; code: string; name: string; phone?: string }>>([]);
  const [ledgerOptions, setLedgerOptions] = useState<LedgerOption[]>([]);
  const [purchasePartyOptions, setPurchasePartyOptions] = useState<LedgerOption[]>([]);
  const [itemOptions, setItemOptions] = useState<ItemRecord[]>([]);
  const [unitOptions, setUnitOptions] = useState<Array<{ id: number; code: string; name: string }>>([{ id: 1, code: 'GMS', name: 'Grams' }, { id: 2, code: 'GM', name: 'Gram' }, { id: 3, code: 'WT', name: 'Weight' }]);
  const [paymentModes, setPaymentModes] = useState<string[]>(['CASH', 'CARD', 'CHEQUE', 'UPI', 'ONLINE', 'OTHER']);
  const [ledgerBalances, setLedgerBalances] = useState<Record<number, LedgerBalanceResult>>({});
  const [balanceLoading, setBalanceLoading] = useState<Record<number, boolean>>({});
  // Previous ledger entry (bill no + date) that the carried Bal. belongs to, as the old software prints it.
  const [partyPrevEntry, setPartyPrevEntry] = useState<{ ref?: string; date?: string }>({});

  // 3. Material Entry (4-Metal Receipt / 5-Metal Paid)
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [materialInitialMode, setMaterialInitialMode] = useState<'RECEIPT' | 'PAYMENT'>('RECEIPT');
  const [materialEntries, setMaterialEntries] = useState<MaterialEntryRow[]>([]);
  const [materialNarration, setMaterialNarration] = useState('');

  // 4. Receipt (1-Receipt) & Payment Entry Popup (2-Payment)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptEntries, setReceiptEntries] = useState<PaymentEntryRow[]>([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentEntries, setPaymentEntries] = useState<PaymentEntryRow[]>([]);

  // 5. Purchase Bill Preview Popup
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<PurchaseVoucherPdfData | null>(null);
  const [waSending, setWaSending] = useState(false);

  // 6. Manual Less Entry Popup (per Purchase Item row)
  const [lessModalOpen, setLessModalOpen] = useState(false);
  const [lessTargetRowIdx, setLessTargetRowIdx] = useState<number | null>(null);
  const [lessDraftRows, setLessDraftRows] = useState<LessEntryRow[]>([]);

  const createBlankLessRow = (): LessEntryRow => ({
    remarks: '',
    qty: '',
    pc_wt: '',
    wt: '0.000',
  });

  const openLessModalForRow = (idx: number) => {
    const targetRow = purchaseItems[idx];
    const existing = targetRow?.less_details;
    setLessTargetRowIdx(idx);
    setLessDraftRows(
      existing && existing.length > 0
        ? existing.map((r) => ({ ...r }))
        : [createBlankLessRow()]
    );
    setLessModalOpen(true);
  };

  const handleLessDraftChange = (rowIdx: number, field: 'remarks' | 'qty' | 'pc_wt', val: string) => {
    if ((field === 'qty' || field === 'pc_wt') && val !== '' && !/^\d*\.?\d{0,4}$/.test(val)) {
      return;
    }
    setLessDraftRows((prev) =>
      prev.map((r, i) => {
        if (i !== rowIdx) return r;
        const next = { ...r, [field]: val };
        const q = parseFloat(next.qty) || 0;
        const pw = parseFloat(next.pc_wt) || 0;
        next.wt = (q * pw).toFixed(3);
        return next;
      })
    );
  };

  const handleSaveLessModal = () => {
    if (lessTargetRowIdx === null) {
      setLessModalOpen(false);
      return;
    }
    const cleaned = lessDraftRows.filter(
      (r) => r.remarks.trim() !== '' || (parseFloat(r.qty) || 0) > 0 || (parseFloat(r.pc_wt) || 0) > 0
    );
    const totalLessWt = cleaned.reduce((s, r) => s + (parseFloat(r.wt) || 0), 0);

    setPurchaseItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== lessTargetRowIdx) return item;
        return recalcPurchaseItem({
          ...item,
          less_weight: totalLessWt.toFixed(3),
          less_details: cleaned,
        });
      })
    );
    setLessModalOpen(false);
    setLessTargetRowIdx(null);
  };

  const handleCancelLessModal = () => {
    setLessModalOpen(false);
    setLessTargetRowIdx(null);
  };

  const lessDraftTotalQty = lessDraftRows.reduce((s, r) => s + (parseFloat(r.qty) || 0), 0);
  const lessDraftTotalWt = lessDraftRows.reduce((s, r) => s + (parseFloat(r.wt) || 0), 0);

  // 5. Adjustments (3-Adjust, 6-Gold Bhav, 7-Silver Bhav, 8-Transfer, 9-Balance Adjust, 10-Commission) & Final Amount (F3)
  const [adjustments, setAdjustments] = useState<VoucherAdjustmentItem[]>([]);
  const [bhavModalMetal, setBhavModalMetal] = useState<'GOLD' | 'SILVER' | null>(null);
  const [transferModalCat, setTransferModalCat] = useState<'ADJUST' | 'TRANSFER' | 'BALANCE_ADJUST' | null>(null);
  const [commissionModalOpen, setCommissionModalOpen] = useState(false);
  const [finalAmountModalOpen, setFinalAmountModalOpen] = useState(false);
  const [closingDialogOpen, setClosingDialogOpen] = useState(false);
  // Bumped when the closing amount changes cash, so the Final Amount popup re-reads its props.
  const [finalModalKey, setFinalModalKey] = useState(0);
  const [billTaxAmt, setBillTaxAmt] = useState<string>('');
  const [billTaxTouched, setBillTaxTouched] = useState(false);
  const loadedNetAmountRef = useRef<number | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [finalCashPaid, setFinalCashPaid] = useState<number>(0);
  const [finalAccountId, setFinalAccountId] = useState<number>(0);
  const [finalGold, setFinalGold] = useState<number>(0);
  const [finalFine, setFinalFine] = useState<number>(0);
  const [returnSummary, setReturnSummary] = useState<{ gold: number; silver: number; amount: number; pieces: number; weight: number }>({
    gold: 0,
    silver: 0,
    amount: 0,
    pieces: 0,
    weight: 0,
  });
  const importInputRef = useRef<HTMLInputElement>(null);

  const [voucherMeta, setVoucherMeta] = useState<{ account_city?: string; account_mobile?: string; branch_name?: string; branch_phone?: string }>({});

  const [fetchLoading, setFetchLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (seriesRef.current && !seriesRef.current.contains(e.target as Node)) {
        setSeriesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const loadLedgerBalance = useCallback(async (ledgerId: number, excludeVid?: number | null, asOn?: string) => {
    if (!ledgerId || ledgerId <= 0) return;
    setBalanceLoading((prev) => ({ ...prev, [ledgerId]: true }));
    try {
      const data = await fetchLedgerBalance(ledgerId, { asOn, excludeVoucherId: excludeVid || null });
      setLedgerBalances((prev) => ({ ...prev, [ledgerId]: data }));
    } catch {
      // ignore
    } finally {
      setBalanceLoading((prev) => ({ ...prev, [ledgerId]: false }));
    }
  }, []);

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const [leds, purchaseLeds, branchList, seriesRes, metaRes, itemsRes] = await Promise.all([
          fetchLedgerDropdown(),
          fetchLedgerDropdown('purchase').catch(() => []),
          fetchVoucherBranches(),
          fetchVoucherSeriesList(VT),
          fetchPurchaseVoucherMeta(),
          fetchItemsApi({ limit: 500 }).catch(() => ({ items: [] })),
        ]);

        const mapLedgerOption = (l: any): LedgerOption => ({
          id: Number(l.id),
          ledger_code: l.ledger_code || '',
          ledger_name: l.ledger_name || '',
          group_name: l.group_name || '',
          account_ref_id: l.account_ref_id ?? null,
          account_type: l.account_type,
          mobile: l.mobile,
          city: l.city,
          account_balance_inr: l.account_balance_inr !== undefined ? Number(l.account_balance_inr) : undefined,
          account_fine_gold: l.account_fine_gold !== undefined ? Number(l.account_fine_gold) : undefined,
          account_fine_silver: l.account_fine_silver !== undefined ? Number(l.account_fine_silver) : undefined,
        });

        const merged: LedgerOption[] = (Array.isArray(leds) ? leds : []).map(mapLedgerOption);
        const mergedPurchaseParties: LedgerOption[] = (Array.isArray(purchaseLeds) ? purchaseLeds : []).map(mapLedgerOption);

        setLedgerOptions(merged);
        setPurchasePartyOptions(isSale ? [] : mergedPurchaseParties);
        setRows((prev) => {
          const first = prev[0];
          if (!first || first.ledger_id > 0) return prev;
          const targetGroup = isSale ? /sales\s*accounts?/i : /purchase\s*accounts?/i;
          const ctrl = merged.find((l) => targetGroup.test((l.group_name || '').trim()) || targetGroup.test((l.ledger_name || '').trim()));
          if (!ctrl) return prev;
          return prev.map((r, i) => (i === 0 ? { ...r, ledger_id: ctrl.id, ledger_name: ctrl.ledger_name } : r));
        });
        setBranches(branchList.length > 0 ? branchList : [{ id: 1, code: 'HO-RAJ', name: 'Rudra Silver Head Office' }]);
        if (seriesRes.data.length > 0) setSeriesOptions(seriesRes.data);
        if (metaRes.units.length > 0) setUnitOptions(metaRes.units);
        if (metaRes.payment_modes.length > 0) setPaymentModes(metaRes.payment_modes);
        setItemOptions(Array.isArray((itemsRes as any)?.items) ? (itemsRes as any).items : []);
      } catch {
        // ignore
      }
    };
    loadMasters();
  }, []);

  const loadVoucherById = useCallback(async (id: number) => {
    setFetchLoading(true);
    setError(null);
    setSuccessMsg(null);
    setFieldErrors({});
    try {
      const v: any = await fetchAccountingVoucherById(id);
      setCurrentId(id);
      setDate(v.voucher_date || new Date().toISOString().slice(0, 10));
      setCreditDays(Number(v.credit_days || 0));
      setSeries(v.series || DEF_SERIES);
      setBranchId(Number(v.branch_id || 1));
      setIsFinalVoucher(Boolean(Number(v.is_pdc || 0)));
      setVoucherNo(Number(v.voucher_no || 0));
      setVoucherStatus(v.status || 'POSTED');
      setCommonNarration(v.narration || '');
      setMaterialNarration(v.material_narration || '');
      setDiscountAmount(Number(v.discount_amount || 0));
      loadedNetAmountRef.current = Number(v.net_amount || 0);
      setBillTaxTouched(false);
      setBillTaxAmt('');
      setFinalAccountId(Number(v.final_account_id || 0));
      setFinalCashPaid(Number(v.final_cash_paid || 0));
      setFinalGold(Number(v.final_gold || 0));
      setFinalFine(Number(v.final_fine || 0));
      setReturnSummary({
        gold: Number(v.return_summary?.gold || 0),
        silver: Number(v.return_summary?.silver || 0),
        amount: Number(v.return_summary?.amount || 0),
        pieces: Number(v.return_summary?.pieces || 0),
        weight: Number(v.return_summary?.weight || 0),
      });
      setPrevId(v.prev_id ? Number(v.prev_id) : null);
      setNextId(v.next_id ? Number(v.next_id) : null);

      if (Array.isArray(v.adjustments)) {
        setAdjustments(
          v.adjustments.map((a: any) => ({
            adj_category: a.adj_category,
            txn_side: a.txn_side || 'DR',
            account_id: Number(a.account_id || 0),
            account_name: a.account_name || '',
            related_account_name: a.related_account_name || '',
            weight: Number(a.weight || 0).toFixed(3),
            gold_weight: Number(a.gold_weight || 0).toFixed(3),
            silver_weight: Number(a.silver_weight || 0).toFixed(3),
            tunch: Number(a.tunch || 0).toFixed(2),
            second_tunch: Number(a.second_tunch || 0).toFixed(2),
            rate: Number(a.rate || 0).toFixed(2),
            comm_on: a.comm_on || '',
            percentage: Number(a.percentage || 0).toFixed(3),
            amount: Number(a.amount || 0).toFixed(2),
            narration: a.narration || '',
          }))
        );
      } else {
        setAdjustments([]);
      }
      setVoucherMeta({
        account_city: v.account_city || '',
        account_mobile: v.account_mobile || '',
        branch_name: v.branch_name || '',
        branch_phone: v.branch_phone || '',
      });

      if (Array.isArray(v.items) && v.items.length > 0) {
        setPurchaseItems(
          v.items.map((it: any) => ({
            type: String(it.item_type || '').toUpperCase() === 'R' ? 'R' : ITEM_TYPE,
            item_id: Number(it.item_id || 0),
            item_name: it.item_name || it.item_description || '',
            remarks: it.remarks || '',
            pieces: String(it.pieces ?? 1),
            gross_weight: Number(it.gross_weight || 0).toFixed(3),
            less_weight: Number(it.less_weight || 0).toFixed(3),
            net_weight: Number(it.net_weight || 0).toFixed(3),
            unit: it.unit_code || 'GMS',
            tunch: Number(it.purity_touch || 0).toFixed(2),
            wastage: Number(it.wastage_percent || 0).toFixed(2),
            rate: Number(it.metal_rate_per_gram || 0).toFixed(2),
            dia_wt: Number(it.diamond_weight || 0).toFixed(3),
            stn_wt: Number(it.stone_weight || 0).toFixed(3),
            labour: Number(it.labour_rate || 0).toFixed(2),
            labour_on: normalizeLabourOn(it.labour_on),
            other: Number(it.other_amount || 0).toFixed(2),
            fine_weight: Number(it.fine_weight || 0).toFixed(3),
            total_amount: Number(it.total_item_amount || 0).toFixed(2),
          }))
        );
      } else {
        setPurchaseItems([createBlankPurchaseItem(undefined, ITEM_TYPE)]);
      }

      if (Array.isArray(v.material_entries)) {
        setMaterialEntries(
          v.material_entries.map((m: any) => ({
            mode: m.entry_kind === 'METAL_PAYMENT' ? 'PAYMENT' : 'RECEIPT',
            item_id: Number(m.item_id || 0),
            item_name: m.item_name || m.item_description || '',
            metal_type: String(m.metal_type || m.category_metal_type || '').toUpperCase().includes('GOLD') ? 'GOLD' : 'SILVER',
            gross_weight: m.gross_weight !== undefined ? Number(m.gross_weight).toFixed(3) : '',
            tunch: m.purity_touch !== undefined ? Number(m.purity_touch).toFixed(2) : '',
            fine_weight: m.fine_weight !== undefined ? Number(m.fine_weight).toFixed(3) : '',
            rate: m.metal_rate_per_gram !== undefined ? Number(m.metal_rate_per_gram).toFixed(2) : '',
            amount: m.total_item_amount !== undefined ? Number(m.total_item_amount).toFixed(2) : '',
            pieces: m.pieces !== undefined ? String(m.pieces) : '0',
          }))
        );
      } else {
        setMaterialEntries([]);
      }

      if (Array.isArray(v.payment_entries)) {
        const mappedPays: PaymentEntryRow[] = v.payment_entries.map((p: any) => ({
          payment_mode: p.payment_mode || 'CASH',
          ledger_id: Number(p.ledger_id || 0),
          ledger_name: p.ledger_name || '',
          amount: Number(p.amount || 0).toFixed(2),
          metal_type: (p.metal_type || 'INR') as 'INR' | 'GOLD' | 'SILVER',
          batch_no: p.batch_no || '',
          txn_type: p.txn_type || 'PAYMENT',
          narration: p.narration || '',
          expiry_date: p.expiry_date || '',
          approval_code: p.approval_code || '',
          bank_name: p.bank_name || p.ledger_name || '',
          bank_chg_customer: p.bank_chg_customer !== undefined ? Number(p.bank_chg_customer).toFixed(3) : '',
          bank_chg_customer_type: p.bank_chg_customer_type || '',
          bank_chg: p.bank_chg !== undefined ? Number(p.bank_chg).toFixed(3) : '',
          bank_chg_type: p.bank_chg_type || '',
          rate: p.rate !== undefined ? Number(p.rate).toFixed(2) : '',
          tunch: p.tunch !== undefined ? Number(p.tunch).toFixed(2) : '',
          fine: p.fine_weight !== undefined ? Number(p.fine_weight).toFixed(3) : '',
        }));
        setReceiptEntries(mappedPays.filter((p) => p.txn_type === 'RECEIPT'));
        setPaymentEntries(mappedPays.filter((p) => p.txn_type !== 'RECEIPT'));
      } else {
        setReceiptEntries([]);
        setPaymentEntries([]);
      }

      if (Array.isArray(v.entries) && v.entries.length > 0) {
        const mapped: VoucherRow[] = v.entries.map((e: any) => {
          // The form keeps the party on the Cr side; sale postings are mirrored on load.
          const dr = Number((isSale ? e.credit_amount : e.debit_amount) || 0);
          const cr = Number((isSale ? e.debit_amount : e.credit_amount) || 0);
          return {
            type: cr > 0 && dr === 0 ? 'Cr' : 'Dr',
            ledger_id: Number(e.ledger_id),
            ledger_name: e.ledger_name || '',
            sub_account: e.sub_account || '',
            debit_amount: dr > 0 ? dr.toFixed(2) : '',
            credit_amount: cr > 0 ? cr.toFixed(2) : '',
            narration: e.narration || '',
          };
        });
        while (mapped.length < 2) mapped.push(createBlankRow('Cr'));
        setRows(mapped);
        const ids = Array.from(new Set<number>(mapped.map((r) => r.ledger_id).filter((lid) => lid > 0)));
        ids.forEach((lid) => { void loadLedgerBalance(lid, id, v.voucher_date || undefined); });
      } else {
        const targetGroup = isSale ? /sales\s*accounts?/i : /purchase\s*accounts?/i;
    const ctrlLedger = ledgerOptions.find((l) => targetGroup.test((l.group_name || '').trim()) || targetGroup.test((l.ledger_name || '').trim()));
    const defaultDrRow = createBlankRow('Dr');
    if (ctrlLedger) {
      defaultDrRow.ledger_id = ctrlLedger.id;
      defaultDrRow.ledger_name = ctrlLedger.ledger_name;
    }
    setRows([defaultDrRow, createBlankRow('Cr')]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load purchase voucher.');
    } finally {
      setFetchLoading(false);
    }
  }, [loadLedgerBalance]);

  const resetToNew = useCallback(async (preferredSeries?: string) => {
    setCurrentId(null);
    setDate(new Date().toISOString().slice(0, 10));
    setCreditDays(0);
    setIsFinalVoucher(false);
    setVoucherStatus('NEW');
    setCommonNarration('');
    setMaterialEntries([]);
    setMaterialNarration('');
    setReceiptEntries([]);
    setPaymentEntries([]);
    setAdjustments([]);
    setDiscountAmount(0);
    setBillTaxAmt('');
    setBillTaxTouched(false);
    loadedNetAmountRef.current = null;
    setFinalCashPaid(0);
    setFinalAccountId(0);
    setFinalGold(0);
    setFinalFine(0);
    setReturnSummary({ gold: 0, silver: 0, amount: 0, pieces: 0, weight: 0 });
    setPurchaseItems([createBlankPurchaseItem(undefined, ITEM_TYPE)]);
    setVoucherMeta({});
    const targetGroup = isSale ? /sales\s*accounts?/i : /purchase\s*accounts?/i;
    const ctrlLedger = ledgerOptions.find((l) => targetGroup.test((l.group_name || '').trim()) || targetGroup.test((l.ledger_name || '').trim()));
    const defaultDrRow = createBlankRow('Dr');
    if (ctrlLedger) {
      defaultDrRow.ledger_id = ctrlLedger.id;
      defaultDrRow.ledger_name = ctrlLedger.ledger_name;
    }
    setRows([defaultDrRow, createBlankRow('Cr')]);
    setError(null);
    setFieldErrors({});
    setNextId(null);
    try {
      let targetSeries = (preferredSeries || '').trim().toUpperCase();
      if (!targetSeries) {
        const seriesRes = await fetchVoucherSeriesList(VT);
        if (seriesRes.data.length > 0) setSeriesOptions(seriesRes.data);
        targetSeries = seriesRes.default_series || seriesRes.data[0] || DEF_SERIES;
      }
      setSeries(targetSeries);
      const [nextNo, latestPrev] = await Promise.all([
        fetchNextVoucherNo(VT, targetSeries, branchId),
        fetchAdjacentVoucherId(VT, 0, 'prev'),
      ]);
      setVoucherNo(nextNo);
      setPrevId(latestPrev);
    } catch {
      // ignore
    }
  }, [branchId]);

  useEffect(() => {
    if (initialVoucherId) {
      void loadVoucherById(initialVoucherId);
    } else {
      void resetToNew();
    }
  }, [initialVoucherId, loadVoucherById, resetToNew]);

  // F2 = Receipt, F3 = Final Amount / Change To Closing Amt, F5 = Payment.
  useEffect(() => {
    const anyModalOpen = receiptModalOpen || paymentModalOpen || materialModalOpen || finalAmountModalOpen
      || closingDialogOpen || bhavModalMetal !== null || transferModalCat !== null || commissionModalOpen || lessModalOpen || previewOpen;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        if (!anyModalOpen) setReceiptModalOpen(true);
        return;
      }
      if (e.key === 'F5') {
        e.preventDefault();
        if (!anyModalOpen) setPaymentModalOpen(true);
        return;
      }
      if (e.key !== 'F3') return;
      e.preventDefault();
      if (closingDialogOpen) return;
      if (finalAmountModalOpen) setClosingDialogOpen(true);
      else setFinalAmountModalOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [receiptModalOpen, paymentModalOpen, materialModalOpen, finalAmountModalOpen, closingDialogOpen, bhavModalMetal, transferModalCat, commissionModalOpen, lessModalOpen, previewOpen]);

  // Turn the closing amount the user wants into the cash adjustment the Net Balance formula already uses.
  const applyClosingAmount = (closingSigned: number) => {
    const newCash = Number((finalCashPaid + (closingSigned - netBalAmt)).toFixed(2));
    if (newCash < 0) {
      notify.warning('That closing amount needs a negative cash entry, which the Final Amount popup does not allow.');
      return;
    }
    setFinalCashPaid(newCash);
    setFinalModalKey((k) => k + 1);
    setClosingDialogOpen(false);
  };

  const handleSeriesSelectOrChange = async (newSeriesRaw: string, refreshNextNo: boolean) => {
    const val = newSeriesRaw.toUpperCase();
    setSeries(val);
    setFieldErrors((fe) => { const n = { ...fe }; delete n.series; return n; });
    if (refreshNextNo && !isEdit && val.trim()) {
      try {
        const nextNo = await fetchNextVoucherNo(VT, val.trim(), branchId);
        setVoucherNo(nextNo);
      } catch {
        // ignore
      }
    }
  };

  // Purchase Item Grid Handlers
  const addPurchaseItemRow = () => {
    setError(null);
    setPurchaseItems((prev) => [...prev, createBlankPurchaseItem(unitOptions[0]?.code || 'GMS', ITEM_TYPE)]);
  };
  const removePurchaseItemRow = (idx: number) => {
    setError(null);
    setPurchaseItems((prev) => (prev.length <= 1 ? [createBlankPurchaseItem(unitOptions[0]?.code || 'GMS', ITEM_TYPE)] : prev.filter((_, i) => i !== idx)));
  };
  const handlePurchaseItemSelect = (idx: number, itemId: number) => {
    const item = itemOptions.find((it) => Number(it.id) === itemId);
    const defaultRate = isSale
      ? Number((item as any)?.sales_rate || (item as any)?.value_rate || 0)
      : Number((item as any)?.purchase_rate || (item as any)?.value_rate || 0);
    setPurchaseItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        return recalcPurchaseItem({
          ...row,
          item_id: itemId,
          item_name: item?.name || (item as any)?.code || '',
          unit: (item as any)?.unit_code || row.unit,
          rate: (!row.rate || parseFloat(row.rate) === 0) && defaultRate > 0 ? defaultRate.toFixed(2) : row.rate,
          tunch: item?.tunch !== undefined && item?.tunch !== null ? Number(item.tunch).toFixed(2) : row.tunch,
          wastage: item?.default_wastage !== undefined && item?.default_wastage !== null ? Number(item.default_wastage).toFixed(2) : row.wastage,
          labour: item?.default_labour_rate !== undefined && item?.default_labour_rate !== null ? Number(item.default_labour_rate).toFixed(2) : row.labour,
          labour_on: (item as any)?.labour_type ? normalizeLabourOn((item as any).labour_type) : row.labour_on,
        });
      })
    );
  };
  const handlePurchaseItemField = (idx: number, field: keyof PurchaseItemRow, val: string) => {
    const numericFields = ['pieces', 'gross_weight', 'less_weight', 'tunch', 'wastage', 'rate', 'dia_wt', 'stn_wt', 'labour', 'other', 'fine_weight', 'total_amount'];
    if (numericFields.includes(field) && val !== '' && !/^\d*\.?\d{0,3}$/.test(val)) return;
    setPurchaseItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: val };
        if (field === 'total_amount' || field === 'fine_weight') return updated;
        return recalcPurchaseItem(updated);
      })
    );
  };

  // Accounting Grid Handlers
  const addRow = () => setRows((prev) => [...prev, createBlankRow('Cr')]);
  const removeRow = (index: number) => { if (rows.length > 2) setRows((prev) => prev.filter((_, idx) => idx !== index)); };
  const updateRowField = (index: number, key: keyof VoucherRow, value: any) => {
    setRows((prev) => prev.map((r, idx) => (idx === index ? { ...r, [key]: value } : r)));
  };
  const handleTypeChange = (index: number, newType: 'Dr' | 'Cr') => {
    setRows((prev) =>
      prev.map((r, idx) => {
        if (idx !== index) return r;
        const amt = newType === 'Dr' ? r.credit_amount || r.debit_amount : r.debit_amount || r.credit_amount;
        return { ...r, type: newType, debit_amount: newType === 'Dr' ? amt : '', credit_amount: newType === 'Cr' ? amt : '' };
      })
    );
  };
  const handlePartyChange = (index: number, ledgerId: number) => {
    const opt = ledgerOptions.find((o) => o.id === ledgerId);
    setRows((prev) => prev.map((r, idx) => (idx === index ? { ...r, ledger_id: ledgerId, ledger_name: opt?.ledger_name || '' } : r)));
    setActiveRowIndex(index);
    if (ledgerId > 0) void loadLedgerBalance(ledgerId, isEdit ? currentId : null, date || undefined);
  };
  const handleAmountChange = (index: number, side: 'debit' | 'credit', val: string) => {
    if (val !== '' && !/^\d*\.?\d{0,2}$/.test(val)) return;
    setRows((prev) =>
      prev.map((r, idx) => {
        if (idx !== index) return r;
        if (side === 'debit') return { ...r, type: 'Dr', debit_amount: val, credit_amount: '' };
        return { ...r, type: 'Cr', credit_amount: val, debit_amount: '' };
      })
    );
  };

  // Totals & Balance Integration (separate Purchase/Sale rows from Return 'R' rows)
  const regularItemRows = purchaseItems.filter((r) => String(r.type || '').toUpperCase() !== 'R');
  const returnItemRows = purchaseItems.filter((r) => String(r.type || '').toUpperCase() === 'R');
  const isGoldRow = (r: PurchaseItemRow) => {
    const it = itemOptions.find((o) => Number(o.id) === r.item_id);
    return String((it as any)?.metal_type || (it as any)?.category_metal_type || r.item_name || '').toUpperCase().includes('GOLD');
  };

  const itemPiecesTotal = regularItemRows.reduce((s, r) => s + (parseInt(r.pieces || '0', 10) || 0), 0);
  const itemGrossTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.gross_weight) || 0), 0);
  const itemNetTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.net_weight) || 0), 0);
  const itemDiaTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.dia_wt) || 0), 0);
  const itemStnTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.stn_wt) || 0), 0);
  const itemLabourTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.labour) || 0), 0);
  const itemOtherTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.other) || 0), 0);
  const itemFineTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.fine_weight) || 0), 0);
  const itemAmountTotal = regularItemRows.reduce((s, r) => s + (parseFloat(r.total_amount) || 0), 0);
  // Labour / metal amounts derived from the same per-row computation used for the row Total.
  const itemLabourAmtTotal = regularItemRows.reduce((s, r) => s + computePurchaseAmounts(r).labourAmt, 0);
  const itemMetalAmtTotal = regularItemRows.reduce((s, r) => s + computePurchaseAmounts(r).metalAmt, 0);
  const itemMetalValueTotal = Math.max(0, itemAmountTotal - itemLabourAmtTotal - itemOtherTotal);

  const inlineRetGoldGross = returnItemRows.filter(isGoldRow).reduce((s, r) => s + (parseFloat(r.gross_weight) || 0), 0);
  const inlineRetSilverGross = returnItemRows.filter((r) => !isGoldRow(r)).reduce((s, r) => s + (parseFloat(r.gross_weight) || 0), 0);
  const inlineRetGold = returnItemRows.filter(isGoldRow).reduce((s, r) => s + (parseFloat(r.fine_weight) || 0), 0);
  const inlineRetSilver = returnItemRows.filter((r) => !isGoldRow(r)).reduce((s, r) => s + (parseFloat(r.fine_weight) || 0), 0);
  const inlineRetAmt = returnItemRows.reduce((s, r) => s + (parseFloat(r.total_amount) || 0), 0);
  const effectiveReturnSummary = {
    goldGross: inlineRetGoldGross,
    silverGross: inlineRetSilverGross,
    gold: returnSummary.gold + inlineRetGold,
    silver: returnSummary.silver + inlineRetSilver,
    amount: returnSummary.amount + inlineRetAmt,
  };

  const itemGoldGross = regularItemRows
    .filter(isGoldRow)
    .reduce((s, r) => s + (parseFloat(r.gross_weight) || 0), 0);
  const itemSilverGross = Math.max(0, itemGrossTotal - itemGoldGross);

  const itemGoldNet = regularItemRows
    .filter(isGoldRow)
    .reduce((s, r) => s + (parseFloat(r.net_weight) || 0), 0);
  const itemSilverNet = Math.max(0, itemNetTotal - itemGoldNet);

  const itemGoldFine = regularItemRows
    .filter(isGoldRow)
    .reduce((s, r) => s + (parseFloat(r.fine_weight) || 0), 0);
  const itemSilverFine = Math.max(0, itemFineTotal - itemGoldFine);

  const getGridAdj = (cat: 'ADD' | 'LESS' | 'ROUND_OFF') =>
    adjustments.find((a) => a.adj_category === cat);

  const updateGridAdj = (
    cat: 'ADD' | 'LESS' | 'ROUND_OFF',
    field: 'gold_weight' | 'silver_weight' | 'amount',
    val: string
  ) => {
    if (val !== '' && !/^-?\d*\.?\d{0,3}$/.test(val)) return;
    setAdjustments((prev) => {
      const existing = prev.find((a) => a.adj_category === cat) || {
        adj_category: cat,
        txn_side: cat === 'LESS' ? 'CR' : 'DR',
        account_id: 0,
        related_account_name: '',
        weight: '0.000',
        gold_weight: '0.000',
        silver_weight: '0.000',
        tunch: '0.00',
        second_tunch: '0.00',
        rate: '0.00',
        comm_on: '',
        percentage: '0',
        amount: '0.00',
        narration: cat,
      };
      const updated = { ...existing, [field]: val };
      return [...prev.filter((a) => a.adj_category !== cat), updated];
    });
  };

  const addAdj = getGridAdj('ADD');
  const lessAdj = getGridAdj('LESS');
  const roundAdj = getGridAdj('ROUND_OFF');

  const gridAddAmt = parseFloat(addAdj?.amount || '0') || 0;
  const gridLessAmt = parseFloat(lessAdj?.amount || '0') || 0;
  const gridRoundAmt = parseFloat(roundAdj?.amount || '0') || 0;
  const gridAdjustAmt = gridAddAmt - gridLessAmt + gridRoundAmt;
  const gridAdjustGold = (parseFloat(addAdj?.gold_weight || '0') || 0) - (parseFloat(lessAdj?.gold_weight || '0') || 0) + (parseFloat(roundAdj?.gold_weight || '0') || 0);
  const gridAdjustSilver = (parseFloat(addAdj?.silver_weight || '0') || 0) - (parseFloat(lessAdj?.silver_weight || '0') || 0) + (parseFloat(roundAdj?.silver_weight || '0') || 0);

  const otherAdjRows = adjustments.filter((a) => a.adj_category !== 'ADD' && a.adj_category !== 'LESS' && a.adj_category !== 'ROUND_OFF');
  const signedAdjustmentWeight = (a: (typeof adjustments)[number], field: 'gold_weight' | 'silver_weight') => {
    const wt = parseFloat(a[field] || '0') || 0;
    return (a.adj_category === 'ADJUST' || a.adj_category === 'BALANCE_ADJUST') && a.txn_side === 'CR' ? -wt : wt;
  };
  const otherAdjustmentsAmt = otherAdjRows.reduce((s, a) => {
    const amt = parseFloat(a.amount) || 0;
    if ((a.adj_category === 'ADJUST' || a.adj_category === 'BALANCE_ADJUST') && a.txn_side === 'CR') return s - amt;
    return s + amt;
  }, 0);
  const otherAdjustmentsGold = otherAdjRows.reduce((s, a) => s + signedAdjustmentWeight(a, 'gold_weight'), 0);
  const otherAdjustmentsSilver = otherAdjRows.reduce((s, a) => s + signedAdjustmentWeight(a, 'silver_weight'), 0);

  const adjustmentsNetAmount = gridAdjustAmt + otherAdjustmentsAmt;

  const materialNetGold = materialEntries.filter((m) => m.metal_type === 'GOLD').reduce((s, m) => s + (m.mode === 'RECEIPT' ? 1 : -1) * (parseFloat(m.fine_weight) || 0), 0);
  const materialNetSilver = materialEntries.filter((m) => m.metal_type === 'SILVER').reduce((s, m) => s + (m.mode === 'RECEIPT' ? 1 : -1) * (parseFloat(m.fine_weight) || 0), 0);
  const totalReceipt = receiptEntries.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const totalPaid = paymentEntries.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);

  const activePurchaseRows = purchaseItems.filter(
    (it) => it.item_id > 0 || (parseFloat(it.gross_weight) || 0) > 0 || (parseFloat(it.total_amount) || 0) > 0
  );

  const totalDr = rows.reduce((sum, r) => sum + (parseFloat(r.debit_amount) || 0), 0);
  const totalCr = rows.reduce((sum, r) => sum + (parseFloat(r.credit_amount) || 0), 0);
  const grossVoucherTotal = activePurchaseRows.length > 0 ? itemAmountTotal : totalDr;
  // Bill Total carries only ADD / LESS / ROUND OFF; other adjustments are shown and applied separately.
  const billTotalAfterDiscount = Math.max(0, grossVoucherTotal - effectiveReturnSummary.amount - discountAmount + gridAdjustAmt);
  const manualBillTaxValue = parseFloat(billTaxAmt);
  const hasManualBillTax = billTaxTouched && billTaxAmt.trim() !== '' && Number.isFinite(manualBillTaxValue);
  const effectiveVoucherTotal = hasManualBillTax ? Math.max(0, manualBillTaxValue) : billTotalAfterDiscount;
  const outstandingBalance = Math.max(0, effectiveVoucherTotal - totalPaid - finalCashPaid + totalReceipt);
  const difference = Math.abs(totalDr - totalCr);
  const isBalanced = difference < 0.01 && totalDr > 0;

  const activeLedgerId = rows[activeRowIndex]?.ledger_id || rows.find((r) => r.ledger_id > 0)?.ledger_id || 0;
  const activeLedger = ledgerOptions.find((l) => l.id === activeLedgerId);
  const activeBalance = activeLedgerId > 0 ? ledgerBalances[activeLedgerId] : undefined;

  const supplierLedgerId = (() => {
    const groupOf = (id: number) => ledgerOptions.find((l) => l.id === id)?.group_name;
    const isParty = (id: number) => !isNominalLedgerGroup(groupOf(id));
    const partyRow = rows.find((r) => r.type === 'Cr' && r.ledger_id > 0 && isParty(r.ledger_id))
      || rows.find((r) => r.ledger_id > 0 && isParty(r.ledger_id));
    return partyRow?.ledger_id || 0;
  })();
  const supplierLedger = supplierLedgerId > 0 ? ledgerOptions.find((l) => l.id === supplierLedgerId) : undefined;
  const supplierPrevBal = supplierLedgerId > 0 ? ledgerBalances[supplierLedgerId] : undefined;
  const ledgerPrevAmt = Number(supplierPrevBal?.balance || 0);
  const ledgerPrevGold = Number(supplierPrevBal?.fine_gold || 0);
  const ledgerPrevSilver = Number(supplierPrevBal?.fine_silver || 0);
  // Ledger postings carry no metal amounts, so for party ledgers that have a linked
  // account master, fall back to the account's maintained balance for any component
  // the ledger has no value for (mirrors the previous software's party balance).
  const accountPrevAmt = Number(supplierLedger?.account_balance_inr || 0);
  const accountPrevGold = Number(supplierLedger?.account_fine_gold || 0);
  const accountPrevSilver = Number(supplierLedger?.account_fine_silver || 0);
  const prevGoldWithFallback = ledgerPrevGold !== 0 ? ledgerPrevGold : accountPrevGold;
  const prevSilverWithFallback = ledgerPrevSilver !== 0 ? ledgerPrevSilver : accountPrevSilver;
  const prevSignedAmt = ledgerPrevAmt !== 0
    ? (supplierPrevBal?.balance_type === 'CR' ? -ledgerPrevAmt : ledgerPrevAmt)
    : accountPrevAmt;
  const prevGoldBal = prevGoldWithFallback;
  const prevSilverBal = prevSilverWithFallback;

  const billGoldTotal = itemGoldFine - effectiveReturnSummary.gold + gridAdjustGold;
  const billSilverTotal = itemSilverFine - effectiveReturnSummary.silver + gridAdjustSilver;
  // Net Balance convention: Net = Previous Balance + Signed Bill Total + Signed Adjustments.
  // A purchase bill is a credit, so its signed value is negative; add it (never subtract a negative twice).
  const billSign = isSale ? 1 : -1;
  const signedBillGold = billSign * billGoldTotal;
  const signedBillSilver = billSign * billSilverTotal;
  const signedBillAmt = billSign * effectiveVoucherTotal;
  const fineAdjustGold = materialNetGold + otherAdjustmentsGold;
  const fineAdjustSilver = materialNetSilver + otherAdjustmentsSilver;
  const netBalGold = prevGoldBal + signedBillGold + fineAdjustGold;
  const netBalSilver = prevSilverBal + signedBillSilver + fineAdjustSilver;
  const netBalAmt = prevSignedAmt + signedBillAmt + totalPaid + finalCashPaid - totalReceipt + otherAdjustmentsAmt;
  // Signed metal movement this voucher writes to the party ledger.
  const partyFineGoldEffect = signedBillGold + fineAdjustGold;
  const partyFineSilverEffect = signedBillSilver + fineAdjustSilver;

  // Keep the Bal. row in sync with the voucher date and the resolved party ledger.
  useEffect(() => {
    if (supplierLedgerId <= 0) {
      setPartyPrevEntry({});
      return;
    }
    void loadLedgerBalance(supplierLedgerId, currentId, date || undefined);
    let cancelled = false;
    fetchLedgerBook(supplierLedgerId, undefined, date || undefined)
      .then((book) => {
        if (cancelled) return;
        const prior = priorLedgerEntry(book?.entries, currentId);
        setPartyPrevEntry({
          ref: prior?.voucher_no
            ? String(prior.voucher_no)
            : (!prior?.is_opening ? (prior?.reference_no || undefined) : undefined),
          date: prior?.posting_date || undefined,
        });
      })
      .catch(() => { if (!cancelled) setPartyPrevEntry({}); });
    return () => { cancelled = true; };
  }, [supplierLedgerId, date, currentId, loadLedgerBalance]);

  // Saved popup entries shown in the right-side voucher summary (below Round Off).
  // Reuses existing saved state only; values are dynamic, never hardcoded.
  type SavedEntrySummary = { key: string; name: string; detail: string; remove: () => void };
  const savedEntrySummaries: SavedEntrySummary[] = [];
  receiptEntries.forEach((r, i) => {
    const bits = [
      r.payment_mode,
      r.amount ? `₹${r.amount}` : '',
      r.metal_type && r.metal_type !== 'INR' ? r.metal_type : '',
    ].filter(Boolean);
    savedEntrySummaries.push({
      key: `rcpt-${i}`,
      name: 'RECEIPT',
      detail: bits.join(' · '),
      remove: () => {
        setReceiptEntries((prev) => prev.filter((x) => x !== r));
        setRows((prev) => removePostedPair(prev, r, 'Receipt'));
      },
    });
  });
  paymentEntries.forEach((p, i) => {
    const bits = [
      p.payment_mode,
      p.ledger_name,
      p.amount ? `₹${p.amount}` : '',
      p.metal_type && p.metal_type !== 'INR' ? p.metal_name || p.metal_type : '',
    ].filter(Boolean);
    savedEntrySummaries.push({
      key: `pay-${i}`,
      name: 'PAYMENT',
      detail: bits.join(' · '),
      remove: () => {
        setPaymentEntries((prev) => prev.filter((x) => x !== p));
        setRows((prev) => removePostedPair(prev, p, 'Payment'));
      },
    });
  });
  materialEntries.forEach((m, i) => {
    const bits = [`Gwt: ${m.gross_weight || '0.000'}`];
    if (m.fine_weight) bits.push(`Fine: ${m.fine_weight}`);
    if (m.amount) bits.push(`Amt: ₹${m.amount}`);
    savedEntrySummaries.push({
      key: `mat-${i}`,
      name: m.mode === 'RECEIPT' ? 'METAL RECEIPT' : 'METAL PAID',
      detail: bits.join(' · '),
      remove: () => setMaterialEntries((prev) => prev.filter((x) => x !== m)),
    });
  });
  const ADJ_SUMMARY_LABELS: Record<string, string> = {
    ADJUST: 'ADJUST',
    GOLD_BHAV: 'GOLD BHAV',
    SILVER_BHAV: 'SILVER BHAV',
    TRANSFER: 'TRANSFER',
    BALANCE_ADJUST: 'BAL. ADJUST',
    COMMISSION: 'COMMISSION',
  };
  adjustments
    .filter((a) => a.adj_category !== 'ADD' && a.adj_category !== 'LESS' && a.adj_category !== 'ROUND_OFF')
    .forEach((a, i) => {
      const bits: string[] = [];
      if (a.weight) bits.push(`Wt: ${a.weight}`);
      if (a.gold_weight) bits.push(`G: ${a.gold_weight}`);
      if (a.silver_weight) bits.push(`S: ${a.silver_weight}`);
      if (a.rate) bits.push(`Rate: ${a.rate}`);
      if (a.amount) bits.push(`Amt: ₹${a.amount}`);
      savedEntrySummaries.push({
        key: `adj-${i}`,
        name: ADJ_SUMMARY_LABELS[a.adj_category] || a.adj_category,
        detail: bits.join(' · '),
        remove: () => setAdjustments((prev) => prev.filter((x) => x !== a)),
      });
    });
  // 3-Adjust (Final Amount dialog) values are one entry.
  if (discountAmount > 0 || finalCashPaid > 0 || finalGold > 0 || finalFine > 0) {
    savedEntrySummaries.push({
      key: 'final-adjust',
      name: '3-ADJUST',
      detail: [
        discountAmount > 0 ? `Disc: ₹${discountAmount.toFixed(2)}` : '',
        finalCashPaid > 0 ? `Cash: ₹${finalCashPaid.toFixed(2)}` : '',
        finalGold > 0 ? `Gold: ${finalGold.toFixed(3)}` : '',
        finalFine > 0 ? `Fine: ${finalFine.toFixed(3)}` : '',
      ].filter(Boolean).join(' · '),
      remove: () => {
        setDiscountAmount(0);
        setFinalCashPaid(0);
        setFinalGold(0);
        setFinalFine(0);
        setFinalAccountId(0);
      },
    });
  }

  // Delete key removes the selected summary entry, after confirmation.
  const [selectedEntryKey, setSelectedEntryKey] = useState<string | null>(null);
  const selectedEntry = savedEntrySummaries.find((s) => s.key === selectedEntryKey);
  const popupOpen = receiptModalOpen || paymentModalOpen || materialModalOpen || finalAmountModalOpen
    || closingDialogOpen || bhavModalMetal !== null || transferModalCat !== null || commissionModalOpen || lessModalOpen || previewOpen;

  useEffect(() => {
    if (!selectedEntry || popupOpen) return;
    const onKey = async (e: KeyboardEvent) => {
      if (Swal.isVisible()) return;
      if (e.key === 'Escape') {
        setSelectedEntryKey(null);
        return;
      }
      if (e.key !== 'Delete' || e.repeat || e.defaultPrevented) return;
      const target = e.target as HTMLElement;
      if (target.isContentEditable || target.closest('input, textarea, select')) return;
      e.preventDefault();
      const result = await Swal.fire({
        title: 'Delete this entry?',
        text: `${selectedEntry.name}  ${selectedEntry.detail}. Save the voucher afterwards to make this permanent.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e11d48',
        focusCancel: true,
      });
      if (!result.isConfirmed) return;
      selectedEntry.remove();
      setSelectedEntryKey(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Clicking or tabbing anywhere else clears the selection, so Delete never hits a forgotten row.
  useEffect(() => {
    if (!selectedEntryKey) return;
    const clear = (e: Event) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-summary-entry], .swal2-container')) setSelectedEntryKey(null);
    };
    document.addEventListener('mousedown', clear);
    document.addEventListener('focusin', clear);
    return () => {
      document.removeEventListener('mousedown', clear);
      document.removeEventListener('focusin', clear);
    };
  }, [selectedEntryKey]);

  useEffect(() => {
    const storedNet = loadedNetAmountRef.current;
    if (storedNet !== null) {
      loadedNetAmountRef.current = null;
      // Older saves persisted (Bill Total + other adjustments) as net_amount; treat that
      // stored value as derived, not as a manual Bill+Tax override.
      const legacyStoredNet = billTotalAfterDiscount + otherAdjustmentsAmt;
      if (Math.abs(storedNet - billTotalAfterDiscount) >= 0.005 && Math.abs(storedNet - legacyStoredNet) >= 0.005) {
        setBillTaxAmt(storedNet.toFixed(2));
        setBillTaxTouched(true);
        return;
      }
    }
    if (!billTaxTouched) setBillTaxAmt(billTotalAfterDiscount.toFixed(2));
  }, [billTotalAfterDiscount, otherAdjustmentsAmt, billTaxTouched]);

  const balIndicator = (val: number) => (Math.abs(val) < 0.005 ? 'Nil' : val < 0 ? 'Credit' : 'Debit');

  const syncAccountingFromItemsAndPayments = (nextItemsTotal: number, nextPayments: PaymentEntryRow[], nextReceipts: PaymentEntryRow[] = receiptEntries) => {
    if (nextItemsTotal <= 0) return;
    setRows((prev) => {
      const drRow = prev.find((r) => r.type === 'Dr') || createBlankRow('Dr');
      const crRow = prev.find((r) => r.type === 'Cr') || createBlankRow('Cr');
      const base: VoucherRow[] = [
        { ...drRow, type: 'Dr', debit_amount: nextItemsTotal.toFixed(2), credit_amount: '' },
        { ...crRow, type: 'Cr', credit_amount: nextItemsTotal.toFixed(2), debit_amount: '' },
      ];
      nextPayments.forEach((p) => {
        const amt = parseFloat(p.amount) || 0;
        if (amt > 0 && p.ledger_id > 0 && crRow.ledger_id > 0) {
          base.push({
            type: 'Dr',
            ledger_id: crRow.ledger_id,
            ledger_name: crRow.ledger_name,
            sub_account: '',
            debit_amount: amt.toFixed(2),
            credit_amount: '',
            narration: p.narration || `Payment (${p.payment_mode})`,
          });
          base.push({
            type: 'Cr',
            ledger_id: p.ledger_id,
            ledger_name: p.ledger_name,
            sub_account: '',
            debit_amount: '',
            credit_amount: amt.toFixed(2),
            narration: p.narration || `Payment (${p.payment_mode})`,
          });
        }
      });
      nextReceipts.forEach((rc) => {
        const amt = parseFloat(rc.amount) || 0;
        if (amt > 0 && rc.ledger_id > 0 && crRow.ledger_id > 0) {
          base.push({
            type: 'Dr',
            ledger_id: rc.ledger_id,
            ledger_name: rc.ledger_name,
            sub_account: '',
            debit_amount: amt.toFixed(2),
            credit_amount: '',
            narration: rc.narration || `Receipt (${rc.payment_mode})`,
          });
          base.push({
            type: 'Cr',
            ledger_id: crRow.ledger_id,
            ledger_name: crRow.ledger_name,
            sub_account: '',
            debit_amount: '',
            credit_amount: amt.toFixed(2),
            narration: rc.narration || `Receipt (${rc.payment_mode})`,
          });
        }
      });
      return base;
    });
  };

  const validate = (overrideRows?: VoucherRow[]): boolean => {
    const targetRows = overrideRows || rows;
    const targetDr = targetRows.reduce((sum, r) => sum + (parseFloat(r.debit_amount) || 0), 0);
    const targetCr = targetRows.reduce((sum, r) => sum + (parseFloat(r.credit_amount) || 0), 0);
    const targetDiff = Math.abs(targetDr - targetCr);
    const targetBalanced = targetDiff < 0.01 && targetDr > 0;

    const errs: Record<string, string> = {};
    if (!date) errs.date = 'This field is required.';
    if (!series.trim()) errs.series = 'This field is required.';
    if (!voucherNo || voucherNo <= 0) errs.voucherNo = 'Bill No. must be greater than zero.';
    const selectedAccountId = targetRows.find((r) => r.type === 'Cr' && r.ledger_id > 0)?.ledger_id || 0;
    if (selectedAccountId <= 0) errs.account = `Please select a valid ${LABEL} Account.`;

    for (let i = 0; i < purchaseItems.length; i++) {
      const it = purchaseItems[i];
      const hasValues = (parseFloat(it.gross_weight) || 0) > 0 || (parseFloat(it.total_amount) || 0) > 0;
      if (hasValues && it.item_id <= 0) {
        errs.purchaseItems = `Item Row ${i + 1}: Please select an Item Name.`;
        break;
      }
    }

    const populated = targetRows.filter((r) => r.ledger_id > 0 && ((parseFloat(r.debit_amount) || 0) > 0 || (parseFloat(r.credit_amount) || 0) > 0));
    const hasPurchaseItemsOrMaterial =
      purchaseItems.some((it) => it.item_id > 0) || materialEntries.length > 0;

    // Sale postings are built by the server from the party, amount and payments.
    if (!isSale && populated.length > 0) {
      if (populated.length < 2 && !hasPurchaseItemsOrMaterial) {
        errs.rows = 'At least 1 Debit row and 1 Credit row with valid accounts and amounts are required.';
      } else if (populated.length >= 2 && (targetDr <= 0 || targetCr <= 0)) {
        errs.rows = 'Total Debit and Total Credit must be greater than zero.';
      } else if (populated.length >= 2 && !targetBalanced) {
        errs.rows = `Debit (₹${targetDr.toFixed(2)}) must equal Credit (₹${targetCr.toFixed(2)}). Difference: ₹${targetDiff.toFixed(2)}`;
      }
    } else if (!hasPurchaseItemsOrMaterial && !(isSale && populated.length > 0)) {
      errs.rows = 'Please add at least 1 item.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      const firstMsg = Object.values(errs)[0];
      setError(firstMsg);
      notify.warning(firstMsg);
      focusFirstError();
      return false;
    }
    return true;
  };

  const handleSave = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (saving) return;
    setError(null);
    setSuccessMsg(null);

    let effectiveRows = rows;
    if (activePurchaseRows.length > 0 && effectiveVoucherTotal > 0 && (totalDr === 0 && totalCr === 0 || Math.abs(totalDr - totalCr) < 0.01)) {
      let drRow = rows.find((r) => r.type === 'Dr' && r.ledger_id > 0);
      if (!drRow) {
        const targetGroup = isSale ? /sales\s*accounts?/i : /purchase\s*accounts?/i;
        const ctrl = ledgerOptions.find((l) => targetGroup.test((l.group_name || '').trim()) || targetGroup.test((l.ledger_name || '').trim()));
        if (ctrl) {
          drRow = { ...createBlankRow('Dr'), ledger_id: ctrl.id, ledger_name: ctrl.ledger_name };
        }
      }
      const crRow = rows.find((r) => r.type === 'Cr' && r.ledger_id > 0);
      if (drRow && crRow && (totalDr === 0 && totalCr === 0 || Math.abs(totalDr - (effectiveVoucherTotal + totalPaid + totalReceipt)) > 0.01)) {
        const rebuilt: VoucherRow[] = [
          { ...drRow, type: 'Dr', debit_amount: effectiveVoucherTotal.toFixed(2), credit_amount: '' },
          { ...crRow, type: 'Cr', credit_amount: effectiveVoucherTotal.toFixed(2), debit_amount: '' },
        ];
        paymentEntries.forEach((p) => {
          const amt = parseFloat(p.amount) || 0;
          if (amt > 0 && p.ledger_id > 0) {
            rebuilt.push({ type: 'Dr', ledger_id: crRow.ledger_id, ledger_name: crRow.ledger_name, sub_account: '', debit_amount: amt.toFixed(2), credit_amount: '', narration: p.narration || `Payment (${p.payment_mode})` });
            rebuilt.push({ type: 'Cr', ledger_id: p.ledger_id, ledger_name: p.ledger_name, sub_account: '', debit_amount: '', credit_amount: amt.toFixed(2), narration: p.narration || `Payment (${p.payment_mode})` });
          }
        });
        receiptEntries.forEach((rc) => {
          const amt = parseFloat(rc.amount) || 0;
          if (amt > 0 && rc.ledger_id > 0) {
            rebuilt.push({ type: 'Dr', ledger_id: rc.ledger_id, ledger_name: rc.ledger_name, sub_account: '', debit_amount: amt.toFixed(2), credit_amount: '', narration: rc.narration || `Receipt (${rc.payment_mode})` });
            rebuilt.push({ type: 'Cr', ledger_id: crRow.ledger_id, ledger_name: crRow.ledger_name, sub_account: '', debit_amount: '', credit_amount: amt.toFixed(2), narration: rc.narration || `Receipt (${rc.payment_mode})` });
          }
        });
        effectiveRows = rebuilt;
        setRows(effectiveRows);
      }
    }

    if (!validate(effectiveRows)) return;

    setSaving(true);
    try {
      const validEntries = effectiveRows
        .filter((r) => r.ledger_id > 0 && ((parseFloat(r.debit_amount) || 0) > 0 || (parseFloat(r.credit_amount) || 0) > 0))
        .map((r) => ({
          ledger_id: r.ledger_id,
          sub_account: r.sub_account.trim() || null,
          debit_amount: parseFloat(r.debit_amount) || 0,
          credit_amount: parseFloat(r.credit_amount) || 0,
          narration: r.narration.trim() || commonNarration.trim() || '',
        }));

      const validPurchaseItems = purchaseItems
        .filter((it) => it.item_id > 0)
        .map((it) => ({
          type: String(it.type || '').toUpperCase() === 'R' ? 'R' : (isSale ? 'S' : it.type),
          item_id: it.item_id,
          remarks: it.remarks.trim(),
          pieces: parseInt(it.pieces || '1', 10) || 1,
          gross_weight: parseFloat(it.gross_weight) || 0,
          less_weight: parseFloat(it.less_weight) || 0,
          unit: it.unit,
          tunch: parseFloat(it.tunch) || 0,
          wastage: parseFloat(it.wastage) || 0,
          rate: parseFloat(it.rate) || 0,
          dia_wt: parseFloat(it.dia_wt) || 0,
          stn_wt: parseFloat(it.stn_wt) || 0,
          labour: parseFloat(it.labour) || 0,
          labour_on: it.labour_on,
          other: parseFloat(it.other) || 0,
          fine_weight: parseFloat(it.fine_weight) || 0,
          total_amount: parseFloat(it.total_amount) || 0,
        }));

      const trimmedSeries = series.trim().toUpperCase();
      const groupOfLedger = (id: number) => ledgerOptions.find((l) => l.id === id)?.group_name;
      const supplierLedgerFromGrid =
        effectiveRows.find((r) => r.type === 'Cr' && r.ledger_id > 0 && !isNominalLedgerGroup(groupOfLedger(r.ledger_id)))?.ledger_id
        || effectiveRows.find((r) => r.type === 'Cr' && r.ledger_id > 0)?.ledger_id
        || 0;
      const supplierOptForSave =
        purchasePartyOptions.find((l) => l.id === supplierLedgerFromGrid)
        || ledgerOptions.find((l) => l.id === supplierLedgerFromGrid);
      const payload: any = {
        voucher_type: VT,
        voucher_date: date,
        series: trimmedSeries,
        voucher_no: voucherNo,
        branch_id: branchId,
        is_pdc: isFinalVoucher ? 1 : 0,
        credit_days: creditDays,
        account_id: supplierOptForSave?.account_ref_id || null,
        supplier_ledger_id: supplierLedgerFromGrid || null,
        party_fine_gold: Number(partyFineGoldEffect.toFixed(3)),
        party_fine_silver: Number(partyFineSilverEffect.toFixed(3)),
        gross_amount: Number(grossVoucherTotal.toFixed(2)),
        discount_amount: Number(discountAmount.toFixed(2)),
        adjustment_amount: Number(adjustmentsNetAmount.toFixed(2)),
        final_account_id: finalAccountId || null,
        final_cash_paid: Number(finalCashPaid.toFixed(2)),
        final_gold: Number(finalGold.toFixed(3)),
        final_fine: Number(finalFine.toFixed(3)),
        amount: Number(effectiveVoucherTotal.toFixed(2)),
        net_amount: Number(effectiveVoucherTotal.toFixed(2)),
        narration: commonNarration.trim(),
        material_narration: materialNarration.trim() || null,
        purchase_items: validPurchaseItems,
        adjustments: adjustments.map((a) => ({
          adj_category: a.adj_category,
          txn_side: a.txn_side || 'DR',
          account_id: a.account_id || null,
          account_name: a.account_name || '',
          related_account_name: a.related_account_name || '',
          weight: parseFloat(a.weight) || 0,
          gold_weight: parseFloat(a.gold_weight) || 0,
          silver_weight: parseFloat(a.silver_weight) || 0,
          tunch: parseFloat(a.tunch) || 0,
          second_tunch: parseFloat(a.second_tunch) || 0,
          rate: parseFloat(a.rate) || 0,
          comm_on: a.comm_on || '',
          percentage: parseFloat(a.percentage) || 0,
          amount: parseFloat(a.amount) || 0,
          narration: a.narration || '',
        })),
        material_entries: materialEntries.map((m) => ({
          mode: m.mode,
          item_id: m.item_id,
          item_name: m.item_name,
          metal_type: m.metal_type,
          gross_weight: parseFloat(m.gross_weight) || 0,
          tunch: parseFloat(m.tunch) || 0,
          fine_weight: parseFloat(m.fine_weight) || 0,
          rate: parseFloat(m.rate) || 0,
          amount: parseFloat(m.amount) || 0,
          pieces: parseInt(m.pieces || '0', 10) || 0,
        })),
        payment_entries: [...paymentEntries, ...receiptEntries].map((p) => ({
          payment_mode: p.payment_mode,
          ledger_id: p.ledger_id,
          amount: parseFloat(p.amount) || 0,
          metal_type: p.metal_type,
          batch_no: p.batch_no.trim(),
          txn_type: p.txn_type,
          narration: p.narration.trim(),
          expiry_date: p.expiry_date || null,
          approval_code: p.approval_code.trim(),
          bank_name: (p.bank_name || p.ledger_name || '').trim(),
          bank_chg_customer: parseFloat(p.bank_chg_customer || '0') || 0,
          bank_chg_customer_type: (p.bank_chg_customer_type || '').trim(),
          bank_chg: parseFloat(p.bank_chg || '0') || 0,
          bank_chg_type: (p.bank_chg_type || '').trim(),
          rate: parseFloat(p.rate || '0') || 0,
          tunch: parseFloat(p.tunch || '0') || 0,
          fine_weight: parseFloat(p.fine || '0') || 0,
        })),
        entries: validEntries,
      };

      if (!seriesOptions.includes(trimmedSeries)) {
        setSeriesOptions((prev) => [...prev, trimmedSeries]);
      }

      if (isEdit && currentId) {
        await updateAccountingVoucher(currentId, payload);
        const msg = `${LABEL} Voucher ${trimmedSeries}/${voucherNo} updated successfully!`;
        setSuccessMsg(msg);
        notify.success(msg);
        await loadVoucherById(currentId);
      } else {
        const res: any = await createAccountingVoucher(payload);
        const createdId = Number(res.voucher_id);
        const createdNo = Number(res.voucher_no || voucherNo);
        const msg = `${LABEL} Voucher ${trimmedSeries}/${createdNo} saved successfully!`;
        setSuccessMsg(msg);
        notify.success(msg);
        if (createdId > 0) await loadVoucherById(createdId);
      }
    } catch (err: any) {
      const msg = err.message || `Failed to save ${LABEL.toLowerCase()} voucher.`;
      setError(msg);
      notify.error(err, msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentId || saving) return;
    const result = await Swal.fire({
      title: `Delete ${LABEL} Voucher?`,
      text: `Cancel ${LABEL} ${series}/${voucherNo}? All corresponding ledger postings will be reversed.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    });
    if (!result.isConfirmed) return;

    setSaving(true);
    setError(null);
    try {
      await deleteAccountingVoucher(currentId);
      Swal.fire({ icon: 'success', title: 'Deleted!', text: `${LABEL} ${series}/${voucherNo} deleted and ledger postings reversed.`, timer: 1600, showConfirmButton: false });
      const fallbackId = prevId || nextId;
      if (fallbackId) await loadVoucherById(fallbackId);
      else await resetToNew(series);
    } catch (err: any) {
      setError(err.message || 'Failed to delete purchase voucher.');
    } finally {
      setSaving(false);
    }
  };

  const handleNavigate = async (direction: 'prev' | 'next') => {
    if (fetchLoading || saving) return;
    const targetId = direction === 'prev' ? prevId : nextId;
    if (targetId) { await loadVoucherById(targetId); return; }
    const fetchedId = await fetchAdjacentVoucherId(VT, currentId || 0, direction);
    if (fetchedId) await loadVoucherById(fetchedId);
  };

  const handleCancelInvoice = async () => {
    if (!currentId || saving || voucherStatus === 'CANCELLED') return;
    const confirmed = await confirmDelete(
      `Cancel ${LABEL} Invoice?`,
      `Mark ${LABEL} ${series}/${voucherNo} as CANCELLED and reverse all ledger & inventory postings?`
    );
    if (!confirmed) return;
    setSaving(true);
    try {
      await cancelAccountingVoucherInvoice(currentId);
      notify.success(`${LABEL} ${series}/${voucherNo} cancelled successfully.`);
      await loadVoucherById(currentId);
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to cancel purchase invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportItems = () => {
    const active = purchaseItems.filter((it) => it.item_id > 0);
    if (active.length === 0) {
      notify.warning('No purchase items to export.');
      return;
    }
    const headers = ['Type', 'Item Name', 'Remarks', 'Pc', 'Gr.Wt.', 'Less', 'Net.Wt.', 'Unit', 'Tunch', 'Wstg', 'Rate', 'Dia.Wt.', 'Stn.Wt.', 'Labour', 'On', 'Other', 'Fine', 'Total'];
    const csvRows = [
      headers.join(','),
      ...active.map((it) =>
        [
          it.type,
          `"${(it.item_name || '').replace(/"/g, '""')}"`,
          `"${(it.remarks || '').replace(/"/g, '""')}"`,
          it.pieces,
          it.gross_weight,
          it.less_weight,
          it.net_weight,
          it.unit,
          it.tunch,
          it.wastage,
          it.rate,
          it.dia_wt,
          it.stn_wt,
          it.labour,
          it.labour_on,
          it.other,
          it.fine_weight,
          it.total_amount,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `purchase-${(series || 'PUR').replace(/\s+/g, '_')}-${voucherNo || 'new'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify.success(`Exported ${active.length} item(s) to CSV.`);
  };

  const handleImportItems = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        notify.warning('CSV file must have a header row and at least one data row.');
        return;
      }
      const imported: PurchaseItemRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length < 5) continue;
        const matchedItem = itemOptions.find((o) => o.name.toLowerCase() === (cols[1] || '').toLowerCase());
        if (!matchedItem) continue;
        const row: PurchaseItemRow = {
          type: ITEM_TYPE,
          item_id: Number(matchedItem.id),
          item_name: matchedItem.name,
          remarks: cols[2] || '',
          pieces: cols[3] || '1',
          gross_weight: cols[4] || '',
          less_weight: cols[5] || '',
          net_weight: cols[6] || '',
          unit: (cols[7] as PurchaseItemRow['unit']) || 'Gram',
          tunch: cols[8] || '',
          wastage: cols[9] || '',
          rate: cols[10] || '',
          dia_wt: cols[11] || '',
          stn_wt: cols[12] || '',
          labour: cols[13] || '',
          labour_on: (cols[14] as PurchaseItemRow['labour_on']) || 'Pcs',
          other: cols[15] || '',
          fine_weight: cols[16] || '',
          total_amount: cols[17] || '',
        };
        imported.push(recalcPurchaseItem(row));
      }
      if (imported.length === 0) {
        notify.warning('No matching items found in CSV. Ensure Item Name matches Item Master.');
        return;
      }
      setPurchaseItems((prev) => {
        const existing = prev.filter((p) => p.item_id > 0);
        const merged = [...existing, ...imported];
        const nextTotal = merged.reduce((s, r) => s + (parseFloat(r.total_amount) || 0), 0);
        syncAccountingFromItemsAndPayments(nextTotal, paymentEntries, receiptEntries);
        return merged;
      });
      notify.success(`Imported ${imported.length} purchase item(s).`);
    } catch (err: any) {
      notify.error(err, 'Failed to import CSV.');
    }
  };

  const buildCurrentPurchasePdfData = async (): Promise<PurchaseVoucherPdfData> => {
    const groupOf = (id: number) => ledgerOptions.find((l) => l.id === id)?.group_name;
    const supplierRow = rows.find((r) => r.type === 'Cr' && r.ledger_id > 0 && !isNominalLedgerGroup(groupOf(r.ledger_id)))
      || rows.find((r) => r.ledger_id > 0 && !isNominalLedgerGroup(groupOf(r.ledger_id)))
      || rows.find((r) => r.ledger_id > 0);
    const supplierOpt = supplierRow ? ledgerOptions.find((l) => l.id === supplierRow.ledger_id) : undefined;
    const currentBranch = branches.find((b) => b.id === branchId);

    const activeItems = purchaseItems.filter((it) => it.item_id > 0);
    const printItems =
      activeItems.length > 0
        ? activeItems.map((it) => ({
          type: it.type || ITEM_TYPE,
          description: `${it.item_name}${it.remarks ? `\n${it.remarks}` : ''}`,
          stamp: '',
          gross_weight: parseFloat(it.gross_weight) || 0,
          less_weight: parseFloat(it.less_weight) || 0,
          net_weight: parseFloat(it.net_weight) || 0,
          tunch: parseFloat(it.tunch) || 0,
          wastage: parseFloat(it.wastage) || 0,
          pieces: parseInt(it.pieces || '0', 10) || 0,
          labour: parseFloat(it.labour) || 0,
          silver: parseFloat(it.fine_weight) || 0,
          amount: parseFloat(it.total_amount) || 0,
        }))
        : materialEntries.length > 0
          ? materialEntries.map((m) => ({
            description: `${m.item_name || 'Metal'} (${m.mode === 'RECEIPT' ? 'Receipt' : 'Paid'})`,
            stamp: m.metal_type,
            gross_weight: parseFloat(m.gross_weight) || 0,
            less_weight: 0,
            net_weight: parseFloat(m.gross_weight) || 0,
            tunch: parseFloat(m.tunch) || 0,
            wastage: 0,
            pieces: parseInt(m.pieces || '0', 10) || 0,
            labour: 0,
            silver: parseFloat(m.fine_weight) || 0,
            amount: parseFloat(m.amount) || 0,
          }))
          : rows
            .filter((r) => r.ledger_id > 0 && (parseFloat(r.debit_amount) || 0) > 0)
            .map((r) => ({
              description: r.sub_account ? `${r.ledger_name} (${r.sub_account})` : r.ledger_name,
              stamp: '—',
              gross_weight: 0,
              less_weight: 0,
              net_weight: 0,
              tunch: 0,
              wastage: 0,
              pieces: 0,
              labour: 0,
              silver: 0,
              amount: parseFloat(r.debit_amount) || 0,
            }));

    const prevBal = Math.abs(prevSignedAmt);
    const prevType = prevSignedAmt >= 0 ? 'DR' : 'CR';
    const signedPrev = prevSignedAmt;
    const signedClosing = signedPrev + billSign * effectiveVoucherTotal + totalPaid;

    // Old print labels the carried balance with the party's previous ledger reference
    // (voucher / bill no + date), so fetch the last entry up to the voucher date.
    let balRef: string | undefined;
    let balDate: string | undefined;
    if (supplierRow?.ledger_id) {
      try {
        const book = await fetchLedgerBook(supplierRow.ledger_id, undefined, date || undefined);
        const prior = priorLedgerEntry(book?.entries, currentId);
        if (prior) {
          balRef = prior.voucher_no
            ? String(prior.voucher_no)
            : (!prior.is_opening ? (prior.reference_no || undefined) : undefined);
          balDate = prior.posting_date || undefined;
        }
      } catch {
        // Fall back to the voucher date when the ledger book cannot be loaded.
      }
    }

    return {
      company_name: 'RUDRA SILVER ORNAMENTS',
      company_phone: voucherMeta.branch_phone || currentBranch?.phone || '9876543210',
      supplier_name: supplierOpt?.ledger_name || supplierRow?.ledger_name || '—',
      supplier_city: voucherMeta.account_city || supplierOpt?.city || '',
      supplier_phone: voucherMeta.account_mobile || supplierOpt?.mobile || '',
      voucher_no: voucherNo || 'NEW',
      series: series || DEF_SERIES,
      voucher_date: date,
      bal_date: balDate,
      bal_ref: balRef,
      narration: commonNarration || materialNarration,
      items: printItems,
      ledger_balance: {
        opening_or_prev: prevBal,
        opening_type: prevType,
        current_amount: effectiveVoucherTotal,
        closing_balance: Math.abs(signedClosing),
        closing_type: signedClosing >= 0 ? 'DR' : 'CR',
        net_amount_signed: netBalAmt,
        fine_gold: netBalGold,
        fine_silver: netBalSilver,
        prev_silver: prevSilverBal,
      },
    };
  };

  const handleOpenPreview = async () => {
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const data = await buildCurrentPurchasePdfData();
      setPreviewData(data);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePreviewDownloadPdf = () => {
    if (!previewData) return;
    const doc = buildPurchaseVoucherPdf(previewData);
    doc.save(`${LABEL}_${previewData.series || 'PURCHASE'}_${previewData.voucher_no}.pdf`);
  };

  const handlePreviewPrint = () => {
    if (!previewData) return;
    window.print();
  };

  const handlePreviewWhatsApp = async () => {
    if (!previewData) return;
    let to = String(previewData.supplier_phone || '').trim();
    if (!to) {
      const prompt = await Swal.fire({
        title: 'Recipient WhatsApp Number',
        input: 'tel',
        inputLabel: 'Enter 10-digit mobile number (e.g. 9876543210)',
        inputPlaceholder: '9876543210',
        showCancelButton: true,
        confirmButtonText: 'Send on WhatsApp',
        confirmButtonColor: '#059669',
        inputValidator: (val) => {
          const digits = (val || '').replace(/\D/g, '');
          if (digits.length < 10) return 'Please enter a valid 10-digit mobile number.';
          return null;
        },
      });
      if (!prompt.isConfirmed || !prompt.value) return;
      to = String(prompt.value).replace(/\D/g, '');
    }

    setWaSending(true);
    try {
      const doc = buildPurchaseVoucherPdf(previewData);
      const pdfBase64 = doc.output('datauristring').split(',')[1] || '';
      const msg = `Rudra Silver ${LABEL} Bill #${previewData.voucher_no} (${previewData.series || 'PURCHASE'}) | Party: ${previewData.supplier_name} | Bill Amount: Rs.${effectiveVoucherTotal.toFixed(2)}`;
      const res = await whatsappShareDocument({
        to,
        message: msg,
        pdfBase64,
        fileName: `${LABEL}_${previewData.series || 'PURCHASE'}_${previewData.voucher_no}.pdf`,
      });
      if (res.success) {
        notify.success(res.message || `${LABEL} bill PDF sent via WhatsApp.`);
      } else {
        notify.error(new Error(res.message || 'WhatsApp send failed.'), 'WhatsApp send failed.');
      }
    } catch (err: any) {
      notify.error(err, 'Failed to share purchase bill on WhatsApp.');
    } finally {
      setWaSending(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d] p-4 md:p-6">
      <div className="max-w-[1400px] mx-auto space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Back to Vouchers">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{LABEL} Voucher</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-400 font-mono">
              {series || DEF_SERIES}/{voucherNo}
            </span>
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold ${voucherStatus === 'NEW' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
              : voucherStatus === 'CANCELLED' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
              }`}>{voucherStatus}</span>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName?.toLowerCase() !== 'textarea') {
              e.preventDefault();
            }
          }}
          noValidate
          className="space-y-4"
        >
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" /><span>{successMsg}</span>
            </div>
          )}

          {/* Header Card */}
          <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-start">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Date <span className="text-rose-500">*</span></label>
                <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setFieldErrors((fe) => { const n = { ...fe }; delete n.date; return n; }); }}
                  className={`w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${fieldErrors.date ? 'border-rose-400' : 'border-slate-200 dark:border-white/10'}`} />
                {fieldErrors.date && <p className="text-rose-500 text-[11px] mt-1">{fieldErrors.date}</p>}
              </div>

              <div ref={seriesRef} className="relative">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Series <span className="text-rose-500">*</span></label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={series}
                    maxLength={20}
                    onFocus={() => setSeriesOpen(true)}
                    onChange={(e) => { void handleSeriesSelectOrChange(e.target.value, false); }}
                    onBlur={() => { if (!isEdit && series.trim()) void handleSeriesSelectOrChange(series.trim(), true); }}
                    placeholder={DEF_SERIES}
                    className={`w-full pl-3 pr-8 py-2 rounded-xl border bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${fieldErrors.series ? 'border-rose-400' : 'border-slate-200 dark:border-white/10'}`}
                  />
                  <button type="button" onClick={() => setSeriesOpen((prev) => !prev)} className="absolute right-2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" title="Select Series">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                {seriesOpen && seriesOptions.length > 0 && (
                  <div className="absolute left-0 top-full mt-1 z-50 w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                    {seriesOptions.map((opt) => (
                      <button key={opt} type="button" onMouseDown={(e) => { e.preventDefault(); setSeriesOpen(false); void handleSeriesSelectOrChange(opt, true); }}
                        className={`w-full px-3 py-2 text-left text-xs font-mono hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition flex items-center justify-between ${opt === series ? 'bg-indigo-50/80 dark:bg-indigo-500/15 font-bold text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-200'
                          }`}>
                        <span>{opt}</span>
                      </button>
                    ))}
                  </div>
                )}
                {fieldErrors.series && <p className="text-rose-500 text-[11px] mt-1">{fieldErrors.series}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Bill No.</label>
                <input type="number" min={1} value={voucherNo || ''}
                  onChange={(e) => { setVoucherNo(Math.max(0, parseInt(e.target.value || '0', 10))); setFieldErrors((fe) => { const n = { ...fe }; delete n.voucherNo; return n; }); }}
                  className={`w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${fieldErrors.voucherNo ? 'border-rose-400' : 'border-slate-200 dark:border-white/10'}`} />
                {fieldErrors.voucherNo && <p className="text-rose-500 text-[11px] mt-1">{fieldErrors.voucherNo}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Credit Days</label>
                <input type="number" min={0} value={creditDays || ''}
                  onChange={(e) => setCreditDays(Math.max(0, parseInt(e.target.value || '0', 10)))}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
              </div>

            </div>

            {/* Header row 2: Account / New A/c / Cash A/c / Final Voucher / Prev-Next / Narration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-start">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Account <span className="text-rose-500">*</span></label>
                <div className="flex gap-1.5">
                  {(() => {
                    const selectedCrId = rows.find((r) => r.type === 'Cr')?.ledger_id || 0;
                    const baseOpts = purchasePartyOptions.length > 0
                      ? purchasePartyOptions
                      : ledgerOptions.filter((l) => !isNominalLedgerGroup(l.group_name));
                    const selectedFromAll = selectedCrId > 0 && !baseOpts.some((o) => o.id === selectedCrId)
                      ? ledgerOptions.find((l) => l.id === selectedCrId)
                      : undefined;
                    const accountSelectOptions = selectedFromAll ? [selectedFromAll, ...baseOpts] : baseOpts;
                    return (
                      <SearchablePartySelect
                        value={selectedCrId}
                        options={accountSelectOptions}
                        hasError={Boolean(fieldErrors.account)}
                        placeholder={isSale ? '-- Select Customer / Account --' : '-- Select Supplier / Account --'}
                        onChange={(id) => {
                          const crIdx = rows.findIndex((r) => r.type === 'Cr');
                          if (crIdx >= 0) handlePartyChange(crIdx, id);
                          setFieldErrors((fe) => { const n = { ...fe }; delete n.account; return n; });
                        }}
                      />
                    );
                  })()}
                </div>
                {fieldErrors.account && <p className="text-rose-500 text-[11px] mt-1">{fieldErrors.account}</p>}
              </div>

              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
                  <input type="checkbox" checked={isFinalVoucher} onChange={(e) => setIsFinalVoucher(e.target.checked)} className="text-indigo-600 rounded focus:ring-indigo-500" />
                  Final Voucher
                </label>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Narration</label>
                <input type="text" value={commonNarration} onChange={(e) => setCommonNarration(e.target.value)} placeholder={`${LABEL} narration...`}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
              </div>
            </div>

            {(() => {
              const supRow = rows.find((r) => r.type === 'Cr' && r.ledger_id > 0);
              const supOpt = supRow
                ? (purchasePartyOptions.find((l) => l.id === supRow.ledger_id) || ledgerOptions.find((l) => l.id === supRow.ledger_id))
                : undefined;
              if (!supOpt) return null;
              return (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span><strong className="text-slate-700 dark:text-slate-200">Account:</strong> {supOpt.ledger_name}</span>
                  <span><strong className="text-slate-700 dark:text-slate-200">Group#:</strong> {supOpt.group_name}</span>
                  {(voucherMeta.account_city || supOpt.city) && <span><strong className="text-slate-700 dark:text-slate-200">City:</strong> {voucherMeta.account_city || supOpt.city}</span>}
                  {(voucherMeta.account_mobile || supOpt.mobile) && <span><strong className="text-slate-700 dark:text-slate-200">Phone:</strong> {voucherMeta.account_mobile || supOpt.mobile}</span>}
                </div>
              );
            })()}
          </div>

          {/* 1. Purchase Item Entry Grid */}
          <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-white/5 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#12161f]">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">{LABEL} Item Entry</h2>
              </div>
              <div className="flex items-center gap-2.5">
                {itemAmountTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => syncAccountingFromItemsAndPayments(itemAmountTotal, paymentEntries)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    Sync ₹{itemAmountTotal.toFixed(2)} to Accounts
                  </button>
                )}
                <button
                  type="button"
                  onClick={addPurchaseItemRow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1620px] border-collapse text-xs">
                <thead className="bg-slate-50/90 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-2 py-2.5 text-left font-semibold min-w-[68px]">Type</th>
                    <th className="px-2 py-2.5 text-left font-semibold min-w-[200px]">Item Name</th>
                    <th className="px-2 py-2.5 text-left font-semibold min-w-[150px]">Remarks</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[64px]">Pc</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[92px]">Gr.Wt.</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[84px]">Less</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[92px]">Net.Wt.</th>
                    <th className="px-2 py-2.5 text-left font-semibold min-w-[82px]">Unit</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[78px]">Tunch</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[78px]">Wstg</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[92px]">Rate</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[84px]">Dia.Wt.</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[84px]">Stn.Wt.</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[88px]">Labour</th>
                    <th className="px-2 py-2.5 text-left font-semibold min-w-[100px]">On</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[84px]">Other</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[92px]">Fine</th>
                    <th className="px-2 py-2.5 text-right font-semibold min-w-[108px]">Total</th>
                    <th className="px-2 py-2.5 min-w-[44px]"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {purchaseItems.map((it, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/30 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-1.5 py-2">
                        <select
                          value={it.type || ITEM_TYPE}
                          onChange={(e) => {
                            if (e.target.value === 'L') {
                              openLessModalForRow(idx);
                              return;
                            }
                            handlePurchaseItemField(idx, 'type', e.target.value);
                          }}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        >
                          {isSale ? (
                            <>
                              <option value="S">S</option>
                              <option value="R">R</option>
                              <option value="L">Less</option>
                            </>
                          ) : (
                            <>
                              <option value="P">P</option>
                              <option value="R">R</option>
                              <option value="L">Less</option>
                            </>
                          )}
                        </select>
                      </td>
                      <td className="px-1.5 py-2">
                        <select value={it.item_id} onChange={(e) => handlePurchaseItemSelect(idx, Number(e.target.value))}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b26] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                          <option value={0}>-- Select Item --</option>
                          {itemOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.name || (opt as any).code || (opt as any).default_item || `Item #${opt.id}`}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.remarks} onChange={(e) => handlePurchaseItemField(idx, 'remarks', e.target.value)} placeholder="Remarks"
                          className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.pieces} onChange={(e) => handlePurchaseItemField(idx, 'pieces', e.target.value)}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.gross_weight} onChange={(e) => handlePurchaseItemField(idx, 'gross_weight', e.target.value)} placeholder="0.000"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <div className="flex items-center gap-1">
                          <input type="text" value={it.less_weight} onChange={(e) => handlePurchaseItemField(idx, 'less_weight', e.target.value)} placeholder="0.000"
                            className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                          <button
                            type="button"
                            onClick={() => openLessModalForRow(idx)}
                            title="Manual Less Entry (BOX / BAG)"
                            className="h-8 px-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
                          >
                            {it.less_details && it.less_details.length > 0 ? `L(${it.less_details.length})` : 'L'}
                          </button>
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" readOnly value={it.net_weight}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] text-right font-mono text-xs text-slate-700 dark:text-slate-200" />
                      </td>
                      <td className="px-1.5 py-2">
                        <select value={it.unit} onChange={(e) => handlePurchaseItemField(idx, 'unit', e.target.value)}
                          className="w-full h-8 px-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                          {unitOptions.map((u) => <option key={u.id} value={u.code}>{u.code}</option>)}
                        </select>
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.tunch} onChange={(e) => handlePurchaseItemField(idx, 'tunch', e.target.value)} placeholder="0.00"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.wastage} onChange={(e) => handlePurchaseItemField(idx, 'wastage', e.target.value)} placeholder="0.00"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.rate} onChange={(e) => handlePurchaseItemField(idx, 'rate', e.target.value)} placeholder="0.00"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.dia_wt} onChange={(e) => handlePurchaseItemField(idx, 'dia_wt', e.target.value)} placeholder="0.000"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.stn_wt} onChange={(e) => handlePurchaseItemField(idx, 'stn_wt', e.target.value)} placeholder="0.000"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.labour} onChange={(e) => handlePurchaseItemField(idx, 'labour', e.target.value)} placeholder="0.00"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <select value={it.labour_on} onChange={(e) => handlePurchaseItemField(idx, 'labour_on', e.target.value)}
                          className="w-full h-8 px-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                          <option value="PER_GRAM_NET">Wt</option>
                          <option value="PER_GRAM_GROSS">Gr.Wt</option>
                          <option value="GM">GM</option>
                          <option value="PER_GRAM_FINE">Fine</option>
                          <option value="PER_PIECE">Pc</option>
                          <option value="FIXED">Fix</option>
                          <option value="PERCENTAGE">%</option>
                        </select>
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.other} onChange={(e) => handlePurchaseItemField(idx, 'other', e.target.value)} placeholder="0.00"
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.fine_weight} onChange={(e) => handlePurchaseItemField(idx, 'fine_weight', e.target.value)}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100" />
                      </td>
                      <td className="px-1.5 py-2">
                        <input type="text" value={it.total_amount} onChange={(e) => handlePurchaseItemField(idx, 'total_amount', e.target.value)}
                          className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] text-right font-mono text-xs font-bold text-blue-700 dark:text-blue-300" />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <button type="button" onClick={() => removePurchaseItemRow(idx)} title="Delete Row"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          </div>


          {/* 3. Purchase Summary, Total Purchase / Return / ADD-LESS-ROUND OFF / Net Balance & Live Account Balance */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Item Summary + Current Account Balance */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">{LABEL} Summary &amp; Totals</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-[11px]">
                  <div className="flex justify-between"><span className="text-slate-500">Fine:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{Math.round(itemFineTotal)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Dia.Val.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">0.00</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Labour:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">₹{itemLabourAmtTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-G.W.-G:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{itemGoldGross.toFixed(3)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-G.W.-S:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{itemSilverGross.toFixed(3)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-Dia.Wt.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{itemDiaTotal.toFixed(3)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">No. (Pc):</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{itemPiecesTotal}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-Lbr.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">₹{itemLabourAmtTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-M/Val.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">₹{itemMetalAmtTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-Stn.Wt.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{itemStnTotal.toFixed(3)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-D/Val.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">0.00</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Design:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Clarity:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Colour:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">T-D/Val.:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">0.00</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Design:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Clarity:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Colour:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">—</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Rows:</span><span className="font-mono font-bold text-slate-800 dark:text-slate-100">{activePurchaseRows.length}</span></div>
                </div>
              </div>


            </div>

            {/* Right: JWERP Legacy Summary Layout (Total Pur/Sale, Return, Bal, ADD/LESS/ROUND OFF, Bill Total, Adjustments, Net Balance, Nil/Debit/Credit) */}
            <div className="lg:col-span-7 bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-3.5 shadow-sm overflow-x-auto space-y-2">
              {/* Top 5-column box: Total Pur / Total Sale & Return */}
              <div className="border border-slate-300 dark:border-white/15 rounded-lg overflow-hidden">
                <table className="w-full text-xs border-collapse table-fixed">
                  <colgroup>
                    <col className="w-[105px]" />
                    <col className="w-[88px]" />
                    <col className="w-[88px]" />
                    <col className="w-[88px]" />
                    <col className="w-[96px]" />
                    <col className="w-[110px]" />
                  </colgroup>
                  <tbody className="font-mono divide-y divide-slate-200 dark:divide-white/10">
                    <tr className="bg-amber-50/50 dark:bg-amber-500/[0.05]">
                      <td className="py-1 px-2 font-sans font-semibold text-amber-900 dark:text-amber-300">{isSale ? 'Total Sale' : 'Total Pur'}</td>
                      <td className="py-1 px-1.5 text-right font-semibold text-slate-800 dark:text-slate-100 border-l border-slate-200 dark:border-white/10 bg-sky-50/60 dark:bg-sky-500/[0.06]">{itemGoldGross !== 0 ? itemGoldGross.toFixed(3) : ''}</td>
                      <td className="py-1 px-1.5 text-right font-bold text-slate-900 dark:text-slate-100 border-l border-slate-200 dark:border-white/10 bg-sky-50/60 dark:bg-sky-500/[0.06]">{itemSilverGross !== 0 ? itemSilverGross.toFixed(3) : ''}</td>
                      <td className="py-1 px-1.5 text-right font-semibold text-slate-800 dark:text-slate-100 border-l border-slate-200 dark:border-white/10 bg-sky-50/60 dark:bg-sky-500/[0.06]">{itemGoldFine !== 0 ? Math.round(itemGoldFine) : ''}</td>
                      <td className="py-1 px-1.5 text-right font-bold text-slate-900 dark:text-slate-100 border-l border-slate-200 dark:border-white/10 bg-sky-50/60 dark:bg-sky-500/[0.06]">{itemSilverFine !== 0 ? Math.round(itemSilverFine) : ''}</td>
                      <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-slate-100 border-l border-slate-200 dark:border-white/10 bg-sky-50/60 dark:bg-sky-500/[0.06]">{grossVoucherTotal !== 0 ? grossVoucherTotal.toFixed(2) : ''}</td>
                    </tr>
                    <tr>
                      <td className="py-1 px-2 font-sans font-semibold text-amber-900 dark:text-amber-300">Return</td>
                      <td className="py-1 px-1.5 text-right text-slate-700 dark:text-slate-300 border-l border-slate-200 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/[0.04]">{effectiveReturnSummary.goldGross !== 0 ? effectiveReturnSummary.goldGross.toFixed(3) : ''}</td>
                      <td className="py-1 px-1.5 text-right text-slate-700 dark:text-slate-300 border-l border-slate-200 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/[0.04]">{effectiveReturnSummary.silverGross !== 0 ? effectiveReturnSummary.silverGross.toFixed(3) : ''}</td>
                      <td className="py-1 px-1.5 text-right text-slate-700 dark:text-slate-300 border-l border-slate-200 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/[0.04]">{effectiveReturnSummary.gold !== 0 ? effectiveReturnSummary.gold.toFixed(3) : ''}</td>
                      <td className="py-1 px-1.5 text-right text-slate-700 dark:text-slate-300 border-l border-slate-200 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/[0.04]">{effectiveReturnSummary.silver !== 0 ? effectiveReturnSummary.silver.toFixed(3) : ''}</td>
                      <td className="py-1 px-2 text-right text-slate-700 dark:text-slate-300 border-l border-slate-200 dark:border-white/10 bg-sky-50/40 dark:bg-sky-500/[0.04]">{effectiveReturnSummary.amount !== 0 ? effectiveReturnSummary.amount.toFixed(2) : ''}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Bal. [ref-dd/mm/yy] aligned to Cols 3, 4, 5 */}
              <table className="w-full text-xs border-collapse table-fixed">
                <colgroup>
                  <col className="w-[105px]" />
                  <col className="w-[88px]" />
                  <col className="w-[88px]" />
                  <col className="w-[88px]" />
                  <col className="w-[96px]" />
                  <col className="w-[110px]" />
                </colgroup>
                <tbody className="font-mono">
                  <tr>
                    <td colSpan={3} className="py-1 px-2 font-sans font-semibold text-amber-800 dark:text-amber-400 truncate">
                      Bal. [{partyPrevEntry.ref ? `${partyPrevEntry.ref}-` : ''}{shortDate(partyPrevEntry.date) || (date ? shortDate(date) : '—')}]
                    </td>
                    <td className="py-1 px-1.5 text-right font-semibold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-sky-50/60 dark:bg-sky-500/[0.06]">
                      {prevGoldBal !== 0 ? prevGoldBal.toFixed(3) : ''}
                    </td>
                    <td className="py-1 px-1.5 text-right font-bold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-sky-50/60 dark:bg-sky-500/[0.06]">
                      {prevSilverBal !== 0 ? (Number.isInteger(prevSilverBal) ? prevSilverBal : prevSilverBal.toFixed(3)) : ''}
                    </td>
                    <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-white/15 bg-sky-50/60 dark:bg-sky-500/[0.06]">
                      {prevSignedAmt !== 0 ? prevSignedAmt.toFixed(2) : ''}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* ADD / LESS / ROUND OFF 5-column Grid + Saved Popup Entries */}
              <div className="border border-slate-300 dark:border-white/15 rounded-lg overflow-hidden">
                <table className="w-full text-xs border-collapse table-fixed">
                  <colgroup>
                    <col className="w-[105px]" />
                    <col className="w-[88px]" />
                    <col className="w-[88px]" />
                    <col className="w-[88px]" />
                    <col className="w-[96px]" />
                    <col className="w-[110px]" />
                  </colgroup>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/10 font-mono">
                    {(['ADD', 'LESS', 'ROUND_OFF'] as const).map((cat) => {
                      const row = getGridAdj(cat);
                      const label = cat === 'ROUND_OFF' ? 'ROUND OFF' : cat;
                      return (
                        <tr key={cat} className="bg-white dark:bg-transparent">
                          <td className="py-0.5 px-2 font-sans font-bold text-slate-800 dark:text-slate-200">{label}</td>
                          <td className="border-l border-slate-200 dark:border-white/10"></td>
                          <td className="border-l border-slate-200 dark:border-white/10"></td>
                          <td className="p-0.5 border-l border-slate-200 dark:border-white/10">
                            <input
                              type="text"
                              value={row?.gold_weight || ''}
                              onChange={(e) => updateGridAdj(cat, 'gold_weight', e.target.value)}
                              placeholder="0.000"
                              className="w-full px-1.5 py-0.5 bg-transparent text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-blue-50/40 dark:focus:bg-white/5"
                            />
                          </td>
                          <td className="p-0.5 border-l border-slate-200 dark:border-white/10">
                            <input
                              type="text"
                              value={row?.silver_weight || ''}
                              onChange={(e) => updateGridAdj(cat, 'silver_weight', e.target.value)}
                              placeholder="0.000"
                              className="w-full px-1.5 py-0.5 bg-transparent text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-blue-50/40 dark:focus:bg-white/5"
                            />
                          </td>
                          <td className="p-0.5 border-l border-slate-200 dark:border-white/10">
                            <input
                              type="text"
                              value={row?.amount || ''}
                              onChange={(e) => updateGridAdj(cat, 'amount', e.target.value)}
                              placeholder="0.00"
                              className="w-full px-1.5 py-0.5 bg-transparent text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:bg-blue-50/40 dark:focus:bg-white/5"
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {savedEntrySummaries.map((s) => (
                      <tr
                        key={s.key}
                        data-summary-entry
                        tabIndex={0}
                        aria-selected={selectedEntryKey === s.key}
                        title="Select, then press Delete to remove"
                        onClick={(e) => { e.currentTarget.focus(); setSelectedEntryKey(s.key); }}
                        onFocus={() => setSelectedEntryKey(s.key)}
                        className={`cursor-pointer outline-none ${selectedEntryKey === s.key
                          ? 'bg-indigo-100 dark:bg-indigo-500/25 ring-2 ring-inset ring-indigo-500'
                          : 'bg-slate-50/40 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.06]'}`}
                      >
                        <td colSpan={6} className="py-1 px-2 font-sans text-[11px] text-slate-700 dark:text-slate-200">
                          <span className="font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">{s.name}</span>
                          {s.detail && <span className="ml-2 font-mono text-slate-500 dark:text-slate-400">{s.detail}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Summary: Bill Total, Adjustments, Net Balance + Nil/Debit/Credit row */}
              <table className="w-full text-xs border-collapse table-fixed">
                <colgroup>
                  <col className="w-[105px]" />
                  <col className="w-[88px]" />
                  <col className="w-[88px]" />
                  <col className="w-[88px]" />
                  <col className="w-[96px]" />
                  <col className="w-[110px]" />
                </colgroup>
                <tbody className="font-mono">
                  <tr>
                    <td></td>
                    <td></td>
                    <td className="py-1 px-2 font-sans font-semibold text-amber-800 dark:text-amber-300">Bill Total</td>
                    <td className="py-1 px-1.5 text-right font-bold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.03]">
                      {signedBillGold !== 0 ? signedBillGold.toFixed(3) : ''}
                    </td>
                    <td className="py-1 px-1.5 text-right font-bold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.03]">
                      {signedBillSilver !== 0 ? (Number.isInteger(signedBillSilver) ? signedBillSilver : signedBillSilver.toFixed(3)) : ''}
                    </td>
                    <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.03]">
                      {signedBillAmt !== 0 ? signedBillAmt.toFixed(2) : ''}
                    </td>
                  </tr>
                  <tr>
                    <td></td>
                    <td></td>
                    <td className="py-1 px-2 font-sans font-semibold text-amber-800 dark:text-amber-300">Adjustments</td>
                    <td className="py-1 px-1.5 text-right text-emerald-700 dark:text-emerald-400 border border-slate-300 dark:border-white/15">
                      {fineAdjustGold !== 0 ? fineAdjustGold.toFixed(3) : ''}
                    </td>
                    <td className="py-1 px-1.5 text-right text-emerald-700 dark:text-emerald-400 border border-slate-300 dark:border-white/15">
                      {fineAdjustSilver !== 0 ? fineAdjustSilver.toFixed(3) : ''}
                    </td>
                    <td className="py-1 px-2 text-right text-emerald-700 dark:text-emerald-400 border border-slate-300 dark:border-white/15">
                      {(totalPaid + finalCashPaid - totalReceipt + otherAdjustmentsAmt) !== 0 ? (totalPaid + finalCashPaid - totalReceipt + otherAdjustmentsAmt).toFixed(2) : ''}
                    </td>
                  </tr>
                  <tr>
                    <td></td>
                    <td></td>
                    <td className="py-1 px-2 font-sans font-bold text-amber-900 dark:text-amber-200">Net Balance</td>
                    <td className="py-1 px-1.5 text-right font-extrabold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-indigo-50/50 dark:bg-indigo-500/10">
                      {netBalGold !== 0 ? netBalGold.toFixed(3) : ''}
                    </td>
                    <td className="py-1 px-1.5 text-right font-extrabold text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-white/15 bg-indigo-50/50 dark:bg-indigo-500/10">
                      {netBalSilver !== 0 ? (Number.isInteger(netBalSilver) ? netBalSilver : netBalSilver.toFixed(3)) : ''}
                    </td>
                    <td className="py-1 px-2 text-right font-extrabold text-slate-900 dark:text-white border border-slate-300 dark:border-white/15 bg-indigo-50/50 dark:bg-indigo-500/10">
                      {netBalAmt !== 0 ? netBalAmt.toFixed(2) : ''}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3}></td>
                    <td className="pt-1 px-1.5 text-center font-sans text-[11px] font-bold text-amber-800 dark:text-amber-400">{balIndicator(netBalGold)}</td>
                    <td className="pt-1 px-1.5 text-center font-sans text-[11px] font-bold text-amber-800 dark:text-amber-400">{balIndicator(netBalSilver)}</td>
                    <td className="pt-1 px-2 text-center font-sans text-[11px] font-bold text-amber-800 dark:text-amber-400">{balIndicator(netBalAmt)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-200 dark:border-white/10">
                <label className="text-xs font-bold text-amber-900 dark:text-amber-300">Bill+Tax Amt</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={billTaxAmt}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v !== '' && !/^\d*\.?\d{0,2}$/.test(v)) return;
                    setBillTaxAmt(v);
                    setBillTaxTouched(true);
                  }}
                  placeholder={billTotalAfterDiscount.toFixed(2)}
                  className="w-28 px-2.5 py-1 rounded border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-3.5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-white/5">
              <button type="button" onClick={() => setReceiptModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 text-teal-700 dark:text-teal-400 text-xs font-semibold hover:bg-teal-100 cursor-pointer">
                <CreditCard className="w-3.5 h-3.5" /> 1-Receipt
                {receiptEntries.length > 0 && <span className="px-1.5 rounded-full bg-teal-600 text-white text-[10px]">{receiptEntries.length}</span>}
              </button>

              <button type="button" onClick={() => setPaymentModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 text-sky-700 dark:text-sky-400 text-xs font-semibold hover:bg-sky-100 cursor-pointer">
                <CreditCard className="w-3.5 h-3.5" /> 2-Payment
                {paymentEntries.length > 0 && <span className="px-1.5 rounded-full bg-sky-600 text-white text-[10px]">{paymentEntries.length}</span>}
              </button>

              <button type="button" onClick={() => setFinalAmountModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
                3-Adjust
                {(discountAmount > 0 || finalCashPaid > 0 || finalGold > 0 || finalFine > 0) && (
                  <span className="ml-1 px-1.5 rounded-full bg-indigo-600 text-white text-[10px]">1</span>
                )}
              </button>

              <button type="button" onClick={() => { setMaterialInitialMode('RECEIPT'); setMaterialModalOpen(true); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 cursor-pointer">
                4-Metal Rcpt.
                {materialEntries.filter((m) => m.mode === 'RECEIPT').length > 0 && (
                  <span className="px-1.5 rounded-full bg-emerald-600 text-white text-[10px]">{materialEntries.filter((m) => m.mode === 'RECEIPT').length}</span>
                )}
              </button>

              <button type="button" onClick={() => { setMaterialInitialMode('PAYMENT'); setMaterialModalOpen(true); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold hover:bg-amber-100 cursor-pointer">
                5-Metal Paid
                {materialEntries.filter((m) => m.mode === 'PAYMENT').length > 0 && (
                  <span className="px-1.5 rounded-full bg-amber-600 text-white text-[10px]">{materialEntries.filter((m) => m.mode === 'PAYMENT').length}</span>
                )}
              </button>

              <button type="button" onClick={() => setBhavModalMetal('GOLD')}
                className="px-2.5 py-1.5 rounded-xl bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 text-yellow-700 dark:text-yellow-400 text-xs font-semibold hover:bg-yellow-100 cursor-pointer">
                6-Gold Bhav
                {adjustments.filter((a) => a.adj_category === 'GOLD_BHAV').length > 0 && (
                  <span className="ml-1 px-1.5 rounded-full bg-yellow-600 text-white text-[10px]">{adjustments.filter((a) => a.adj_category === 'GOLD_BHAV').length}</span>
                )}
              </button>

              <button type="button" onClick={() => setBhavModalMetal('SILVER')}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
                7-Silver Bhav
                {adjustments.filter((a) => a.adj_category === 'SILVER_BHAV').length > 0 && (
                  <span className="ml-1 px-1.5 rounded-full bg-slate-600 text-white text-[10px]">{adjustments.filter((a) => a.adj_category === 'SILVER_BHAV').length}</span>
                )}
              </button>

              <button type="button" onClick={() => setTransferModalCat('TRANSFER')}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
                8-Transfer
                {adjustments.filter((a) => a.adj_category === 'TRANSFER').length > 0 && (
                  <span className="px-1.5 rounded-full bg-indigo-600 text-white text-[10px]">{adjustments.filter((a) => a.adj_category === 'TRANSFER').length}</span>
                )}
              </button>

              <button type="button" onClick={() => setTransferModalCat('BALANCE_ADJUST')}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
                9-Bal. Adjust
                {adjustments.filter((x) => x.adj_category === 'BALANCE_ADJUST').length > 0 && (
                  <span className="ml-1 px-1.5 rounded-full bg-indigo-600 text-white text-[10px]">{adjustments.filter((x) => x.adj_category === 'BALANCE_ADJUST').length}</span>
                )}
              </button>

              <button type="button" onClick={() => setCommissionModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 text-purple-700 dark:text-purple-400 text-xs font-semibold hover:bg-purple-100 cursor-pointer">
                10-Commission
                {adjustments.filter((x) => x.adj_category === 'COMMISSION').length > 0 && (
                  <span className="ml-1 px-1.5 rounded-full bg-purple-600 text-white text-[10px]">{adjustments.filter((x) => x.adj_category === 'COMMISSION').length}</span>
                )}
              </button>




            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => handleNavigate('prev')} disabled={!prevId && isEdit}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer">
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button type="button" onClick={() => handleNavigate('next')} disabled={!nextId}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer">
                  Next <ChevronRight className="w-4 h-4" />
                </button>

                <button type="button" onClick={handleExportItems}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> Export
                </button>

                <button type="button" onClick={() => importInputRef.current?.click()}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import
                </button>

                <input ref={importInputRef} type="file" accept=".csv" onChange={handleImportItems} className="hidden" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => resetToNew(series)} disabled={saving}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
                  <FilePlus2 className="w-3.5 h-3.5" /> New
                </button>

                {isEdit && (
                  <button type="button" onClick={handleDelete} disabled={saving}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}

                <button type="button" onClick={handleOpenPreview} disabled={effectiveVoucherTotal <= 0 && itemFineTotal <= 0 && activePurchaseRows.length === 0}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer">
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>

                <button type="button" onClick={(e) => void handleSave(e)} disabled={saving || voucherStatus === 'CANCELLED'}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 disabled:opacity-50 cursor-pointer">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isEdit ? 'Update' : 'Save'}
                </button>

                <button type="button" onClick={onBack}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>

        <PurchaseMaterialEntryModal
          isOpen={materialModalOpen}
          initialMode={materialInitialMode}
          entries={materialEntries}
          narration={materialNarration}
          voucherRef={`${series}/${voucherNo}`}
          voucherDate={date}
          partyName={supplierLedger?.ledger_name || ''}
          onSave={(savedRows, savedNarr) => {
            setMaterialEntries(savedRows);
            setMaterialNarration(savedNarr);
            setMaterialModalOpen(false);
          }}
          onCancel={() => setMaterialModalOpen(false)}
        />

        <PurchaseReceiptModal
          isOpen={receiptModalOpen}
          paymentModes={paymentModes}
          ledgerOptions={ledgerOptions}
          entries={receiptEntries}
          voucherTotal={effectiveVoucherTotal}
          onSave={(savedReceipts) => {
            setReceiptEntries(savedReceipts);
            syncAccountingFromItemsAndPayments(effectiveVoucherTotal, paymentEntries, savedReceipts);
            setReceiptModalOpen(false);
          }}
          onCancel={() => setReceiptModalOpen(false)}
        />

        <PurchasePaymentModal
          isOpen={paymentModalOpen}
          paymentModes={paymentModes}
          ledgerOptions={ledgerOptions}
          entries={paymentEntries}
          voucherTotal={effectiveVoucherTotal}
          onSave={(savedPayments) => {
            setPaymentEntries(savedPayments);
            syncAccountingFromItemsAndPayments(effectiveVoucherTotal, savedPayments, receiptEntries);
            setPaymentModalOpen(false);
          }}
          onCancel={() => setPaymentModalOpen(false)}
        />

        <BhavModal
          isOpen={bhavModalMetal !== null}
          metal={bhavModalMetal || 'GOLD'}
          initial={adjustments.find((a) => a.adj_category === (bhavModalMetal === 'SILVER' ? 'SILVER_BHAV' : 'GOLD_BHAV')) || null}
          onSave={(item) => {
            setAdjustments((prev) => [...prev.filter((x) => x.adj_category !== item.adj_category), item]);
            setBhavModalMetal(null);
          }}
          onCancel={() => setBhavModalMetal(null)}
        />

        <TransferBalanceModal
          isOpen={transferModalCat !== null}
          category={transferModalCat || 'ADJUST'}
          title={
            transferModalCat === 'TRANSFER'
              ? 'TRANSFER'
              : transferModalCat === 'BALANCE_ADJUST'
                ? 'BALANCE ADJUST'
                : '3-Adjust'
          }
          ledgerOptions={ledgerOptions}
          accountBalances={ledgerBalances}
          initial={adjustments.find((a) => a.adj_category === (transferModalCat || 'ADJUST')) || null}
          defaultLedgerName={!isSale && transferModalCat === 'BALANCE_ADJUST' ? 'DIFF.A/C' : undefined}
          onSave={(item) => {
            setAdjustments((prev) => [...prev.filter((x) => x.adj_category !== item.adj_category), item]);
            setTransferModalCat(null);
          }}
          onCancel={() => setTransferModalCat(null)}
        />

        <CommissionModal
          isOpen={commissionModalOpen}
          ledgerOptions={ledgerOptions}
          billAmount={grossVoucherTotal}
          metalValue={itemMetalValueTotal}
          labourTotal={itemLabourAmtTotal}
          netWeight={itemNetTotal}
          initial={adjustments.find((a) => a.adj_category === 'COMMISSION') || null}
          onSave={(item) => {
            setAdjustments((prev) => [...prev.filter((x) => x.adj_category !== item.adj_category), item]);
            setCommissionModalOpen(false);
          }}
          onCancel={() => setCommissionModalOpen(false)}
        />

        <FinalAmountModal
          key={finalModalKey}
          isOpen={finalAmountModalOpen}
          billTotal={grossVoucherTotal + adjustmentsNetAmount}
          discount={discountAmount}
          cashPaid={finalCashPaid}
          changeToAccountId={finalAccountId}
          gold={finalGold}
          fine={finalFine}
          ledgerOptions={ledgerOptions}
          onSave={(res) => {
            setDiscountAmount(res.discount);
            setFinalCashPaid(res.cashPaid);
            setFinalAccountId(res.changeToAccountId);
            setFinalGold(res.gold);
            setFinalFine(res.fine);
            setFinalAmountModalOpen(false);
          }}
          onCancel={() => setFinalAmountModalOpen(false)}
        />

        {finalAmountModalOpen && !closingDialogOpen && (
          <button
            type="button"
            onClick={() => setClosingDialogOpen(true)}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[65] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-lg cursor-pointer"
          >
            F3 – Change To Closing Amt
          </button>
        )}
        <ClosingAmountDialog
          isOpen={closingDialogOpen}
          netBalance={netBalAmt}
          onApply={applyClosingAmount}
          onCancel={() => setClosingDialogOpen(false)}
        />

        {lessModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            onClick={handleCancelLessModal}
          >
            <div
              className="bg-white dark:bg-[#141822] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-w-xl w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1a1f2e]">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Manual Less Entry
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Enter BOX, BAG, or other less weights (Wt. = Qty × Pc.Wt.)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCancelLessModal}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Close less modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4">
                <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-xl">
                  <table className="w-full border-collapse text-xs">
                    <thead className="bg-slate-50 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-2.5 py-2 text-left font-semibold">Remarks</th>
                        <th className="px-2.5 py-2 text-right font-semibold w-24">Qty</th>
                        <th className="px-2.5 py-2 text-right font-semibold w-28">Pc.Wt.</th>
                        <th className="px-2.5 py-2 text-right font-semibold w-28">Wt.</th>
                        <th className="px-2 py-2 text-center font-semibold w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                      {lessDraftRows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={row.remarks}
                              onChange={(e) => handleLessDraftChange(rIdx, 'remarks', e.target.value)}
                              placeholder="e.g. BOX, BAG"
                              autoFocus={rIdx === lessDraftRows.length - 1}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={row.qty}
                              onChange={(e) => handleLessDraftChange(rIdx, 'qty', e.target.value)}
                              placeholder="0.000"
                              className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={row.pc_wt}
                              onChange={(e) => handleLessDraftChange(rIdx, 'pc_wt', e.target.value)}
                              placeholder="0.0000"
                              className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              readOnly
                              value={row.wt}
                              className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] text-right font-mono text-xs font-semibold text-slate-700 dark:text-slate-200"
                            />
                          </td>
                          <td className="px-1.5 py-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setLessDraftRows((prev) =>
                                  prev.length <= 1 ? [createBlankLessRow()] : prev.filter((_, i) => i !== rIdx)
                                );
                              }}
                              title="Delete row"
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50/90 dark:bg-white/[0.04] border-t border-slate-200 dark:border-white/10 font-bold text-xs">
                      <tr>
                        <td className="px-2.5 py-2 text-slate-600 dark:text-slate-300">Total</td>
                        <td className="px-2.5 py-2 text-right font-mono text-slate-900 dark:text-white">
                          {lessDraftTotalQty.toFixed(3)}
                        </td>
                        <td className="px-2.5 py-2" />
                        <td className="px-2.5 py-2 text-right font-mono text-indigo-700 dark:text-indigo-300">
                          {lessDraftTotalWt.toFixed(3)}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-3">
                  <button
                    type="button"
                    onClick={() => setLessDraftRows((prev) => [...prev, createBlankLessRow()])}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Row
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCancelLessModal}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveLessModal}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {previewOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setPreviewOpen(false)}
          >
            <style>{`
              @media print {
                body * { visibility: hidden !important; }
                #purchase-bill-print-area, #purchase-bill-print-area * { visibility: visible !important; }
                #purchase-bill-print-area {
                  position: fixed !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 16px !important;
                  background: #ffffff !important;
                  color: #000000 !important;
                  box-shadow: none !important;
                  border: none !important;
                }
              }
            `}</style>
            <div
              className="bg-white dark:bg-[#141822] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1a1f2e]">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {LABEL} Bill — {series || DEF_SERIES} #{voucherNo || 'NEW'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePreviewDownloadPdf}
                    disabled={previewLoading || !previewData}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={handlePreviewPrint}
                    disabled={previewLoading || !previewData}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={handlePreviewWhatsApp}
                    disabled={previewLoading || !previewData || waSending}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {waSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-3.5 h-3.5" />}
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                    aria-label="Close preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Bill Body */}
              <div className="overflow-y-auto p-5 bg-slate-100 dark:bg-[#0d1017]">
                {previewLoading || !previewData ? (
                  <div className="flex items-center justify-center py-16 text-slate-500 text-sm gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading purchase bill preview...
                  </div>
                ) : (
                  <div
                    id="purchase-bill-print-area"
                    className="bg-white text-black mx-auto p-6 rounded-lg shadow-sm border border-slate-300 max-w-[820px] text-xs font-sans"
                  >
                    {/* Bill Header */}
                    <div className="flex items-start justify-between border-b-2 border-black pb-2 mb-3">
                      <div className="text-[11px] font-semibold">
                        Ph: {previewData.company_phone || '9876543210'}
                      </div>
                      <div className="text-center flex-1">
                        <div className="text-lg font-extrabold tracking-wide uppercase">
                          {previewData.company_name || 'RUDRA SILVER ORNAMENTS'}
                        </div>
                        <div className="text-[11px] font-semibold uppercase text-slate-700">
                          {LABEL} Voucher ({previewData.series || DEF_SERIES})
                        </div>
                      </div>
                      <div className="text-right text-[11px] font-semibold">
                        <div>Vou. No: {previewData.voucher_no}</div>
                        <div>Date: {previewData.voucher_date}</div>
                      </div>
                    </div>

                    {/* Supplier Box */}
                    <div className="grid grid-cols-12 border border-black mb-3">
                      <div className="col-span-8 p-2 border-r border-black">
                        <div className="font-bold uppercase text-xs">{previewData.supplier_name || '—'}</div>
                        {previewData.supplier_city && (
                          <div className="text-[11px] uppercase">{previewData.supplier_city}</div>
                        )}
                        {previewData.supplier_phone && (
                          <div className="text-[11px]">Ph # {previewData.supplier_phone}</div>
                        )}
                      </div>
                      <div className="col-span-4 p-2 text-[11px] space-y-1">
                        <div className="flex justify-between">
                          <span className="font-bold">Series:</span>
                          <span>{previewData.series || DEF_SERIES}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold">Vou. No.:</span>
                          <span>{previewData.voucher_no}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold">Date:</span>
                          <span>{previewData.voucher_date}</span>
                        </div>
                      </div>
                    </div>

                    {/* Items Table */}
                    <table className="w-full border-collapse border border-black text-[11px] mb-3">
                      <thead>
                        <tr className="bg-slate-100 border-b border-black font-bold">
                          <th className="border-r border-black px-1.5 py-1 text-center w-8">Sr</th>
                          <th className="border-r border-black px-1.5 py-1 text-left">Description</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Gross Wt</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Less Wt</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Net Wt</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Tunch</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Wast.</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Pcs</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Labour</th>
                          <th className="border-r border-black px-1.5 py-1 text-right">Fine/Silver</th>
                          <th className="px-1.5 py-1 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.items.length === 0 ? (
                          <tr>
                            <td colSpan={11} className="text-center py-4 text-slate-500">
                              No items entered.
                            </td>
                          </tr>
                        ) : (
                          previewData.items.map((it, idx) => (
                            <tr key={idx} className="border-b border-slate-300">
                              <td className="border-r border-black px-1.5 py-1 text-center">{idx + 1}</td>
                              <td className="border-r border-black px-1.5 py-1 whitespace-pre-line font-medium">
                                {it.description}
                              </td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.gross_weight.toFixed(3)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.less_weight.toFixed(3)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.net_weight.toFixed(3)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.tunch.toFixed(2)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.wastage.toFixed(2)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.pieces || ''}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right">{it.labour.toFixed(2)}</td>
                              <td className="border-r border-black px-1.5 py-1 text-right font-semibold">{it.silver.toFixed(3)}</td>
                              <td className="px-1.5 py-1 text-right font-semibold">{it.amount.toFixed(2)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-black bg-slate-50 font-bold">
                          <td colSpan={2} className="border-r border-black px-1.5 py-1 text-right">Total</td>
                          <td className="border-r border-black px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.gross_weight, 0).toFixed(3)}
                          </td>
                          <td className="border-r border-black px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.less_weight, 0).toFixed(3)}
                          </td>
                          <td className="border-r border-black px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.net_weight, 0).toFixed(3)}
                          </td>
                          <td colSpan={3} className="border-r border-black px-1.5 py-1" />
                          <td className="border-r border-black px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.labour, 0).toFixed(2)}
                          </td>
                          <td className="border-r border-black px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.silver, 0).toFixed(3)}
                          </td>
                          <td className="px-1.5 py-1 text-right">
                            {previewData.items.reduce((s, r) => s + r.amount, 0).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>

                    {/* Summary: Less / Tax / Bill Amount / Balances / Grand Total */}
                    <div className="grid grid-cols-12 gap-3 text-[11px]">
                      <div className="col-span-7 border border-black p-2 space-y-1">
                        <div className="font-bold border-b border-slate-300 pb-0.5 mb-1">
                          Balance &amp; Metal Summary
                        </div>
                        <div className="flex justify-between">
                          <span>
                            Prev. Bal. {previewData.bal_ref ? `(#${previewData.bal_ref})` : ''}{' '}
                            {previewData.bal_date ? `(${previewData.bal_date})` : ''}:
                          </span>
                          <span className="font-semibold">
                            {Number(previewData.ledger_balance?.opening_or_prev || 0).toFixed(2)}{' '}
                            {previewData.ledger_balance?.opening_type || 'CR'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Prev. Silver:</span>
                          <span className="font-semibold">{prevSilverBal.toFixed(3)} g</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Paid / Cash Paid:</span>
                          <span className="font-semibold">{(totalPaid + finalCashPaid).toFixed(2)}</span>
                        </div>
                        {totalReceipt > 0 && (
                          <div className="flex justify-between">
                            <span>Receipt:</span>
                            <span className="font-semibold">{totalReceipt.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-slate-300 pt-1 font-bold">
                          <span>Net Closing Balance:</span>
                          <span>
                            {Math.abs(netBalAmt).toFixed(2)} {netBalAmt >= 0 ? 'DR' : 'CR'}
                            {' | '}Silver: {netBalSilver.toFixed(3)} g
                            {Math.abs(netBalGold) > 0.0005 ? ` | Gold: ${netBalGold.toFixed(3)} g` : ''}
                          </span>
                        </div>
                        {previewData.narration && (
                          <div className="pt-1 border-t border-slate-300">
                            <span className="font-bold">Narration:</span> {previewData.narration}
                          </div>
                        )}
                      </div>

                      <div className="col-span-5 border border-black p-2 space-y-1">
                        <div className="font-bold border-b border-slate-300 pb-0.5 mb-1">
                          Bill &amp; Tax Breakdown
                        </div>
                        <div className="flex justify-between">
                          <span>Gross Amount:</span>
                          <span className="font-semibold">{grossVoucherTotal.toFixed(2)}</span>
                        </div>
                        {returnSummary.amount > 0 && (
                          <div className="flex justify-between">
                            <span>Less Return:</span>
                            <span>-{returnSummary.amount.toFixed(2)}</span>
                          </div>
                        )}
                        {discountAmount > 0 && (
                          <div className="flex justify-between">
                            <span>Less Discount:</span>
                            <span>-{discountAmount.toFixed(2)}</span>
                          </div>
                        )}
                        {gridAddAmt !== 0 && (
                          <div className="flex justify-between">
                            <span>Add:</span>
                            <span>+{gridAddAmt.toFixed(2)}</span>
                          </div>
                        )}
                        {gridLessAmt !== 0 && (
                          <div className="flex justify-between">
                            <span>Less:</span>
                            <span>-{gridLessAmt.toFixed(2)}</span>
                          </div>
                        )}
                        {gridRoundAmt !== 0 && (
                          <div className="flex justify-between">
                            <span>Round Off:</span>
                            <span>{gridRoundAmt >= 0 ? `+${gridRoundAmt.toFixed(2)}` : gridRoundAmt.toFixed(2)}</span>
                          </div>
                        )}
                        {hasManualBillTax && (
                          <div className="flex justify-between">
                            <span>Tax / Bill Tax Override:</span>
                            <span className="font-semibold">{manualBillTaxValue.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-black pt-1 text-xs font-extrabold">
                          <span>Bill Amount:</span>
                          <span>₹ {effectiveVoucherTotal.toFixed(2)}</span>
                        </div>
                        {otherAdjustmentsAmt !== 0 && (
                          <div className="flex justify-between">
                            <span>Other Adjustments:</span>
                            <span>{otherAdjustmentsAmt.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-slate-300 pt-1 text-xs font-extrabold">
                          <span>Grand Total (Net):</span>
                          <span>
                            ₹ {Math.abs(netBalAmt).toFixed(2)} {netBalAmt >= 0 ? 'DR' : 'CR'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

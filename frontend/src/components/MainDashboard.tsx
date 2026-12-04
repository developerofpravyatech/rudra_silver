import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Truck,
  HardHat,
  Box,
  BarChart3,
  Wallet,
  FileText,
  TrendingUp,
  Calendar,
  RefreshCw,
  ArrowRight,
  Loader2,
  Printer,
  FileDown,
  Eye,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Bell,
  X,
} from 'lucide-react';
import { DailyRates, type DailyBalanceTotals } from '../types';
import {
  fetchDashboardOverview,
  fetchDailyBalanceList,
  fetchInvoicesPaginated,
  fetchInvoiceHistoryPaginated,
  fetchInvoiceDetail,
  deleteInvoice,
  fetchReminderDashboardSummary,
  fetchReminders,
  completeReminder,
  toggleReminderFlag,
  updateReminderDueDate,
  type DashboardOverviewData,
  type ReminderDashboardSummary,
  type ReminderCategoryKey,
  type ReminderRecord,
} from '../services/api';
import Swal from 'sweetalert2';
import { printInvoicePdf, downloadInvoicePdf, printReport, shareReportOnWhatsApp, type ReportPdfOptions } from '../utils/reportPdf';
import { notify, confirmDelete } from '../utils/notify';
<<<<<<< HEAD
import { downloadCsv } from '../utils/csv';
=======
>>>>>>> eac122bc8e0043209ff16a92f5fc149d9b9fce1d
import { InvoiceDetailModal } from './InvoiceDetailModal';

interface MainDashboardProps {
  rates: DailyRates | null;
  onOpenNewBilling: () => void;
  onOpenLedger: () => void;
  onOpenWeighingModal: () => void;
  onOpenRateModal: () => void;
  onSelectCategory: (categoryName: string) => void;
}

const formatINR = (val: number, decimals = 2): string =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

const formatCompactAxis = (val: number): string => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs === 0) return '0';
  if (abs >= 10000000) return `${sign}${(abs / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (abs >= 100000) return `${sign}${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (abs >= 1000) return `${sign}${Math.round(abs / 1000)}k`;
  return `${sign}${Math.round(abs)}`;
};

const formatDisplayDate = (iso: string): string => {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const formatVoucherTypeLabel = (vt: string): string => {
  const u = (vt || '').toUpperCase();
  if (u === 'RECEIPT') return 'Receipt';
  if (u === 'PAYMENT') return 'Payment';
  if (u === 'CONTRA') return 'Contra';
  if (u === 'JOURNAL') return 'Journal';
  return vt;
};

const formatVoucherNo = (series: string | null | undefined, no: number | string, vt: string): string => {
  const prefix = (series || vt.slice(0, 3) || 'VCH').toUpperCase();
  const numStr = String(no ?? '').padStart(4, '0');
  return `${prefix}-${numStr}`;
};

export const MainDashboard: React.FC<MainDashboardProps> = () => {
  const navigate = useNavigate();

  const now = new Date();
  const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const defaultTo = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const [fromDate, setFromDate] = useState<string>(defaultFrom);
  const [toDate, setToDate] = useState<string>(defaultTo);
  const [data, setData] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive hover state
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredRateIdx, setHoveredRateIdx] = useState<number | null>(null);

  // Daily Balance module summary
  const [dailyBalanceTotals, setDailyBalanceTotals] = useState<DailyBalanceTotals | null>(null);
  const [dailyBalanceCount, setDailyBalanceCount] = useState<number>(0);
  const [dailyBalanceError, setDailyBalanceError] = useState<string | null>(null);

  // Recent Invoices (5 per page, matching /invoice-history)
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoicePage, setInvoicePage] = useState<number>(1);
  const [invoiceTotal, setInvoiceTotal] = useState<number>(0);
  const [invoicesLoading, setInvoicesLoading] = useState<boolean>(true);
  const [viewingInvoice, setViewingInvoice] = useState<any>(null);
  const [printSuccess, setPrintSuccess] = useState<string | null>(null);

  // Dates To Remember (Dashboard login reminder popup)
  const [reminderSummary, setReminderSummary] = useState<ReminderDashboardSummary | null>(null);
  const [reminderModalOpen, setReminderModalOpen] = useState<boolean>(false);
  const [completingReminderId, setCompletingReminderId] = useState<number | null>(null);
  const [popupCategory, setPopupCategory] = useState<ReminderCategoryKey>('ALL');
  const [popupFromDate, setPopupFromDate] = useState<string>('');
  const [popupToDate, setPopupToDate] = useState<string>('');
  const [popupRows, setPopupRows] = useState<ReminderRecord[]>([]);
  const [popupLoading, setPopupLoading] = useState<boolean>(false);
  const [popupSelectedId, setPopupSelectedId] = useState<number | null>(null);
  const reminderCheckedRef = useRef<boolean>(false);

  const POPUP_CATEGORIES: Array<{ key: ReminderCategoryKey; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: 'ORDER_DUE_DATE', label: 'Order Due Date' },
    { key: 'REPAIR_DUE_DATE', label: 'Repair Due Date' },
    { key: 'PDC', label: 'PDC' },
    { key: 'SELECTED', label: 'Selected' },
    { key: 'DUE_PAYMENT', label: 'Due Payment' },
    { key: 'KARIGAR_DUE_DATE', label: 'Karigar Due Date' },
    { key: 'GENERAL', label: 'General' },
    { key: 'GIRVI', label: 'Girvi' },
    { key: 'KITTY', label: 'Kitty' },
  ];

  const loadPopupRows = useCallback(async (cat = popupCategory, fDate = popupFromDate, tDate = popupToDate) => {
    setPopupLoading(true);
    try {
      const res = await fetchReminders({
        category: cat,
        from_date: fDate,
        to_date: tDate,
        limit: 50,
      });
      setPopupRows(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Keep existing rows on transient error
    } finally {
      setPopupLoading(false);
    }
  }, [popupCategory, popupFromDate, popupToDate]);

  const loadReminderPopupSummary = useCallback(async (autoOpen = false) => {
    try {
      const res = await fetchReminderDashboardSummary();
      setReminderSummary(res);
      if (Array.isArray(res.reminders)) {
        setPopupRows(res.reminders);
      }
      const hasDue =
        Array.isArray(res.reminders) &&
        res.reminders.length > 0 &&
        (res.overdue_count || 0) + (res.due_today_count || 0) + (res.upcoming_count || 0) > 0;
      if (autoOpen && hasDue && sessionStorage.getItem('rudra_reminders_dismissed') !== '1') {
        setReminderModalOpen(true);
      } else if (!hasDue) {
        setReminderModalOpen(false);
      }
    } catch {
      // Fail gracefully without blocking Dashboard access
    }
  }, []);

  useEffect(() => {
    if (reminderCheckedRef.current) return;
    reminderCheckedRef.current = true;
    void loadReminderPopupSummary(true);
  }, [loadReminderPopupSummary]);

  const handleCompletePopupReminder = async (id: number) => {
    setCompletingReminderId(id);
    try {
      await completeReminder(id);
      notify.success('Reminder marked as completed.');
      await Promise.all([loadReminderPopupSummary(false), loadPopupRows()]);
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to complete reminder.');
    } finally {
      setCompletingReminderId(null);
    }
  };

  const handlePopupToggleFlag = async (id: number) => {
    try {
      await toggleReminderFlag(id);
      await loadPopupRows();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to toggle flag.');
    }
  };

  const handlePopupDueDate = async () => {
    const target = popupRows.find((r) => r.id === popupSelectedId) || popupRows[0];
    if (!target) {
      notify.warning('Please select a reminder row first.');
      return;
    }
    const res = await Swal.fire({
      title: 'Update Due Date',
      input: 'date',
      inputLabel: `${target.party_name}${target.description ? ` — ${target.description}` : ''}`,
      inputValue: target.due_date,
      showCancelButton: true,
      confirmButtonText: 'Update Due Date',
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      await updateReminderDueDate(target.id, res.value);
      notify.success(`Due date updated to ${res.value}.`);
      await Promise.all([loadReminderPopupSummary(false), loadPopupRows()]);
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to update due date.');
    }
  };

  const buildPopupReportOptions = (): ReportPdfOptions => ({
    title: `Dates To Remember (${POPUP_CATEGORIES.find((c) => c.key === popupCategory)?.label || 'All'})`,
    filename: `Dates_To_Remember_${new Date().toISOString().slice(0, 10)}.pdf`,
    orientation: 'landscape',
    columns: [
      { header: 'Type', dataKey: 'type' },
      { header: 'Party Name', dataKey: 'party' },
      { header: 'Phone', dataKey: 'phone' },
      { header: 'Description', dataKey: 'desc' },
      { header: 'Status', dataKey: 'status' },
      { header: 'Txn Date', dataKey: 'tdate' },
      { header: 'Due Date', dataKey: 'ddate' },
      { header: 'Over Days', dataKey: 'over', align: 'right' },
      { header: 'Gold (g)', dataKey: 'gold', align: 'right' },
      { header: 'Silver (g)', dataKey: 'silver', align: 'right' },
      { header: 'Amount', dataKey: 'amt', align: 'right' },
    ],
    data: popupRows.map((r) => ({
      type: r.source_type === 'DAILY_BALANCE' ? 'Balance' : r.reminder_type.replace(/_/g, ' '),
      party: r.party_name,
      phone: r.phone || '—',
      desc: r.description,
      status: r.status,
      tdate: r.transaction_date || '—',
      ddate: r.snoozed_until || r.due_date,
      over: String(r.over_days),
      gold: Number(r.gold_wt || 0).toFixed(3),
      silver: Number(r.silver_wt || 0).toFixed(3),
      amt: Number(r.amount || 0).toFixed(2),
    })),
  });

  const handlePopupExportCsv = () => {
    const headers = ['Type', 'Party Name', 'Phone', 'Description', 'Status', 'Tran.Date', 'Due Date', 'Over Days', 'Gold', 'Silver', 'Amount', 'Flag'];
<<<<<<< HEAD
    const csvRows = popupRows.map((r) => [
      r.source_type === 'DAILY_BALANCE' ? 'Balance' : r.reminder_type,
      r.party_name || '',
      r.phone || '',
      r.description || '',
      r.status,
      r.transaction_date || '',
      r.snoozed_until || r.due_date,
      r.over_days,
      Number(r.gold_wt || 0).toFixed(3),
      Number(r.silver_wt || 0).toFixed(3),
      Number(r.amount || 0).toFixed(2),
      r.is_flagged ? 'YES' : 'NO',
    ]);
    downloadCsv(`Dates_To_Remember_${new Date().toISOString().slice(0, 10)}.csv`, headers, csvRows);
=======
    const csvRows = [
      headers.join(','),
      ...popupRows.map((r) =>
        [
          `"${r.source_type === 'DAILY_BALANCE' ? 'Balance' : r.reminder_type}"`,
          `"${(r.party_name || '').replace(/"/g, '""')}"`,
          `"${r.phone || ''}"`,
          `"${(r.description || '').replace(/"/g, '""')}"`,
          `"${r.status}"`,
          `"${r.transaction_date || ''}"`,
          `"${r.snoozed_until || r.due_date}"`,
          r.over_days,
          Number(r.gold_wt || 0).toFixed(3),
          Number(r.silver_wt || 0).toFixed(3),
          Number(r.amount || 0).toFixed(2),
          r.is_flagged ? 'YES' : 'NO',
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Dates_To_Remember_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
>>>>>>> eac122bc8e0043209ff16a92f5fc149d9b9fce1d
  };

  const loadRecentInvoices = useCallback(async () => {
    setInvoicesLoading(true);
    try {
      const res = await fetchInvoiceHistoryPaginated({ page: 1, limit: 10 });
      setInvoices(Array.isArray(res?.items) ? res.items : []);
      setInvoiceTotal(Number(res?.total || 0));
    } catch {
      setInvoices([]);
    } finally {
      setInvoicesLoading(false);
    }
  }, []);

  const handleDeleteInvoice = async (rawId: number) => {
    const ok = await confirmDelete('Are you sure you want to delete this invoice? This will reverse accounting entries.', 'Delete Invoice?');
    if (!ok) return;
    const tid = notify.loading('Deleting invoice...');
    try {
      await deleteInvoice(rawId);
      notify.dismiss(tid);
      notify.success('Invoice deleted successfully.');
      await loadRecentInvoices();
    } catch (e: any) {
      notify.dismiss(tid);
      notify.error(e, 'Failed to delete invoice.');
    }
  };

  useEffect(() => {
    void loadRecentInvoices();
  }, [loadRecentInvoices]);

  const handlePrintInvoice = async (rawId: number, labelId: string) => {
    try {
      const invoiceData = await fetchInvoiceDetail(rawId);
      printInvoicePdf(invoiceData);
      notify.success(`Invoice ${labelId} formatted for printing.`);
    } catch (e: any) {
      notify.error(e, 'Failed to load invoice for printing.');
    }
  };

  const handleDownloadInvoicePdf = async (rawId: number) => {
    try {
      const invoiceData = await fetchInvoiceDetail(rawId);
      downloadInvoicePdf(invoiceData);
      notify.success('Invoice PDF downloaded.');
    } catch (e: any) {
      notify.error(e, 'Failed to download invoice PDF.');
    }
  };

  const handleViewInvoice = async (rawId: number) => {
    try {
      const invoiceData = await fetchInvoiceDetail(rawId);
      setViewingInvoice(invoiceData);
    } catch (e: any) {
      notify.error(e, 'Failed to load invoice details.');
    }
  };

  const totalInvoicePages = Math.max(1, Math.ceil(invoiceTotal / 10));

  const [ratePeriod, setRatePeriod] = useState<'7d' | '15d' | '30d' | '3m' | '6m' | '1y'>('30d');

  const loadDashboard = useCallback(async (f = fromDate, t = toDate) => {
    setLoading(true);
    setError(null);
    setDailyBalanceError(null);
    try {
      const [res, dbRes] = await Promise.all([
        fetchDashboardOverview(f, t, ratePeriod),
        fetchDailyBalanceList({ page: 1, limit: 1 }).catch((dbErr: any) => {
          setDailyBalanceError(dbErr?.message || 'Failed to load Daily Balance totals.');
          return null;
        }),
      ]);
      setData(res);
      if (dbRes) {
        setDailyBalanceTotals(dbRes.totals);
        setDailyBalanceCount(Number(dbRes.total || 0));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, ratePeriod]);

  useEffect(() => {
    void loadDashboard(fromDate, toDate);
  }, [fromDate, toDate, loadDashboard]);

  const counts = data?.counts || { customers: 0, suppliers: 0, karigars: 0, items: 0, stock: 0 };
  const dailySeries = data?.daily_balance || [];
  const todayDailyBal = data?.today_daily_balance || {
    date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    opening_balance: 0,
    today_debit: 0,
    today_credit: 0,
    closing_balance: 0,
  };
  const rateTrend = data?.rate_trend || { period: ratePeriod, points: [], latest: null };

  // Daily Balance Chart geometry
  const dailyChart = (() => {
    const W = 680;
    const H = 205;
    const padL = 48;
    const padR = 16;
    const padT = 14;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allVals = dailySeries.flatMap((d) => [d.receipt, d.payment, d.closing_balance]);
    const rawMax = Math.max(...allVals, 1000);
    const rawMin = Math.min(...allVals, 0);
    const minVal = rawMin < 0 ? rawMin * 1.1 : 0;
    const maxVal = rawMax <= minVal ? minVal + 1000 : rawMax * 1.12;
    const span = maxVal - minVal || 1;

    const getX = (i: number) =>
      dailySeries.length <= 1 ? padL + plotW / 2 : padL + (i / (dailySeries.length - 1)) * plotW;
    const getY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

    const pts = dailySeries.map((d, i) => ({
      ...d,
      x: getX(i),
      yRec: getY(d.receipt),
      yPay: getY(d.payment),
      yClose: getY(d.closing_balance),
    }));

    const buildPath = (key: 'yRec' | 'yPay' | 'yClose') =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p[key].toFixed(1)}`).join(' ');

    const closePath = buildPath('yClose');
    const closeArea =
      pts.length > 0
        ? `${closePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.33, 0.66, 1].map((t) => {
      const val = minVal + span * t;
      return { val, y: getY(val), label: formatCompactAxis(val) };
    });

    const xStep = Math.max(1, Math.ceil(pts.length / 7));

    return { W, H, padL, padR, padT, plotH, pts, recPath: buildPath('yRec'), payPath: buildPath('yPay'), closePath, closeArea, yTicks, xStep };
  })();

  // Gold & Silver Rate Trend Line Chart geometry
  const rateChart = (() => {
    const W = 740;
    const H = 175;
    const padL = 54;
    const padR = 18;
    const padT = 14;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const ptsRaw = rateTrend.points;
    const allRates = ptsRaw.flatMap((p) => [p.gold_rate, p.silver_rate]).filter((v) => v > 0);
    const minVal = allRates.length > 0 ? Math.max(0, Math.floor(Math.min(...allRates) * 0.92)) : 0;
    const maxVal = allRates.length > 0 ? Math.ceil(Math.max(...allRates) * 1.08) : 100000;
    const span = maxVal - minVal || 1;

    const getX = (i: number) =>
      ptsRaw.length <= 1 ? padL + plotW / 2 : padL + (i / (ptsRaw.length - 1)) * plotW;
    const getY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

    const pts = ptsRaw.map((p, i) => ({
      ...p,
      x: getX(i),
      yGold: getY(p.gold_rate),
      ySilver: getY(p.silver_rate),
    }));

    const buildLine = (key: 'yGold' | 'ySilver') =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p[key].toFixed(1)}`).join(' ');

    const yTicks = [0, 0.33, 0.66, 1].map((t) => {
      const val = minVal + span * t;
      return { val, y: getY(val), label: formatCompactAxis(val) };
    });

    const xStep = Math.max(1, Math.ceil(pts.length / 8));

    return { W, H, padL, padR, padT, plotH, pts, goldPath: buildLine('yGold'), silverPath: buildLine('ySilver'), yTicks, xStep };
  })();

  return (
    <div className="flex-1 p-4 md:p-6 space-y-4 max-w-[1700px] mx-auto w-full overflow-y-auto overflow-x-hidden bg-[#f4f7fc] dark:bg-[#080a0d]">
      {/* Top Date Range Filter & Refresh Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => setReminderModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Reminders</span>
          {reminderSummary && (reminderSummary.overdue_count + reminderSummary.due_today_count) > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
              {reminderSummary.overdue_count + reminderSummary.due_today_count}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2 bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-1.5 shadow-xs">
          <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From Date"
            className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
          />
          <span className="text-slate-400 text-xs">-</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To Date"
            className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => loadDashboard(fromDate, toDate)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1668e3] hover:bg-[#1257c2] text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
          {error}
        </div>
      )}

      {/* Row 1: 4 Count Cards (Left) + Daily Balance Overview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: 2x2 Total Count Cards */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          {/* Card 1: Total Customers */}
          <div
            onClick={() => navigate('/accounts')}
            className="relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#eff6ff] via-[#f6faff] to-[#dcebff] dark:from-blue-950/40 dark:to-blue-900/20 border border-blue-100/90 dark:border-blue-500/20 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 min-h-[120px]"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-100/90 dark:bg-blue-500/20 flex items-center justify-center text-[#1668e3] dark:text-blue-400 shrink-0 shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <div className="min-w-0 z-10">
              <div className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                Total Customers
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {loading && !data ? '—' : counts.customers.toLocaleString('en-IN')}
              </div>
            </div>
            <svg viewBox="0 0 200 40" className="absolute bottom-0 left-0 w-full h-7 opacity-40 pointer-events-none" preserveAspectRatio="none">
              <path d="M0,28 C55,8 135,40 200,18 L200,40 L0,40 Z" fill="#93c5fd" />
            </svg>
          </div>

          {/* Card 2: Total Suppliers */}
          <div
            onClick={() => navigate('/stock')}
            className="relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#ecfdf5] via-[#f4fef9] to-[#d5fae5] dark:from-emerald-950/40 dark:to-emerald-900/20 border border-emerald-100/90 dark:border-emerald-500/20 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 min-h-[120px]"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-100/90 dark:bg-emerald-500/20 flex items-center justify-center text-[#16a34a] dark:text-emerald-400 shrink-0 shadow-xs">
              <Truck className="w-6 h-6" />
            </div>
            <div className="min-w-0 z-10">
              <div className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                Total Stock
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {loading && !data ? '—' : counts.stock.toLocaleString('en-IN')}
              </div>
            </div>
            <svg viewBox="0 0 200 40" className="absolute bottom-0 left-0 w-full h-7 opacity-40 pointer-events-none" preserveAspectRatio="none">
              <path d="M0,26 C65,40 130,8 200,24 L200,40 L0,40 Z" fill="#86efac" />
            </svg>
          </div>

          {/* Card 3: Total Karigars */}
          <div
            onClick={() => navigate('/karigar')}
            className="relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#fff7ed] via-[#fffbf5] to-[#ffe6cc] dark:from-amber-950/40 dark:to-amber-900/20 border border-orange-100/90 dark:border-amber-500/20 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 min-h-[120px]"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-100/90 dark:bg-orange-500/20 flex items-center justify-center text-[#ea580c] dark:text-orange-400 shrink-0 shadow-xs">
              <HardHat className="w-6 h-6" />
            </div>
            <div className="min-w-0 z-10">
              <div className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                Total Karigars
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {loading && !data ? '—' : counts.karigars.toLocaleString('en-IN')}
              </div>
            </div>
            <svg viewBox="0 0 200 40" className="absolute bottom-0 left-0 w-full h-7 opacity-40 pointer-events-none" preserveAspectRatio="none">
              <path d="M0,22 C60,6 140,38 200,20 L200,40 L0,40 Z" fill="#fdba74" />
            </svg>
          </div>

          {/* Card 4: Total Items */}
          <div
            onClick={() => navigate('/items')}
            className="relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#f5f3ff] via-[#faf8ff] to-[#e9e2ff] dark:from-purple-950/40 dark:to-purple-900/20 border border-purple-100/90 dark:border-purple-500/20 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 min-h-[120px]"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-100/90 dark:bg-purple-500/20 flex items-center justify-center text-[#7c3aed] dark:text-purple-400 shrink-0 shadow-xs">
              <Box className="w-6 h-6" />
            </div>
            <div className="min-w-0 z-10">
              <div className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                Total Items
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {loading && !data ? '—' : counts.items.toLocaleString('en-IN')}
              </div>
            </div>
            <svg viewBox="0 0 200 40" className="absolute bottom-0 left-0 w-full h-7 opacity-40 pointer-events-none" preserveAspectRatio="none">
              <path d="M0,30 C70,12 130,36 200,16 L200,40 L0,40 Z" fill="#c4b5fd" />
            </svg>
          </div>
        </div>

        {/* Right: Daily Balance Overview Line Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-[#12161f] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1668e3]" />
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Daily Balance Overview</h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1d72f3]" /> Receipt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" /> Payment
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" /> Closing Balance
              </span>
            </div>
          </div>

          <div className="relative w-full h-[205px]">
            {loading && !data ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#1668e3]" /> Loading chart...
              </div>
            ) : dailyChart.pts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No voucher activity in selected date range
              </div>
            ) : (
              <>
                <svg viewBox={`0 0 ${dailyChart.W} ${dailyChart.H}`} className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="closingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {dailyChart.yTicks.map((t, idx) => (
                    <g key={idx}>
                      <line
                        x1={dailyChart.padL}
                        y1={t.y}
                        x2={dailyChart.W - dailyChart.padR}
                        y2={t.y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-white/[0.06]"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={dailyChart.padL - 8}
                        y={t.y + 3}
                        textAnchor="end"
                        fontSize="10"
                        fill="currentColor"
                        className="text-slate-400 dark:text-slate-500"
                      >
                        {t.label}
                      </text>
                    </g>
                  ))}

                  {dailyChart.closeArea && <path d={dailyChart.closeArea} fill="url(#closingAreaGrad)" />}
                  <path d={dailyChart.closePath} fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={dailyChart.recPath} fill="none" stroke="#1d72f3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={dailyChart.payPath} fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                  {dailyChart.pts.map((p, i) => (
                    <g
                      key={p.date}
                      onMouseEnter={() => setHoveredDayIdx(i)}
                      onMouseLeave={() => setHoveredDayIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect x={p.x - 10} y={dailyChart.padT} width="20" height={dailyChart.plotH} fill="transparent" />
                      <circle cx={p.x} cy={p.yClose} r={hoveredDayIdx === i ? 4.5 : 2.8} fill="#fff" stroke="#f59e0b" strokeWidth="2" />
                      <circle cx={p.x} cy={p.yRec} r={hoveredDayIdx === i ? 4.5 : 2.8} fill="#fff" stroke="#1d72f3" strokeWidth="2" />
                      <circle cx={p.x} cy={p.yPay} r={hoveredDayIdx === i ? 4.5 : 2.8} fill="#fff" stroke="#16a34a" strokeWidth="2" />
                      {(i % dailyChart.xStep === 0 || i === dailyChart.pts.length - 1) && (
                        <text
                          x={p.x}
                          y={dailyChart.H - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fill="currentColor"
                          className="text-slate-500 dark:text-slate-400"
                        >
                          {p.label}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>

                {hoveredDayIdx !== null && dailyChart.pts[hoveredDayIdx] && (
                  <div className="absolute top-1 right-2 z-20 bg-slate-900/95 text-white rounded-xl px-3 py-2 text-[11px] shadow-lg pointer-events-none space-y-0.5">
                    <div className="font-bold text-slate-200 border-b border-white/10 pb-1 mb-1">
                      {formatDisplayDate(dailyChart.pts[hoveredDayIdx].date)}
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-blue-300">Receipt:</span>
                      <span className="font-mono font-semibold">{formatINR(dailyChart.pts[hoveredDayIdx].receipt)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-emerald-300">Payment:</span>
                      <span className="font-mono font-semibold">{formatINR(dailyChart.pts[hoveredDayIdx].payment)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-amber-300">Closing:</span>
                      <span className="font-mono font-semibold">{formatINR(dailyChart.pts[hoveredDayIdx].closing_balance)}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Daily Balance (Left) + Monthly Trend (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Daily Balance */}
        <div className="lg:col-span-4 bg-white dark:bg-[#12161f] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#1668e3]" />
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Daily Balance</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-[#1668e3] dark:text-blue-400">
                {new Date(todayDailyBal.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => navigate('/daily-balance')}
                className="text-[11px] font-semibold text-[#1668e3] hover:text-blue-700 dark:text-blue-400 flex items-center gap-0.5 cursor-pointer"
              >
                Open <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8 text-slate-400 text-xs gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#1668e3]" /> Loading daily balance...
            </div>
          ) : (
            <div className="space-y-3 my-auto">
              {/* Today's Cash & Bank Accounting Flow */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Opening Balance</div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatINR(Math.abs(todayDailyBal.opening_balance))}{' '}
                    <span className="text-[10px] font-semibold text-slate-500">
                      {todayDailyBal.opening_balance >= 0 ? 'DR' : 'CR'}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20">
                  <div className="text-[11px] font-semibold text-[#1668e3] dark:text-blue-300">Closing Balance</div>
                  <div className="text-xs sm:text-sm font-mono font-extrabold text-[#1668e3] dark:text-blue-300 mt-0.5">
                    {formatINR(Math.abs(todayDailyBal.closing_balance))}{' '}
                    <span className="text-[10px] font-bold">
                      {todayDailyBal.closing_balance >= 0 ? 'DR' : 'CR'}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Today&apos;s Debit</div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {formatINR(todayDailyBal.today_debit)}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/60 dark:border-rose-500/20">
                  <div className="text-[11px] text-rose-700 dark:text-rose-400">Today&apos;s Credit</div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                    {formatINR(todayDailyBal.today_credit)}
                  </div>
                </div>
              </div>

              {/* Daily Balance Register Summary (from /api/daily-balance/list) */}
              <div className="pt-2.5 border-t border-slate-100 dark:border-white/10">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Daily Balance Register</span>
                  <span>{dailyBalanceCount} accounts</span>
                </div>
                {dailyBalanceError ? (
                  <div className="text-[11px] text-rose-500">{dailyBalanceError}</div>
                ) : dailyBalanceTotals ? (
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                      <div className="text-[10px] text-slate-400">Amount</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate">
                        {formatINR(dailyBalanceTotals.total_amount, 2)}
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-amber-50/60 dark:bg-amber-500/10 border border-amber-200/50 dark:border-amber-500/20">
                      <div className="text-[10px] text-amber-700 dark:text-amber-400">Gold Fine</div>
                      <div className="font-mono font-bold text-amber-800 dark:text-amber-300 truncate">
                        {Number(dailyBalanceTotals.total_gold_fine || 0).toFixed(3)}g
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Silver Fine</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate">
                        {Number(dailyBalanceTotals.total_silver_fine || 0).toFixed(3)}g
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">No Daily Balance records found.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Gold & Silver Rate Trend Chart (replaces Monthly Trend) */}
        <div className="lg:col-span-8 bg-white dark:bg-[#12161f] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Gold &amp; Silver Rate Trend</h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Gold Rate
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Silver Rate
                </span>
              </div>

              <select
                value={ratePeriod}
                onChange={(e) => setRatePeriod(e.target.value as any)}
                aria-label="Rate Trend Period"
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="7d">7 Days</option>
                <option value="15d">15 Days</option>
                <option value="30d">30 Days</option>
                <option value="3m">3 Months</option>
                <option value="6m">6 Months</option>
                <option value="1y">1 Year</option>
              </select>
            </div>
          </div>

          <div className="relative w-full h-[175px]">
            {loading && !data ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" /> Loading rate trend...
              </div>
            ) : rateChart.pts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No historical Gold &amp; Silver rate records found for this period.
              </div>
            ) : (
              <>
                <svg viewBox={`0 0 ${rateChart.W} ${rateChart.H}`} className="w-full h-full overflow-visible">
                  {rateChart.yTicks.map((t, idx) => (
                    <g key={idx}>
                      <line
                        x1={rateChart.padL}
                        y1={t.y}
                        x2={rateChart.W - rateChart.padR}
                        y2={t.y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-white/[0.06]"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={rateChart.padL - 8}
                        y={t.y + 3}
                        textAnchor="end"
                        fontSize="10"
                        fill="currentColor"
                        className="text-slate-400 dark:text-slate-500"
                      >
                        ₹{t.label}
                      </text>
                    </g>
                  ))}

                  <path d={rateChart.goldPath} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={rateChart.silverPath} fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                  {rateChart.pts.map((p, i) => (
                    <g
                      key={p.date}
                      onMouseEnter={() => setHoveredRateIdx(i)}
                      onMouseLeave={() => setHoveredRateIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect x={p.x - 14} y={rateChart.padT} width="28" height={rateChart.plotH} fill="transparent" />
                      <circle cx={p.x} cy={p.yGold} r={hoveredRateIdx === i ? 5 : 3.5} fill="#fff" stroke="#f59e0b" strokeWidth="2.2" />
                      <circle cx={p.x} cy={p.ySilver} r={hoveredRateIdx === i ? 5 : 3.5} fill="#fff" stroke="#64748b" strokeWidth="2.2" />
                      {(i % rateChart.xStep === 0 || i === rateChart.pts.length - 1) && (
                        <text
                          x={p.x}
                          y={rateChart.H - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fill="currentColor"
                          className="text-slate-500 dark:text-slate-400"
                        >
                          {p.label}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>

                {hoveredRateIdx !== null && rateChart.pts[hoveredRateIdx] && (
                  <div className="absolute top-1 right-2 z-20 bg-slate-900/95 text-white rounded-xl px-3 py-2 text-[11px] shadow-lg pointer-events-none space-y-0.5">
                    <div className="font-bold text-slate-200 border-b border-white/10 pb-1 mb-1">
                      {formatDisplayDate(rateChart.pts[hoveredRateIdx].date)}
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-amber-300">Gold (24K):</span>
                      <span className="font-mono font-semibold">{formatINR(rateChart.pts[hoveredRateIdx].gold_rate)}/10g</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-300">Silver (999):</span>
                      <span className="font-mono font-semibold">{formatINR(rateChart.pts[hoveredRateIdx].silver_rate)}/kg</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Latest Gold & Silver Rate Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20">
              <div>
                <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Latest Gold Rate (24K)</div>
                <div className="text-[10px] text-amber-700/70 dark:text-amber-400/70">
                  {rateTrend.latest ? `As on ${formatDisplayDate(rateTrend.latest.date)} • ${rateTrend.latest.gold_unit}` : 'No rate recorded'}
                </div>
              </div>
              <div className="text-base font-extrabold font-mono text-amber-700 dark:text-amber-300">
                {rateTrend.latest ? formatINR(rateTrend.latest.gold_rate, 0) : '—'}
              </div>
            </div>

            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
              <div>
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Latest Silver Rate (999)</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {rateTrend.latest ? `As on ${formatDisplayDate(rateTrend.latest.date)} • ${rateTrend.latest.silver_unit}` : 'No rate recorded'}
                </div>
              </div>
              <div className="text-base font-extrabold font-mono text-slate-800 dark:text-slate-100">
                {rateTrend.latest ? formatINR(rateTrend.latest.silver_rate, 0) : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Invoices (Full width so Actions & all 10 columns fit with zero scrolling) */}
      <div className="bg-white dark:bg-[#12161f] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1668e3]" />
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Recent Invoices</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/invoice-history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1668e3] hover:text-[#1257c2] cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {printSuccess && (
          <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{printSuccess}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1100px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0b0e14] text-slate-700 dark:text-slate-400 font-semibold text-[11px] uppercase border-b border-slate-200 dark:border-white/[0.08]">
                <th className="p-3">Invoice No</th>
                <th className="p-3">Party Name</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-center">Type</th>
                <th className="p-3 text-center">Items</th>
                <th className="p-3 text-right">Taxable (₹)</th>
                <th className="p-3 text-right">GST (₹)</th>
                <th className="p-3 text-right">Total (₹)</th>
                <th className="p-3 text-right">Paid (₹)</th>
                <th className="p-3 text-right">Outstanding (₹)</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] font-mono">
              {invoicesLoading ? (
                <tr>
                  <td colSpan={12} className="p-10 text-center">
                    <Loader2 className="w-6 h-6 mx-auto animate-spin text-amber-500" />
                    <p className="text-xs text-slate-500 mt-2">Loading invoices...</p>
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-10 text-center text-slate-500">No invoices found.</td>
                </tr>
              ) : (
                invoices.map((invoice: any) => (
                  <tr key={invoice.id || invoice.rawId} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition">
                    <td className="p-3 font-sans font-semibold text-slate-900 dark:text-white">{invoice.voucher_no || invoice.invoice_no || '-'}</td>
                    <td className="p-3 font-sans">
                      <div className="font-semibold text-slate-900 dark:text-white">{invoice.account_name || invoice.party_name || 'Walk-in Customer'}</div>
                      <div className="text-[10px] text-slate-500">{invoice.account_mobile || invoice.party_mobile || '-'}</div>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-400 text-[11px]">{invoice.voucher_date || invoice.invoice_date || '-'}</td>
                    <td className="p-3 text-center">{invoice.voucher_type || invoice.invoice_type || '-'}</td>
                    <td className="p-3 text-center">{invoice.items_count ?? 0}</td>
                    <td className="p-3 text-right">{Number(invoice.gross_amount ?? invoice.subtotal ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right">{Number(invoice.tax_amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-bold">{Number(invoice.net_amount ?? invoice.grand_total ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right">{Number(invoice.paid_amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right">{Number(invoice.outstanding_amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3 text-center font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${invoice.payment_status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : invoice.payment_status === 'PARTIAL' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                        {invoice.payment_status || 'UNPAID'}
                      </span>
                    </td>
                    <td className="p-3 text-center font-sans">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button type="button" onClick={() => handleViewInvoice(Number(invoice.id || invoice.rawId))} className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] hover:border-blue-400 text-slate-600 hover:text-blue-700 transition" title="View">View</button>
                        <button type="button" onClick={() => handlePrintInvoice(Number(invoice.id || invoice.rawId), String(invoice.voucher_no || invoice.invoice_no || ''))} className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] hover:border-amber-400 text-slate-600 hover:text-amber-700 transition" title="Print">Print</button>
                        <button type="button" onClick={() => handleDownloadInvoicePdf(Number(invoice.id || invoice.rawId))} className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] hover:border-amber-400 text-slate-600 hover:text-amber-700 transition" title="PDF">PDF</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (5 records per page) */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Page <strong className="text-slate-700 dark:text-slate-200">{invoicePage}</strong> of{' '}
            <strong className="text-slate-700 dark:text-slate-200">{totalInvoicePages}</strong>
            {invoiceTotal > 0 ? ` (${invoiceTotal} total)` : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInvoicePage((p) => Math.max(1, p - 1))}
              disabled={invoicePage <= 1 || invoicesLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => setInvoicePage((p) => Math.min(totalInvoicePages, p + 1))}
              disabled={invoicePage >= totalInvoicePages || invoicesLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Exact Invoice Details Popup reused from /invoice-history */}
      <InvoiceDetailModal invoice={viewingInvoice} onClose={() => setViewingInvoice(null)} />

      {/* Dates To Remember Login Popup (1st img top + table + 2nd img bottom) */}
      {reminderModalOpen && reminderSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-5">
          <div className="w-full max-w-6xl bg-[#f0f1f4] dark:bg-[#12161f] border border-slate-300 dark:border-white/10 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Top Header matching 1st image */}
            <div className="px-4 py-3 border-b border-slate-300 dark:border-white/10 bg-[#f0f1f4] dark:bg-white/[0.03] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-[#6b0f1a] dark:text-amber-400 tracking-tight">Dates To Remember</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">From</span>
                  <input
                    type="date"
                    value={popupFromDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setPopupFromDate(next);
                      void loadPopupRows(popupCategory, next, popupToDate);
                    }}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs"
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200 ml-1">To</span>
                  <input
                    type="date"
                    value={popupToDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setPopupToDate(next);
                      void loadPopupRows(popupCategory, popupFromDate, next);
                    }}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <div className="border border-slate-300 dark:border-white/15 rounded bg-[#f4f5f7] dark:bg-white/[0.02] px-3 py-2">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-1 text-xs">
                    {POPUP_CATEGORIES.map((c) => {
                      const active = popupCategory === c.key;
                      return (
                        <label key={c.key} className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap text-slate-800 dark:text-slate-200">
                          <input
                            type="radio"
                            name="popup-reminder-category"
                            checked={active}
                            onChange={() => {
                              setPopupCategory(c.key);
                              void loadPopupRows(c.key, popupFromDate, popupToDate);
                            }}
                            className="accent-blue-600 cursor-pointer"
                          />
                          <span className={active ? 'font-bold text-slate-950 dark:text-white' : 'font-medium'}>{c.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.setItem('rudra_reminders_dismissed', '1');
                    setReminderModalOpen(false);
                  }}
                  className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Table Body */}
            <div className="p-3 overflow-auto flex-1">
              {popupLoading ? (
                <div className="py-10 flex items-center justify-center text-xs text-slate-400 bg-white dark:bg-transparent border border-slate-300 dark:border-white/10 rounded">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading reminders...
                </div>
              ) : popupRows.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 bg-white dark:bg-transparent border border-slate-300 dark:border-white/10 rounded">
                  No pending or upcoming reminders.
                </div>
              ) : (
                <div className="bg-white dark:bg-[#0e121a] border border-slate-300 dark:border-white/10 rounded overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="bg-[#f3f4f6] dark:bg-white/[0.04] border-b border-slate-300 dark:border-white/10 text-slate-800 dark:text-slate-200">
                      <tr>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Type</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Party Name</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Phone</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Description</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Status</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Tran.Date</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Due Date</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Over Days</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Gold</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Silver</th>
                        <th className="px-2.5 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Amount</th>
                        <th className="px-2 py-2 text-center font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">Flag</th>
                        <th className="px-2 py-2 text-center font-semibold whitespace-nowrap">Done</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                      {popupRows.map((r, idx) => {
                        const fmtDate = (d?: string | null) => {
                          if (!d) return '—';
                          const p = d.slice(0, 10).split('-');
                          return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
                        };
                        const isSelected = popupSelectedId === r.id || (popupSelectedId === null && idx === 0);
                        const typeLabel = r.source_type === 'DAILY_BALANCE' ? 'Balance' : r.reminder_type.replace(/_/g, ' ');
                        return (
                          <tr
                            key={r.id}
                            onClick={() => setPopupSelectedId(r.id)}
                            className={`cursor-pointer ${isSelected ? 'bg-blue-50/40 dark:bg-blue-500/10' : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'}`}
                          >
                            <td className={`px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 whitespace-nowrap font-medium ${isSelected ? 'bg-[#1a73e8] text-white font-semibold' : 'text-slate-800 dark:text-slate-200'}`}>
                              {typeLabel}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {r.party_name}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {r.phone || ''}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 max-w-[220px] truncate" title={r.description}>
                              {r.description}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {r.status === 'PENDING' ? '' : r.status}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 font-mono text-center text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {fmtDate(r.transaction_date)}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 font-mono text-center text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {fmtDate(r.snoozed_until || r.due_date)}
                            </td>
                            <td className={`px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-right font-mono whitespace-nowrap ${r.over_days > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>
                              {r.over_days}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-right font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {Number(r.gold_wt || 0).toFixed(3)}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-right font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {Number(r.silver_wt || 0).toFixed(3)}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-right font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {Number(r.amount || 0).toFixed(2)}
                            </td>
                            <td className="px-2.5 py-1.5 border-r border-slate-200 dark:border-white/10 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={Boolean(r.is_flagged)}
                                onChange={() => void handlePopupToggleFlag(r.id)}
                                className="w-3.5 h-3.5 accent-blue-600 cursor-pointer align-middle"
                              />
                            </td>
                            <td className="px-2 py-1 text-center" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                disabled={completingReminderId === r.id}
                                onClick={() => void handleCompletePopupReminder(r.id)}
                                title="Mark Complete"
                                className="p-1 rounded border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                              >
                                {completingReminderId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Bottom Action Bar matching 2nd image */}
            <div className="px-4 py-2.5 border-t border-slate-300 dark:border-white/10 bg-[#f0f1f4] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => printReport(buildPopupReportOptions())}
                  className="px-4 py-1.5 rounded border border-slate-300 dark:border-white/15 bg-[#e5e7eb] hover:bg-slate-300 dark:bg-white/10 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={handlePopupExportCsv}
                  className="px-4 py-1.5 rounded border border-slate-300 dark:border-white/15 bg-[#e5e7eb] hover:bg-slate-300 dark:bg-white/10 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => void shareReportOnWhatsApp(buildPopupReportOptions())}
                  className="px-4 py-1.5 rounded border border-slate-300 dark:border-white/15 bg-[#e5e7eb] hover:bg-slate-300 dark:bg-white/10 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  Forward
                </button>
                <button
                  type="button"
                  onClick={() => void handlePopupDueDate()}
                  className="ml-4 px-5 py-1.5 rounded border border-slate-300 dark:border-white/15 bg-[#e5e7eb] hover:bg-slate-300 dark:bg-white/10 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  Due Date
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.setItem('rudra_reminders_dismissed', '1');
                    setReminderModalOpen(false);
                  }}
                  className="px-4 py-1.5 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Close
                </button>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

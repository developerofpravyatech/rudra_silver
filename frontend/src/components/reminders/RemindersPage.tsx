import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Plus,
  Search,
  RefreshCw,
  Printer,
  FileDown,
  Share2,
  Star,
  CheckCircle2,
  Clock,
  Calendar,
  Edit3,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Loader2,
} from 'lucide-react';
import Swal from 'sweetalert2';
import {
  fetchReminders,
  createReminder,
  updateReminder,
  completeReminder,
  snoozeReminder,
  toggleReminderFlag,
  updateReminderDueDate,
  deleteReminder,
  type ReminderCategoryKey,
  type ReminderRecord,
} from '../../services/api';
import { printReport, shareReportOnWhatsApp, type ReportPdfOptions } from '../../utils/reportPdf';
import { notify } from '../../utils/notify';
<<<<<<< HEAD
import { downloadCsv } from '../../utils/csv';
=======
>>>>>>> eac122bc8e0043209ff16a92f5fc149d9b9fce1d

const CATEGORIES: Array<{ key: ReminderCategoryKey; label: string }> = [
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

const TYPE_LABEL: Record<string, string> = {
  ORDER_DUE_DATE: 'Order Due',
  REPAIR_DUE_DATE: 'Repair Due',
  PDC: 'PDC',
  DUE_PAYMENT: 'Due Payment',
  KARIGAR_DUE_DATE: 'Karigar Due',
  GENERAL: 'General',
  GIRVI: 'Girvi',
  KITTY: 'Kitty',
};

const emptyForm = (): Partial<ReminderRecord> => ({
  reminder_type: 'GENERAL',
  title: '',
  party_name: '',
  phone: '',
  description: '',
  transaction_date: new Date().toISOString().slice(0, 10),
  due_date: new Date().toISOString().slice(0, 10),
  amount: 0,
  status: 'PENDING',
  notes: '',
});

export const RemindersPage: React.FC = () => {
  const [category, setCategory] = useState<ReminderCategoryKey>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dueFilter, setDueFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('due_date');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');
  const [page, setPage] = useState(1);
  const limit = 25;

  const [rows, setRows] = useState<ReminderRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState({ overdue_count: 0, due_today_count: 0, upcoming_count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Partial<ReminderRecord>>(emptyForm());
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchReminders({
        category,
        from_date: fromDate,
        to_date: toDate,
        due_filter: dueFilter,
        status: statusFilter,
        search,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        limit,
      });
      setRows(Array.isArray(res.data) ? res.data : []);
      setTotal(res.total || 0);
      setCounts(res.counts || {});
      if (res.summary) setSummary(res.summary);
    } catch (e: any) {
      setError(e.message || 'Failed to load reminders.');
    } finally {
      setLoading(false);
    }
  }, [category, fromDate, toDate, dueFilter, statusFilter, search, sortBy, sortOrder, page, limit]);

  useEffect(() => { void load(); }, [load]);

  const handleSort = (col: string) => {
    if (sortBy === col) setSortOrder((o) => (o === 'ASC' ? 'DESC' : 'ASC'));
    else { setSortBy(col); setSortOrder('ASC'); }
    setPage(1);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (r: ReminderRecord) => {
    setEditingId(r.id);
    setForm({
      reminder_type: r.reminder_type,
      title: r.title || '',
      party_name: r.party_name || '',
      phone: r.phone || '',
      description: r.description || '',
      transaction_date: r.transaction_date || '',
      due_date: r.due_date || '',
      amount: Number(r.amount || 0),
      status: r.status,
      notes: r.notes || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleFormSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.due_date) { setFormError('Due Date is required.'); return; }
    if (!form.description?.trim()) { setFormError('Description is required.'); return; }
    setFormSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await updateReminder(editingId, form);
        notify.success('Reminder updated successfully.');
      } else {
        await createReminder(form);
        notify.success('Reminder created successfully.');
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save reminder.');
    } finally {
      setFormSaving(false);
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await completeReminder(id);
      notify.success('Reminder marked as completed.');
      await load();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to complete reminder.');
    }
  };

  const handleSnooze = async (r: ReminderRecord) => {
    const res = await Swal.fire({
      title: 'Postpone / Snooze Reminder',
      input: 'date',
      inputLabel: 'Snooze Until',
      inputValue: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      showCancelButton: true,
      confirmButtonText: 'Snooze',
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      await snoozeReminder(r.id, { snoozed_until: res.value });
      notify.success(`Reminder snoozed until ${res.value}.`);
      await load();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to snooze reminder.');
    }
  };

  const handleDueDateUpdate = async (r: ReminderRecord) => {
    const res = await Swal.fire({
      title: 'Update Due Date',
      input: 'date',
      inputLabel: `${r.party_name}${r.description ? ` — ${r.description}` : ''}`,
      inputValue: r.due_date,
      showCancelButton: true,
      confirmButtonText: 'Update Due Date',
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      await updateReminderDueDate(r.id, res.value);
      notify.success(`Due date updated to ${res.value}.`);
      await load();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to update due date.');
    }
  };

  const handleBottomDueDate = () => {
    const target = rows.find((r) => r.id === selectedId) || rows.find((r) => r.is_flagged === 1);
    if (!target) {
      notify.warning('Please select a reminder row (click on a row) to update its Due Date.');
      return;
    }
    void handleDueDateUpdate(target);
  };

  const handleToggleFlag = async (id: number) => {
    try {
      await toggleReminderFlag(id);
      await load();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to toggle flag.');
    }
  };

  const handleDelete = async (r: ReminderRecord) => {
    const res = await Swal.fire({
      title: 'Delete Reminder?',
      text: `Remove "${r.description || r.party_name}" for ${r.party_name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete',
    });
    if (!res.isConfirmed) return;
    try {
      await deleteReminder(r.id);
      notify.success('Reminder deleted.');
      await load();
    } catch (err: any) {
      notify.error(err, err?.message || 'Failed to delete reminder.');
    }
  };

  const buildReportOptions = (): ReportPdfOptions => ({
    title: `Dates To Remember (${CATEGORIES.find((c) => c.key === category)?.label || 'All'})`,
    filename: `Dates_To_Remember_${new Date().toISOString().slice(0, 10)}.pdf`,
    orientation: 'landscape',
    filters: [
      ...(category !== 'ALL' ? [{ label: 'Category', value: category }] : []),
      ...(fromDate ? [{ label: 'From', value: fromDate }] : []),
      ...(toDate ? [{ label: 'To', value: toDate }] : []),
    ],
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
    data: rows.map((r) => ({
      type: r.source_type === 'DAILY_BALANCE' ? 'Balance' : (TYPE_LABEL[r.reminder_type] || r.reminder_type),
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

  const handleExportCsv = () => {
    const headers = ['Type', 'Party Name', 'Phone', 'Description', 'Status', 'Transaction Date', 'Due Date', 'Over Days', 'Gold (g)', 'Silver (g)', 'Amount', 'Flagged'];
<<<<<<< HEAD
    const csvRows = rows.map((r) => [
      TYPE_LABEL[r.reminder_type] || r.reminder_type,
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
      ...rows.map((r) =>
        [
          `"${TYPE_LABEL[r.reminder_type] || r.reminder_type}"`,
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

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d] p-4 md:p-6">
      <div className="max-w-[1400px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              Dates To Reminders
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Overdue: <span className="font-bold text-rose-600 dark:text-rose-400">{summary.overdue_count}</span> •
              Due Today: <span className="font-bold text-amber-600 dark:text-amber-400">{summary.due_today_count}</span> •
              Upcoming: <span className="font-bold text-emerald-600 dark:text-emerald-400">{summary.upcoming_count}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={openCreate}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer">
              <Plus className="w-4 h-4" /> New Reminder
            </button>
            <button type="button" onClick={() => printReport(buildReportOptions())}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
              <Printer className="w-4 h-4" /> Print
            </button>
            <button type="button" onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
              <FileDown className="w-4 h-4" /> Export
            </button>
            <button type="button" onClick={() => void shareReportOnWhatsApp(buildReportOptions())}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 cursor-pointer">
              <Share2 className="w-4 h-4" /> Forward
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-2 shadow-sm flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            const cnt = counts[c.key] ?? 0;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => { setCategory(c.key); setPage(1); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${active
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
              >
                <span>{c.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${active ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300'}`}>
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex flex-wrap gap-3 items-center">
          <div className="flex-1 min-w-[220px] relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search Party Name, Phone, Description..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30" />
          </div>
          <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} title="From Due Date"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs" />
          <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} title="To Due Date"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs" />
          <select value={dueFilter} onChange={(e) => { setDueFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs">
            <option value="ALL">All Due States</option>
            <option value="OVERDUE">Overdue</option>
            <option value="DUE_TODAY">Due Today</option>
            <option value="UPCOMING">Upcoming</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 text-xs">
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="SNOOZED">Snoozed</option>
            <option value="COMPLETED">Completed</option>
          </select>
          <button type="button" onClick={() => { setFromDate(''); setToDate(''); setDueFilter('ALL'); setStatusFilter('ALL'); setSearch(''); setPage(1); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold cursor-pointer" onClick={() => handleSort('reminder_type')}>Type</th>
                  <th className="px-3 py-2.5 text-left font-semibold cursor-pointer" onClick={() => handleSort('party_name')}>Party Name</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Phone</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Description</th>
                  <th className="px-3 py-2.5 text-left font-semibold cursor-pointer" onClick={() => handleSort('status')}>Status</th>
                  <th className="px-3 py-2.5 text-left font-semibold cursor-pointer" onClick={() => handleSort('transaction_date')}>Txn Date</th>
                  <th className="px-3 py-2.5 text-left font-semibold cursor-pointer" onClick={() => handleSort('due_date')}>Due Date</th>
                  <th className="px-3 py-2.5 text-right font-semibold cursor-pointer" onClick={() => handleSort('over_days')}>Over Days</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Gold</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Silver</th>
                  <th className="px-3 py-2.5 text-right font-semibold cursor-pointer" onClick={() => handleSort('amount')}>Amount</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Flag</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {loading ? (
                  <tr><td colSpan={13} className="py-12 text-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={13} className="py-12 text-center text-slate-400">No reminders found for the selected filters.</td></tr>
                ) : rows.map((r) => {
                  const isOver = r.urgency === 'OVERDUE';
                  const isToday = r.urgency === 'DUE_TODAY';
                  const isSelected = selectedId === r.id;
                  const typeDisplay = r.source_type === 'DAILY_BALANCE' ? 'Balance' : (TYPE_LABEL[r.reminder_type] || r.reminder_type);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      className={`transition-colors cursor-pointer ${isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-500/10 ring-1 ring-inset ring-blue-300 dark:ring-blue-500/30'
                        : isOver
                          ? 'bg-rose-50/40 dark:bg-rose-500/[0.04]'
                          : isToday
                            ? 'bg-amber-50/40 dark:bg-amber-500/[0.04]'
                            : 'hover:bg-slate-50/60 dark:hover:bg-white/[0.02]'
                        }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200">
                          {typeDisplay}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-100">{r.party_name}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.phone || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 max-w-[240px] truncate" title={r.description}>{r.description}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : r.status === 'SNOOZED' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                            : isOver ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                          }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-500 whitespace-nowrap">{r.transaction_date || '—'}</td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">{r.snoozed_until || r.due_date}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold whitespace-nowrap">
                        {r.status === 'COMPLETED' ? (
                          <span className="text-slate-400">0</span>
                        ) : r.over_days > 0 ? (
                          <span className="text-rose-600 dark:text-rose-400">+{r.over_days}d</span>
                        ) : r.over_days === 0 ? (
                          <span className="text-amber-600 dark:text-amber-400">Today</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">{Math.abs(r.over_days)}d left</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-amber-700 dark:text-amber-300">{Number(r.gold_wt || 0).toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700 dark:text-slate-200">{Number(r.silver_wt || 0).toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        ₹{Number(r.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button type="button" onClick={() => void handleToggleFlag(r.id)} title="Flag / Select Important"
                          className="p-1 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10 cursor-pointer">
                          <Star className={`w-4 h-4 ${r.is_flagged ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-600'}`} />
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {r.status !== 'COMPLETED' && (
                            <button type="button" onClick={() => void handleComplete(r.id)} title="Mark Completed"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 cursor-pointer">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button type="button" onClick={() => void handleSnooze(r)} title="Snooze / Postpone"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-500/10 cursor-pointer">
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); openEdit(r); }} title="Edit Reminder"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 cursor-pointer">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); void handleDueDateUpdate(r); }} title="Update Due Date"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 cursor-pointer">
                            <Calendar className="w-3.5 h-3.5" />
                          </button>

                          <button type="button" onClick={(e) => { e.stopPropagation(); void handleDelete(r); }} title="Delete"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-white/5 text-xs">
              <span className="text-slate-500">Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</span>
              <div className="flex items-center gap-2">
                <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 cursor-pointer">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2">Page {page} / {totalPages}</span>
                <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 cursor-pointer">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {/* Bottom Action Bar (matching old software: Print, Export, Forward, Due Date) */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/[0.02]">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => printReport(buildReportOptions())}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button type="button" onClick={handleExportCsv}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer">
                <FileDown className="w-4 h-4" /> Export
              </button>
              <button type="button" onClick={() => void shareReportOnWhatsApp(buildReportOptions())}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 cursor-pointer">
                <Share2 className="w-4 h-4" /> Forward
              </button>
            </div>
            <button type="button" onClick={handleBottomDueDate}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer">
              <Calendar className="w-4 h-4" /> Due Date
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-white dark:bg-[#12161f] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.03]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{editingId ? 'Edit Reminder' : 'New Reminder'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleFormSave} className="p-5 space-y-3 text-xs">
              {formError && <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 text-xs">{formError}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reminder Type</label>
                  <select value={form.reminder_type || 'GENERAL'} onChange={(e) => setForm({ ...form, reminder_type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100">
                    {CATEGORIES.filter((c) => c.key !== 'ALL' && c.key !== 'SELECTED').map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reminder Title</label>
                  <input type="text" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Payment Follow-up"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Party Name</label>
                  <input type="text" value={form.party_name || ''} onChange={(e) => setForm({ ...form, party_name: e.target.value })} placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
                  <input type="text" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Transaction Date</label>
                  <input type="date" value={form.transaction_date || ''} onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Due Date *</label>
                  <input type="date" required value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
                  <input type="number" step="0.01" value={form.amount ?? 0} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Status</label>
                  <select value={form.status || 'PENDING'} onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100">
                    <option value="PENDING">Pending</option>
                    <option value="SNOOZED">Snoozed</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Description *</label>
                <input type="text" required value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Reminder description..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
                <textarea rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-100 resize-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold">Cancel</button>
                <button type="submit" disabled={formSaving} className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold">
                  {formSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

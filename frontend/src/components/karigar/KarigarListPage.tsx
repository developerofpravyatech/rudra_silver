import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, RefreshCw, Download, Edit2, Trash2, Loader2, Printer, FileDown,
  Power, Users2, Eye, ChevronLeft, ChevronRight,
  MapPin, Phone, Coins
} from 'lucide-react';
import { printReport, downloadReportPdf, ReportPdfOptions } from '../../utils/reportPdf';
import {
  fetchKarigars, fetchKarigarFilterOptions,
  toggleKarigarStatus, deleteKarigar,
} from '../../services/api';
import type { KarigarRecord, KarigarFilterParams } from '../../types';
import { showErrorAlert } from '../../utils/alert';
import { notify, confirmDelete, confirmAction } from '../../utils/notify';

interface Props {
  onNavigateAdd: () => void;
  onNavigateEdit: (id: number) => void;
  onBackToDashboard: () => void;
}

export const KarigarListPage: React.FC<Props> = ({ onNavigateAdd, onNavigateEdit }) => {
  useEffect(() => {
    document.title = 'Karigar | Rudra Silver';
  }, []);

  const [viewing, setViewing]       = useState<any>(null);
  const [items, setItems]           = useState<KarigarRecord[]>([]);
  const [total, setTotal]           = useState(0);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [cities, setCities]         = useState<string[]>([]);
  const [filters, setFilters]       = useState<KarigarFilterParams>({
    search: '', city: '', status: '', sort_by: 'name', sort_order: 'ASC', page: 1, limit: 25,
  });

  const totalPages = Math.ceil(total / (filters.limit ?? 25));

  const load = useCallback(async () => {
    try {
      setLoading(true); setError('');
      const result = await fetchKarigars(filters);
      setItems(result.items ?? []);
      setTotal(result.total);
    } catch (e: any) {
      setError(e.message);
      showErrorAlert(e.message || 'Failed to load Karigar list.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetchKarigarFilterOptions().then(d => setCities(d.cities || [])).catch(() => {});
  }, []);

  const handleDelete = async (record: KarigarRecord) => {
    const ok = await confirmDelete(`Delete Karigar "${record.karigar_name}"? This cannot be undone.`, 'Delete Karigar?');
    if (!ok) return;
    const tid = notify.loading('Deleting karigar...');
    try {
      await deleteKarigar(record.id);
      notify.dismiss(tid);
      notify.success(`Karigar "${record.karigar_name}" deleted.`);
      load();
    } catch (e: any) {
      notify.dismiss(tid);
      showErrorAlert('Error deleting karigar: ' + (e.message || ''));
    }
  };

  const handleToggle = async (record: KarigarRecord) => {
    const action = record.status === 'Active' ? 'Deactivate' : 'Activate';
    const ok = await confirmAction({ title: `${action} Karigar?`, text: `${action} "${record.karigar_name}"?`, confirmText: `Yes, ${action}`, icon: 'question', confirmColor: '#2563eb' });
    if (!ok) return;
    try {
      await toggleKarigarStatus(record.id);
      notify.success(`Karigar "${record.karigar_name}" ${action.toLowerCase()}d.`);
      load();
    } catch (e: any) {
      showErrorAlert('Error toggling karigar status: ' + (e.message || ''));
    }
  };

  const handleExport = () => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.city) params.set('city', filters.city);
    if (filters.is_active !== '') params.set('is_active', filters.is_active ?? '');
    params.set('format', 'csv');
    window.open(`/api/karigar/export?${params.toString()}`, '_blank');
  };

  const buildReportOptions = async (): Promise<ReportPdfOptions> => {
    const res = await fetchKarigars({ ...filters, page: 1, limit: 500 });
    return {
      title: 'Karigar Master List',
      filename: `Karigar_Master_${new Date().toISOString().slice(0, 10)}.pdf`,
      orientation: 'landscape',
      filters: [
        ...(filters.search ? [{ label: 'Search', value: filters.search }] : []),
        ...(filters.city ? [{ label: 'City', value: filters.city }] : []),
      ],
      columns: [
        { header: 'Code', dataKey: 'account_code' },
        { header: 'Karigar Name', dataKey: 'name' },
        { header: 'Mobile', dataKey: 'mobile' },
        { header: 'City', dataKey: 'city' },
        { header: 'Fine Silver(g)', dataKey: 'silver', align: 'right' },
        { header: 'Fine Gold(g)', dataKey: 'gold', align: 'right' },
        { header: 'Balance (INR)', dataKey: 'bal', align: 'right' },
        { header: 'Status', dataKey: 'status', align: 'center' },
      ],
      data: res.items.map(k => ({
        account_code: k.karigar_code,
        name: k.karigar_name,
        mobile: k.mobile || '—',
        city: k.city || '—',
        silver: Number(k.opening_silver_balance || 0).toFixed(3),
        gold: Number(k.opening_gold_balance || 0).toFixed(3),
        bal: Number(k.opening_amount || 0).toFixed(2),
        status: k.status,
      })),
    };
  };

  const setPage = (p: number) => setFilters(f => ({ ...f, page: p }));

  const limit = filters.limit ?? 25;
  const page = filters.page ?? 1;
  const card = 'bg-white dark:bg-[#12161f] rounded-2xl border border-slate-200 dark:border-white/10 shadow-xs';
  const plain = 'px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1a1f2b] hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer';
  const field = 'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0d1017] text-xs text-slate-800 dark:text-slate-100';
  const act = 'px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs transition cursor-pointer';
  const none = <span className="text-slate-400">—</span>;

  return (
    <div className="kl-page flex-1 p-4 sm:p-6 max-w-[1600px] mx-auto w-full space-y-4">
      <div className={`${card} p-5`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
              <Users2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Karigar Management</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">Karigar List</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                Dashboard &nbsp;/&nbsp; Karigar Management &nbsp;/&nbsp; <span className="text-slate-800 dark:text-slate-200">Karigar List</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={async () => printReport(await buildReportOptions())} className={plain}><Printer className="w-3.5 h-3.5" /> Print</button>
            <button type="button" onClick={async () => downloadReportPdf(await buildReportOptions())} className={plain}><FileDown className="w-3.5 h-3.5" /> PDF</button>
            <button type="button" onClick={handleExport} className={plain}><Download className="w-3.5 h-3.5" /> CSV</button>
            <button type="button" onClick={load} disabled={loading} title="Refresh list" className={plain}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button type="button" onClick={onNavigateAdd} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> <span>Add Karigar</span>
            </button>
          </div>
        </div>

        <div className="pt-4 flex items-center space-x-2.5">
          <div className="w-1.5 h-5 bg-amber-500 rounded-full" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">Karigar List</h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">({total} {total === 1 ? 'record' : 'records'})</span>
        </div>

        <div className="kl-filters mt-4 pt-4 border-t border-slate-100 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search by name, code, mobile..." value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} className={`${field} pl-9`} />
          </div>
          <select value={filters.city} onChange={e => setFilters(f => ({ ...f, city: e.target.value, page: 1 }))} className={field}>
            <option value="">All Cities</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filters.status ?? ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))} className={field}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button type="button" onClick={() => setFilters({ search: '', city: '', status: '', sort_by: 'name', sort_order: 'ASC', page: 1, limit: 25 })}
            className="justify-self-start text-xs text-amber-700 dark:text-amber-400 hover:underline">Reset</button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm">
          ⚠ {error} <button type="button" onClick={() => load()} className="ml-2 font-semibold underline">Try again</button>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[700px]">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-[#1a1f2b] border-b border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 font-bold text-xs whitespace-nowrap">
                <th className="py-3 px-4 border-r border-slate-200 dark:border-white/10 min-w-[200px]">Name</th>
                <th className="py-3 px-3.5 border-r border-slate-200 dark:border-white/10 min-w-[140px]">Mobile</th>
                <th className="py-3 px-3.5 border-r border-slate-200 dark:border-white/10 min-w-[140px]">City</th>
                <th className="py-3 px-3.5 border-r border-slate-200 dark:border-white/10 min-w-[120px]">Country</th>
                <th className="py-3 px-3 text-center min-w-[200px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {loading ? (
                <tr><td colSpan={5} className="py-12 text-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-500 inline mr-2" /> Loading Karigar list...
                </td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-slate-500">
                  No Karigars found.
                  <button type="button" onClick={onNavigateAdd} className="ml-2 font-semibold text-amber-700 dark:text-amber-400 underline">Add Karigar</button>
                </td></tr>
              ) : items.map((k: any) => (
                <tr key={k.id} className="hover:bg-amber-50/40 dark:hover:bg-white/5 transition-colors duration-150 text-slate-800 dark:text-slate-200">
                  <td className="py-3 px-4 border-r border-slate-100 dark:border-white/10 font-semibold text-slate-900 dark:text-slate-100">{k.karigar_name}</td>
                  <td className="py-3 px-3.5 border-r border-slate-100 dark:border-white/10 text-slate-600 whitespace-nowrap">{k.mobile || none}</td>
                  <td className="py-3 px-3.5 border-r border-slate-100 dark:border-white/10 font-medium text-slate-700 whitespace-nowrap">{k.city || none}</td>
                  <td className="py-3 px-3.5 border-r border-slate-100 dark:border-white/10 text-slate-600 whitespace-nowrap">{k.country || 'India'}</td>
                  <td className="py-2.5 px-3 text-center whitespace-nowrap print:hidden">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button type="button" title="View Karigar Details" onClick={() => setViewing(k)} className={`${act} bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200`}><Eye className="w-3.5 h-3.5" /> View</button>
                      <button type="button" title="Edit Karigar" onClick={() => onNavigateEdit(k.id)} className={`${act} bg-amber-500 hover:bg-amber-600 text-white`}><Edit2 className="w-3.5 h-3.5" /> Edit</button>
                      <button type="button" title="Delete Karigar" onClick={() => handleDelete(k)} className={`${act} bg-[#ef4444] hover:bg-[#dc2626] text-white`}><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div>Showing <b>{total ? (page - 1) * limit + 1 : 0}</b> to <b>{Math.min(page * limit, total)}</b> of <b>{total}</b> records</div>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className={`${plain} disabled:opacity-40`}>Previous</button>
            <span>{page} / {totalPages || 1}</span>
            <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage(page + 1)} className={`${plain} disabled:opacity-40`}>Next</button>
          </div>
        </div>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setViewing(null)}>
          <div role="dialog" aria-modal="true" aria-label="Karigar details" className={`${card} w-full max-w-md p-6 space-y-3`} onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{viewing.karigar_name}</h3>
            <dl className="grid grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-200">
              {[
                ['Code', viewing.karigar_code], ['Mobile', viewing.mobile], ['City', viewing.city], ['State', viewing.state],
                ['Silver Fine (g)', Number(viewing.opening_silver_balance || 0).toFixed(3)],
                ['Amount (₹)', Number(viewing.opening_amount || 0).toFixed(2)], ['Status', viewing.status],
              ].map(([label, value]) => (
                <React.Fragment key={label}><dt className="text-slate-500 dark:text-slate-400">{label}</dt><dd className="font-semibold">{value || '—'}</dd></React.Fragment>
              ))}
            </dl>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { handleToggle(viewing); setViewing(null); }} className={plain}>
                <Power className="w-3.5 h-3.5" /> {viewing.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
              <button type="button" onClick={() => setViewing(null)} className={plain}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
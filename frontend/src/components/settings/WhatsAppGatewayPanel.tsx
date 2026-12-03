import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, CheckCircle2, RefreshCw, LogOut, Send, Save, QrCode } from 'lucide-react';
import {
  fetchWhatsAppStatus,
  fetchWhatsAppQr,
  whatsappTest,
  whatsappDisconnect,
  whatsappSend,
  whatsappUpdateConfig,
  type WhatsAppStatus,
} from '../../services/api';

export const WhatsAppGatewayPanel: React.FC = () => {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [panelUrl, setPanelUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [testPhone, setTestPhone] = useState('');
  const [testMsg, setTestMsg] = useState('Test from Rudra Silver ERP');
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const s = await fetchWhatsAppStatus();
      setStatus(s);
      setPanelUrl(s.panelUrl || '');
      setEnabled(true);
      if (s.status === 'qr' && s.qr) setQr(s.qr);
      else if (s.connected) setQr(null);
    } catch (e: any) {
      setFeedback(e.message || 'Failed to load status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!status || status.connected || status.status !== 'qr') return;
    const t = setInterval(() => { void refresh(); }, 4000);
    return () => clearInterval(t);
  }, [status, refresh]);

  const onSaveConfig = async () => {
    setLoading(true);
    try {
      const s = await whatsappUpdateConfig({ panelUrl, apiKey: apiKey || undefined, enabled });
      setStatus(s);
      setApiKey('');
      setFeedback('Configuration saved.');
    } catch (e: any) {
      setFeedback(e.message || 'Save failed.');
    } finally {
      setLoading(false);
    }
  };

  const onRefreshQr = async () => {
    setLoading(true);
    try {
      const q = await fetchWhatsAppQr();
      setQr(q.qr);
      setFeedback(q.connected ? 'Already connected.' : 'QR refreshed. Scan to connect.');
    } catch (e: any) {
      setFeedback(e.message || 'QR refresh failed.');
    } finally {
      setLoading(false);
    }
  };

  const onDisconnect = async () => {
    setLoading(true);
    try {
      const r = await whatsappDisconnect();
      setFeedback(r.message);
      setQr(null);
      void refresh();
    } catch (e: any) {
      setFeedback(e.message || 'Disconnect failed.');
    } finally {
      setLoading(false);
    }
  };

  const onTest = async () => {
    setLoading(true);
    try {
      const r = await whatsappTest();
      setStatus(r);
      setFeedback(r.message || 'Test complete.');
    } catch (e: any) {
      setFeedback(e.message || 'Test failed.');
    } finally {
      setLoading(false);
    }
  };

  const onSendTest = async () => {
    if (!testPhone.trim()) { setFeedback('Enter a phone number.'); return; }
    setLoading(true);
    try {
      const r = await whatsappSend(testPhone, testMsg);
      setFeedback(r.message);
    } catch (e: any) {
      setFeedback(e.message || 'Send failed.');
    } finally {
      setLoading(false);
    }
  };

  const connected = !!status?.connected;

  return (
    <div className="bg-white dark:bg-[#12161f] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">WhatsApp Gateway</h3>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${connected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
          {connected ? `Connected${status?.phone ? ' · ' + status.phone : ''}` : status?.status === 'qr' ? 'Waiting for QR' : 'Disconnected'}
        </span>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200">
          {feedback}
        </div>
      )}



      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSaveConfig} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50"><Save className="w-3.5 h-3.5" /> Save</button>
        <button type="button" onClick={onTest} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-50"><CheckCircle2 className="w-3.5 h-3.5" /> Test Connection</button>
        <button type="button" onClick={onRefreshQr} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-50"><RefreshCw className="w-3.5 h-3.5" /> Refresh QR</button>
        <button type="button" onClick={onDisconnect} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50"><LogOut className="w-3.5 h-3.5" /> Disconnect</button>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />}
      </div>

      {qr && !connected && (
        <div className="flex flex-col items-center gap-2 p-3 border border-slate-200 dark:border-white/10 rounded-xl">
          <img src={qr.startsWith('data:') ? qr : `data:image/png;base64,${qr}`} alt="WhatsApp QR" className="w-40 h-40" />
          <p className="text-[11px] text-slate-500">Scan this QR in WhatsApp → Linked Devices.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
        <div className="md:col-span-1">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Test Phone</label>
          <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="1234567895" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Test Message</label>
          <input value={testMsg} onChange={(e) => setTestMsg(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-sm" />
        </div>
      </div>
      <button type="button" onClick={onSendTest} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold disabled:opacity-50"><Send className="w-3.5 h-3.5" /> Send Test Message</button>
    </div>
  );
};
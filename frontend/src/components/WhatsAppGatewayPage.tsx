import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { WhatsAppGatewayPanel } from './settings/WhatsAppGatewayPanel';

interface WhatsAppGatewayPageProps {
  onBackToDashboard: () => void;
}

export const WhatsAppGatewayPage: React.FC<WhatsAppGatewayPageProps> = ({ onBackToDashboard }) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0d13] p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">WhatsApp Gateway</h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Connection, QR pairing, test messages and configuration</p>
          </div>
          <button
            onClick={onBackToDashboard}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/[0.05] transition flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        </div>

        <WhatsAppGatewayPanel />
      </div>
    </div>
  );
};
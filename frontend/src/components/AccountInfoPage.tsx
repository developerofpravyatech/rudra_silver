import React, { useState } from 'react';
import { Contact, UserPlus } from 'lucide-react';
import { CustomerListPage } from './customers/CustomerListPage';
import { KarigarModulePage } from './karigar';

interface AccountInfoPageProps {
  initialTab?: 'customer' | 'karigar';
  onBackToDashboard: () => void;
  onNavigateCustomerAdd: () => void;
  onNavigateCustomerEdit: (id: number) => void;
}

export const AccountInfoPage: React.FC<AccountInfoPageProps> = ({
  initialTab = 'customer',
  onBackToDashboard,
  onNavigateCustomerAdd,
  onNavigateCustomerEdit,
}) => {
  const [activeTab, setActiveTab] = useState<'customer' | 'karigar'>(initialTab);

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d]">
      {/* Account Info Tab Bar */}
      <div className="bg-white dark:bg-[#12161f] border-b border-slate-200 dark:border-white/10 px-4 md:px-6 pt-3">
        <div className="max-w-[1600px] mx-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'customer'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Contact className="w-4 h-4" />
            <span>Customer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('karigar')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'karigar'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Karigar</span>
          </button>
        </div>
      </div>

      {/* Existing Customer or Karigar Module */}
      {activeTab === 'customer' ? (
        <CustomerListPage
          onBackToDashboard={onBackToDashboard}
          onNavigateAdd={onNavigateCustomerAdd}
          onNavigateEdit={onNavigateCustomerEdit}
        />
      ) : (
        <KarigarModulePage onBackToDashboard={onBackToDashboard} />
      )}
    </div>
  );
};

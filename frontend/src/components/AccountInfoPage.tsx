import React, { useState } from 'react';
import { Contact, UserPlus } from 'lucide-react';
import { CustomerListPage } from './customers/CustomerListPage';
import { KarigarModulePage } from './karigar';
import './AccountInfoPage.css';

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
    <div className="account-info min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d]">
      {/* Account Info Tabs */}
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 pt-4">
        <div role="tablist" aria-label="Account type" className="grid grid-cols-2 gap-2 sm:gap-3 sm:max-w-xl">
          {([
            ['customer', 'Customer', Contact],
            ['karigar', 'Karigar', UserPlus],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)} className="ai-tab">
              <span className="ai-tab-icon"><Icon className="w-4 h-4" /></span>
              <span className="text-left">
                <span className="block text-sm font-bold">{label}</span>
              </span>
            </button>
          ))}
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
        <KarigarModulePage listOnly onBackToDashboard={onBackToDashboard} />
      )}
    </div>
  );
};

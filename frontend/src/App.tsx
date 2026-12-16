import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { RegisterPage } from './components/RegisterPage';
import { ForgotPasswordPage } from './components/ForgotPasswordPage';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { TopNavbar } from './components/TopNavbar';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { MainDashboard } from './components/MainDashboard';
import { PosBillingModal } from './components/PosBillingModal';
import { AccountLedgerModal } from './components/AccountLedgerModal';
import { StockListPage } from './components/stock/StockListPage';
import { StockAddPage } from './components/stock/StockAddPage';
import { StockEditPage } from './components/stock/StockEditPage';
import { MetalStockListPage } from './components/metalStock/MetalStockListPage';
import { MetalStockAddPage } from './components/metalStock/MetalStockAddPage';
import { MetalStockEditPage } from './components/metalStock/MetalStockEditPage';
import { DailyBalanceListPage } from './components/dailyBalance/DailyBalanceListPage';
import { DailyBalanceAddPage } from './components/dailyBalance/DailyBalanceAddPage';
import { DailyBalanceEditPage } from './components/dailyBalance/DailyBalanceEditPage';
import { DailyBalancePage } from './components/DailyBalancePage';
import { DailyEntryDashboard } from './components/DailyEntryDashboard';
import { ItemListPage } from './components/items/ItemListPage';
import { ItemAddPage } from './components/items/ItemAddPage';
import { ItemEditPage } from './components/items/ItemEditPage';
import { CategoryListPage } from './components/categories/CategoryListPage';
import { CategoryAddPage } from './components/categories/CategoryAddPage';
import { CategoryEditPage } from './components/categories/CategoryEditPage';
import { CustomerListPage } from './components/customers/CustomerListPage';
import { CustomerAddPage } from './components/customers/CustomerAddPage';
import { CustomerEditPage } from './components/customers/CustomerEditPage';
import { TransactionsList, TransactionInsert, TransactionUpdate } from './components/transactions';
import {
  SilverBullionListPage,
  SilverBullionAddPage,
  SilverBullionEditPage,
} from './components/silver-bullion';
import {
  PurchaseRegisterListPage,
  PurchaseRegisterAddPage,
  PurchaseRegisterEditPage,
} from './components/purchaseRegister';
import {
  SaleRegisterListPage,
  SaleRegisterAddPage,
  SaleRegisterEditPage,
} from './components/saleRegister';
import { CustomerProfitReportPage } from './components/customerProfitReport';
import { AgeWiseModulePage } from './components/ageWiseReport';
import { SilverWeighingModal } from './components/SilverWeighingModal';
import { SilverRateModal } from './components/SilverRateModal';
import { CategoryItemsModal } from './components/CategoryItemsModal';
import { ItemModuleContainer } from './components/ItemModuleContainer';
import { KarigarModulePage, KarigarAddPage, KarigarEditPage } from './components/karigar';
import { AccountInfoPage } from './components/AccountInfoPage';
import { AccountGroupListPage } from './components/accountGroup';
import { LedgerListPage, LedgerFormPage, LedgerBookPage } from './components/ledger';
import { AccountingVoucherListPage, AccountingVoucherForm, AccountingReportsPage, ReturnsPage } from './components/accounting';
import { RemindersPage } from './components/reminders/RemindersPage';
import type { AccountingVoucherType } from './types';
import { InventoryPage } from './components/InventoryPage';
import { InvoiceHistoryPage } from './components/InvoiceHistoryPage';
import { ReportsPage } from './components/ReportsPage';
import { ScaleConnectionPage } from './components/ScaleConnectionPage';
import { PrinterSettingsPage } from './components/PrinterSettingsPage';
import { UserManagementPage } from './components/UserManagementPage';
import { SettingsPage } from './components/SettingsPage';
import { WhatsAppGatewayPage } from './components/WhatsAppGatewayPage';
import { NotFoundPage } from './components/NotFoundPage';
import { useWeighingScale } from './hooks/useWeighingScale';
import { fetchTodayRates, fetchDailySummary } from './services/api';
import { DailyRates, DailySummary, BillingItem, AuthUser } from './types';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'sonner';

interface MainAppProps {
  currentUser: AuthUser | null;
  onLogout: () => void;
}

const MainApp: React.FC<MainAppProps> = ({ currentUser, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [rates, setRates] = useState<DailyRates | null>(null);
  const [summary, setSummary] = useState<DailySummary>({
    date: '2026-11-17',
    opening_cash: 252400,
    closing_cash: 252400,
    voucher_counts: {
      receipt: 0,
      payment: 0,
      sale: 0,
      purchase: 0,
      sale_return: 0,
      purchase_return: 0,
      journal: 0,
      contra: 0,
      issue: 0,
      receive: 0,
      order: 0,
      repair: 0,
    },
  });

  const [activeTopTab, setActiveTopTab] = useState<string>('dashboard');
  const [activeSidebarTab, setActiveSidebarTab] = useState<string>('dashboard');
  const [routeFound, setRouteFound] = useState(true);

  const pathToTab: Record<string, string> = {
    '/': 'dashboard',
    '/users': 'user-management',
    '/billing/new': 'new-billing',
    '/silver-weighing': 'silver-weighing',
    '/items': 'item-master',
    '/item-master': 'item-master',
    '/items/add': 'item-add',
    '/karigar': 'karigar',
    '/karigar/add': 'karigar-add',
    '/categories': 'category-list',
    '/category-list': 'category-list',
    '/categories/add': 'category-add',
    '/customers': 'customers',
    '/account-info': 'account-info',
    '/customers/add': 'customer-add',
    '/silver-rate': 'silver-rate',
    '/inventory': 'inventory',
    '/stock': 'stock-list',
    '/stock-list': 'stock-list',
    '/stock/add': 'stock-add',
    '/metal-stock': 'metal-stock',
    '/metal-stock-list': 'metal-stock',
    '/metal-stock/add': 'metal-stock-add',
    '/stock-status': 'stock-status',
    '/daily-entry': 'daily-entry',
    '/daily-balance': 'daily-balance',
    '/daily-balance/add': 'daily-balance-add',
    '/transactions': 'transactions',
    '/transactions/add': 'transactions-add',
    '/silver-bullion': 'silver-bullion',
    '/silver-bullion/add': 'silver-bullion-add',
    '/purchase-register': 'purchase-register',
    '/purchase-register/add': 'purchase-register-add',
    '/sale-register': 'sale-register',
    '/sale-register/add': 'sale-register-add',
    '/customer-profit-report': 'customer-profit-report',
    '/age-wise-list': 'age-wise-list',
    '/party-ledgers': 'party-ledgers',
    '/invoice-history': 'invoice-history',
    '/reports': 'reports',
    '/account-groups': 'account-groups',
    '/ledger-master': 'ledger-master',
    '/ledger/add': 'ledger-add',
    '/cash-book': 'cash-book',
    '/printer-settings': 'printer-settings',
    '/accounts': 'customers',
    '/accounting-vouchers': 'accounting-vouchers',
    '/accounting-vouchers/purchase': 'voucher-purchase',
    '/accounting-vouchers/sale': 'voucher-sale',
    '/accounting-vouchers/receipt': 'voucher-receipt',
    '/accounting-vouchers/payment': 'voucher-payment',
    '/accounting-vouchers/contra': 'voucher-contra',
    '/accounting-vouchers/journal': 'voucher-journal',
    '/accounting-reports': 'accounting-reports',
    '/returns': 'returns',
    '/reminders': 'reminders',
    '/scale-connection': 'scale-connection',
    '/settings': 'settings',
    '/whatsapp-gateway': 'whatsapp-gateway',
  };

  useEffect(() => {
    let tab = pathToTab[location.pathname];
    let found = Boolean(tab);
    if (!tab) {
      found = true;
      if (location.pathname.startsWith('/stock/edit/')) {
        tab = 'stock-edit';
      } else if (location.pathname === '/stock/add') {
        tab = 'stock-add';
      } else if (location.pathname.startsWith('/metal-stock/edit/')) {
        tab = 'metal-stock-edit';
      } else if (location.pathname === '/metal-stock/add') {
        tab = 'metal-stock-add';
      } else if (location.pathname.startsWith('/daily-balance/edit/')) {
        tab = 'daily-balance-edit';
      } else if (location.pathname === '/daily-balance/add') {
        tab = 'daily-balance-add';
      } else if (location.pathname.startsWith('/items/edit/')) {
        tab = 'item-edit';
      } else if (location.pathname === '/items/add') {
        tab = 'item-add';
      } else if (location.pathname.startsWith('/categories/edit/')) {
        tab = 'category-edit';
      } else if (location.pathname === '/categories/add') {
        tab = 'category-add';
      } else if (location.pathname === '/categories' || location.pathname === '/category-list') {
        tab = 'category-list';
      } else if (location.pathname.startsWith('/customers/edit/')) {
        tab = 'customer-edit';
      } else if (location.pathname === '/customers/add') {
        tab = 'customer-add';
      } else if (location.pathname.startsWith('/transactions/edit/')) {
        tab = 'transactions-edit';
      } else if (location.pathname === '/transactions/add') {
        tab = 'transactions-add';
      } else if (location.pathname.startsWith('/silver-bullion/edit/')) {
        tab = 'silver-bullion-edit';
      } else if (location.pathname === '/silver-bullion/add') {
        tab = 'silver-bullion-add';
      } else if (location.pathname === '/silver-bullion') {
        tab = 'silver-bullion';
      } else if (location.pathname.startsWith('/purchase-register/edit/')) {
        tab = 'purchase-register-edit';
      } else if (location.pathname === '/purchase-register/add') {
        tab = 'purchase-register-add';
      } else if (location.pathname === '/purchase-register') {
        tab = 'purchase-register';
      } else if (location.pathname.startsWith('/sale-register/edit/')) {
        tab = 'sale-register-edit';
      } else if (location.pathname === '/sale-register/add') {
        tab = 'sale-register-add';
      } else if (location.pathname === '/sale-register') {
        tab = 'sale-register';
      } else if (location.pathname.startsWith('/karigar/edit/')) {
        tab = 'karigar-edit';
      } else if (location.pathname.startsWith('/ledger/edit/')) {
        tab = 'ledger-edit';
      } else if (location.pathname.startsWith('/ledger/book/')) {
        tab = 'ledger-book';
      } else if (location.pathname.startsWith('/accounting-vouchers/view/')) {
        tab = 'accounting-voucher-view';
      } else if (location.pathname.startsWith('/accounting-vouchers/')) {
        tab = 'accounting-vouchers';
      } else if (location.pathname === '/customers') {
        tab = 'customers';
      } else {
        tab = 'dashboard';
        found = false;
      }
    }
    setActiveSidebarTab(tab);
    setActiveTopTab(tab === 'dashboard' ? 'dashboard' : tab);
    setRouteFound(found);
  }, [location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const functionKeyRoutes: Record<string, { tab: string; path: string }> = {
      F1: { tab: 'ledger-master', path: '/ledger-master' },
      F2: { tab: 'metal-stock', path: '/metal-stock' },
      F3: { tab: 'daily-balance', path: '/daily-balance' },
      F4: { tab: 'age-wise-list', path: '/age-wise-list' },
      F5: { tab: 'transactions', path: '/transactions' },
      F6: { tab: 'cash-book', path: '/cash-book' },
      F7: { tab: 'silver-bullion', path: '/silver-bullion' },
      F9: { tab: 'stock-list', path: '/stock-list' },
    };
    const ctrlKeyRoutes: Record<string, { tab: string; path: string }> = {
      a: { tab: 'sale-register', path: '/sale-register' },
      b: { tab: 'purchase-register', path: '/purchase-register' },
      c: { tab: 'customer-profit-report', path: '/customer-profit-report' },
    };
    const handleShortcuts = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable)) return;

      if (e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        const key = e.key.toLowerCase();
        // Keep native copy when the user has selected text.
        if (key === 'c' && (window.getSelection()?.toString().length ?? 0) > 0) return;
        const ctrlDestination = ctrlKeyRoutes[key];
        if (!ctrlDestination) return;
        e.preventDefault();
        setActiveSidebarTab(ctrlDestination.tab);
        navigate(ctrlDestination.path);
        return;
      }

      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      const destination = functionKeyRoutes[e.key];
      if (!destination) return;
      e.preventDefault();
      setActiveSidebarTab(destination.tab);
      navigate(destination.path);
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [navigate]);

  const [activeVoucherType, setActiveVoucherType] = useState<string>('SALE');
  const [preloadedBillingItem, setPreloadedBillingItem] = useState<Partial<BillingItem> | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { liveWeight, isConnected, connectScale } = useWeighingScale();

  useEffect(() => {
    fetchTodayRates().then(setRates);
    fetchDailySummary().then(setSummary);
  }, []);

  const pageTitles: Record<string, string> = {
    dashboard: 'Dashboard',
    'new-billing': 'Billing',
    'silver-weighing': 'Silver Weighing',
    'item-master': 'Item List',
    'item-add': 'Add Item',
    'item-edit': 'Edit Item',
    'category-list': 'Category List',
    'category-add': 'Add Category',
    'category-edit': 'Edit Category',
    'silver-rate': 'Silver Rate',
    customers: 'Customers',
    'account-info': 'Account Info',
    inventory: 'Inventory',
    'stock-list': 'Stock List',
    'stock-add': 'Add Stock',
    'stock-edit': 'Edit Stock',
    'metal-stock': 'Metal Stock',
    'metal-stock-add': 'Add Metal Stock',
    'metal-stock-edit': 'Edit Metal Stock',
    'stock-status': 'Stock Status',
    'daily-entry': 'Daily Entry',
    'daily-balance': 'Daily Balance',
    'daily-balance-add': 'Add Daily Balance',
    'daily-balance-edit': 'Edit Daily Balance',
    'transactions': 'Daily Transaction',
    'transactions-add': 'Add Transaction',
    'transactions-edit': 'Edit Transaction',
    'silver-bullion': 'Silver Bullion',
    'silver-bullion-add': 'Add Silver Bullion',
    'silver-bullion-edit': 'Edit Silver Bullion',
    'party-ledgers': 'Party Ledgers',
    'accounting-vouchers': 'Accounting Vouchers',
    'voucher-purchase': 'Purchase Voucher',
    'voucher-sale': 'Sale Voucher',
    'voucher-receipt': 'Receipt Voucher',
    'voucher-payment': 'Payment Voucher',
    'voucher-contra': 'Contra Voucher',
    'voucher-journal': 'Journal Voucher',
    'accounting-voucher-view': 'Voucher Details',
    'accounting-reports': 'Accounting Reports',
    'reminders': 'Dates To Remember',
    'cash-book': 'Cash Book',
    'account-groups': 'Account Groups',
    'purchase-register': 'Purchase Register',
    'purchase-register-add': 'Add Purchase Entry',
    'purchase-register-edit': 'Edit Purchase Entry',
    'sale-register': 'Sale Register',
    'sale-register-add': 'Add Sale Entry',
    'sale-register-edit': 'Edit Sale Entry',
    'customer-profit-report': 'Customer Profit Report',
    'age-wise-list': 'Age Wise List',
    karigar: 'Karigar',
    'karigar-add': 'Add Karigar',
    'karigar-edit': 'Edit Karigar',
    'customer-add': 'Add Customer',
    'customer-edit': 'Edit Customer',
    returns: 'Returns',
    'ledger-master': 'Ledger Master',
    'ledger-add': 'Add Ledger',
    'ledger-edit': 'Edit Ledger',
    'ledger-book': 'Ledger Statement',
    'invoice-history': 'Invoice History',
    reports: 'Reports',
    'scale-connection': 'Scale Connection',
    'printer-settings': 'Printer Settings',
    'user-management': 'User Management',
    settings: 'Settings',
    'whatsapp-gateway': 'WhatsApp Gateway',
  };

  useEffect(() => {
    if (!routeFound) {
      document.title = 'Page Not Found | Rudra Silver';
      return;
    }
    const name = pageTitles[activeSidebarTab];
    document.title = name ? `${name} | Rudra Silver` : 'Rudra Silver';
  }, [activeSidebarTab, routeFound]);

  const handleOpenBilling = (type: string = 'SALE', item?: Partial<BillingItem>) => {
    setActiveVoucherType(type);
    setPreloadedBillingItem(item || null);
    setActiveSidebarTab('new-billing');
    setActiveTopTab('billing');
    navigate('/billing/new');
  };

  const handleDailyEntryVoucher = (type: string) => {
    switch (type) {
      case 'VOUCHER':
        setActiveSidebarTab('accounting-vouchers');
        navigate('/accounting-vouchers');
        break;
      case 'RECEIPT':
        setActiveSidebarTab('accounting-vouchers');
        navigate('/accounting-vouchers/receipt');
        break;
      case 'PAYMENT':
        setActiveSidebarTab('accounting-vouchers');
        navigate('/accounting-vouchers/payment');
        break;
      case 'CONTRA':
        setActiveSidebarTab('accounting-vouchers');
        navigate('/accounting-vouchers/contra');
        break;
      case 'JOURNAL':
        setActiveSidebarTab('accounting-vouchers');
        navigate('/accounting-vouchers/journal');
        break;
      case 'SALE':
        setActiveSidebarTab('sale-register');
        navigate('/sale-register');
        break;
      case 'PURCHASE':
        setActiveSidebarTab('purchase-register');
        navigate('/purchase-register');
        break;
      case 'SALE_RETURN':
        setActiveSidebarTab('returns');
        navigate('/returns?tab=sale');
        break;
      case 'PURCHASE_RETURN':
        setActiveSidebarTab('returns');
        navigate('/returns?tab=purchase');
        break;
      default:
        handleOpenBilling(type);
        break;
    }
  };

  const handleSelectCategory = (catName: string) => {
    setSelectedCategory(catName);
    setActiveSidebarTab('inventory');
    setActiveTopTab('inventory');
    navigate('/inventory');
  };

  const renderMainContent = () => {
    switch (activeSidebarTab) {
      case 'dashboard':
        return (
          <MainDashboard
            rates={rates}
            onOpenNewBilling={() => handleOpenBilling('SALE')}
            onOpenLedger={() => {
              setActiveSidebarTab('customers');
              setActiveTopTab('reports');
              navigate('/customers');
            }}
            onOpenWeighingModal={() => {
              setActiveSidebarTab('silver-weighing');
              navigate('/silver-weighing');
            }}
            onOpenRateModal={() => {
              setActiveSidebarTab('silver-rate');
              navigate('/silver-rate');
            }}
            onSelectCategory={handleSelectCategory}
          />
        );

      case 'new-billing':
        return (
          <PosBillingModal
            voucherType={activeVoucherType}
            rates={rates}
            liveWeight={liveWeight}
            initialItem={preloadedBillingItem}
            onClose={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              setPreloadedBillingItem(null);
              navigate('/');
            }}
            isInline={true}
          />
        );

      case 'silver-weighing':
        return (
          <SilverWeighingModal
            liveWeight={liveWeight}
            isScaleConnected={isConnected}
            onConnectScale={connectScale}
            rates={rates}
            onSendToBilling={(weight: number, description: string, touch: number) => {
              handleOpenBilling('SALE', {
                grossWeight: weight,
                description,
                purityTouch: touch,
              });
            }}
            onClose={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            isInline={true}
          />
        );

      case 'item-master':
        return (
          <ItemListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('item-add');
              navigate('/items/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('item-edit');
              navigate(`/items/edit/${id}`);
            }}
          />
        );

      case 'item-add':
        return (
          <ItemAddPage
            onBackToList={() => {
              setActiveSidebarTab('item-master');
              setActiveTopTab('item-master');
              navigate('/items');
            }}
          />
        );

      case 'item-edit': {
        const idMatch = location.pathname.match(/\/items\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <ItemEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('item-master');
              setActiveTopTab('item-master');
              navigate('/items');
            }}
          />
        );
      }

      case 'account-info':
        return (
          <AccountInfoPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateCustomerAdd={() => {
              setActiveSidebarTab('customer-add');
              navigate('/customers/add');
            }}
            onNavigateCustomerEdit={(id) => {
              setActiveSidebarTab('customer-edit');
              navigate(`/customers/edit/${id}`);
            }}
          />
        );

      case 'karigar':
        return (
          <KarigarModulePage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'karigar-add':
        return (
          <KarigarAddPage
            onBackToList={() => {
              setActiveSidebarTab('karigar');
              navigate('/karigar');
            }}
          />
        );

      case 'karigar-edit': {
        const idMatch = location.pathname.match(/\/karigar\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <KarigarEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('karigar');
              navigate('/karigar');
            }}
          />
        );
      }

      case 'category-list':
        return (
          <CategoryListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('category-add');
              navigate('/categories/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('category-edit');
              navigate(`/categories/edit/${id}`);
            }}
          />
        );

      case 'category-add':
        return (
          <CategoryAddPage
            onBackToList={() => {
              setActiveSidebarTab('category-list');
              setActiveTopTab('category-list');
              navigate('/categories');
            }}
          />
        );

      case 'category-edit': {
        const idMatch = location.pathname.match(/\/categories\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <CategoryEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('category-list');
              setActiveTopTab('category-list');
              navigate('/categories');
            }}
          />
        );
      }

      case 'silver-rate':
        return (
          <SilverRateModal
            rates={rates}
            onClose={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            isInline={true}
          />
        );

      case 'customers':
        return (
          <CustomerListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('customer-add');
              navigate('/customers/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('customer-edit');
              navigate(`/customers/edit/${id}`);
            }}
          />
        );

      case 'customer-add':
        return (
          <CustomerAddPage
            onBackToList={() => {
              setActiveSidebarTab('customers');
              setActiveTopTab('customers');
              navigate('/customers');
            }}
          />
        );

      case 'customer-edit': {
        const idMatch = location.pathname.match(/\/customers\/edit\/(\d+)/);
        const customerId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <CustomerEditPage
            customerId={customerId}
            onBackToList={() => {
              setActiveSidebarTab('customers');
              setActiveTopTab('customers');
              navigate('/customers');
            }}
          />
        );
      }

      case 'inventory':
        return (
          <InventoryPage
            initialCategory={selectedCategory}
            onSelectForBilling={(item) => handleOpenBilling('SALE', item)}
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'party-ledgers':
        return (
          <AccountLedgerModal
            onClose={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            isInline={true}
          />
        );

      case 'stock-list':
        return (
          <StockListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('stock-add');
              navigate('/stock/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('stock-edit');
              navigate(`/stock/edit/${id}`);
            }}
          />
        );

      case 'stock-add':
        return (
          <StockAddPage
            onBackToList={() => {
              setActiveSidebarTab('stock-list');
              setActiveTopTab('stock-list');
              navigate('/stock-list');
            }}
          />
        );

      case 'stock-edit': {
        const idMatch = location.pathname.match(/\/stock\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <StockEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('stock-list');
              setActiveTopTab('stock-list');
              navigate('/stock-list');
            }}
          />
        );
      }

      case 'metal-stock':
        return (
          <MetalStockListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('metal-stock-add');
              navigate('/metal-stock/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('metal-stock-edit');
              navigate(`/metal-stock/edit/${id}`);
            }}
          />
        );

      case 'metal-stock-add':
        return (
          <MetalStockAddPage
            onBackToList={() => {
              setActiveSidebarTab('metal-stock');
              setActiveTopTab('metal-stock');
              navigate('/metal-stock');
            }}
          />
        );

      case 'metal-stock-edit': {
        const idMatch = location.pathname.match(/\/metal-stock\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <MetalStockEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('metal-stock');
              setActiveTopTab('metal-stock');
              navigate('/metal-stock');
            }}
          />
        );
      }

      case 'stock-status':
        return (
          <StockListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'daily-balance':
        return (
          <DailyBalanceListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('daily-balance-add');
              navigate('/daily-balance/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('daily-balance-edit');
              navigate(`/daily-balance/edit/${id}`);
            }}
          />
        );

      case 'daily-balance-add':
        return (
          <DailyBalanceAddPage
            onBackToList={() => {
              setActiveSidebarTab('daily-balance');
              setActiveTopTab('daily-balance');
              navigate('/daily-balance');
            }}
          />
        );

      case 'daily-balance-edit': {
        const idMatch = location.pathname.match(/\/daily-balance\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <DailyBalanceEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('daily-balance');
              setActiveTopTab('daily-balance');
              navigate('/daily-balance');
            }}
          />
        );
      }

      case 'transactions':
        return (
          <TransactionsList
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('transactions');
              navigate('/transactions/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('transactions');
              navigate(`/transactions/edit/${id}`);
            }}
          />
        );

      case 'transactions-add':
        return (
          <TransactionInsert
            onBackToList={() => {
              setActiveSidebarTab('transactions');
              setActiveTopTab('transactions');
              navigate('/transactions');
            }}
          />
        );

      case 'transactions-edit': {
        const idMatch = location.pathname.match(/\/transactions\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <TransactionUpdate
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('transactions');
              setActiveTopTab('transactions');
              navigate('/transactions');
            }}
          />
        );
      }

      case 'silver-bullion':
        return (
          <SilverBullionListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('silver-bullion');
              navigate('/silver-bullion/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('silver-bullion');
              navigate(`/silver-bullion/edit/${id}`);
            }}
          />
        );

      case 'silver-bullion-add':
        return (
          <SilverBullionAddPage
            onBackToList={() => {
              setActiveSidebarTab('silver-bullion');
              setActiveTopTab('silver-bullion');
              navigate('/silver-bullion');
            }}
          />
        );

      case 'silver-bullion-edit': {
        const idMatch = location.pathname.match(/\/silver-bullion\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <SilverBullionEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('silver-bullion');
              setActiveTopTab('silver-bullion');
              navigate('/silver-bullion');
            }}
          />
        );
      }

      case 'purchase-register':
        return (
          <PurchaseRegisterListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('purchase-register');
              navigate('/purchase-register/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('purchase-register');
              navigate(`/purchase-register/edit/${id}`);
            }}
          />
        );

      case 'purchase-register-add':
        return (
          <PurchaseRegisterAddPage
            onBackToList={() => {
              setActiveSidebarTab('purchase-register');
              setActiveTopTab('purchase-register');
              navigate('/purchase-register');
            }}
          />
        );

      case 'purchase-register-edit': {
        const idMatch = location.pathname.match(/\/purchase-register\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <PurchaseRegisterEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('purchase-register');
              setActiveTopTab('purchase-register');
              navigate('/purchase-register');
            }}
          />
        );
      }

      case 'sale-register':
        return (
          <SaleRegisterListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
            onNavigateAdd={() => {
              setActiveSidebarTab('sale-register');
              navigate('/sale-register/add');
            }}
            onNavigateEdit={(id) => {
              setActiveSidebarTab('sale-register');
              navigate(`/sale-register/edit/${id}`);
            }}
          />
        );

      case 'sale-register-add':
        return (
          <SaleRegisterAddPage
            onBackToList={() => {
              setActiveSidebarTab('sale-register');
              setActiveTopTab('sale-register');
              navigate('/sale-register');
            }}
          />
        );

      case 'sale-register-edit': {
        const idMatch = location.pathname.match(/\/sale-register\/edit\/(\d+)/);
        const recordId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <SaleRegisterEditPage
            recordId={recordId}
            onBackToList={() => {
              setActiveSidebarTab('sale-register');
              setActiveTopTab('sale-register');
              navigate('/sale-register');
            }}
          />
        );
      }

      case 'customer-profit-report':
        return <CustomerProfitReportPage />;

      case 'account-groups':
        return (
          <AccountGroupListPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'ledger-master':
        return (
          <LedgerListPage
            onBackToDashboard={() => { setActiveSidebarTab('dashboard'); navigate('/'); }}
            onAdd={() => { setActiveSidebarTab('ledger-add'); navigate('/ledger/add'); }}
            onEdit={(id) => { setActiveSidebarTab('ledger-edit'); navigate(`/ledger/edit/${id}`); }}
            onView={(id) => { setActiveSidebarTab('ledger-book'); navigate(`/ledger/book/${id}`); }}
          />
        );

      case 'ledger-add':
        return (
          <LedgerFormPage
            onBack={() => { setActiveSidebarTab('ledger-master'); navigate('/ledger-master'); }}
            onSuccess={() => { setActiveSidebarTab('ledger-master'); navigate('/ledger-master'); }}
          />
        );

      case 'ledger-edit': {
        const idMatch = location.pathname.match(/\/ledger\/edit\/(\d+)/);
        const ledgerId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <LedgerFormPage
            ledgerId={ledgerId}
            onBack={() => { setActiveSidebarTab('ledger-master'); navigate('/ledger-master'); }}
            onSuccess={() => { setActiveSidebarTab('ledger-master'); navigate('/ledger-master'); }}
          />
        );
      }

      case 'ledger-book': {
        const idMatch = location.pathname.match(/\/ledger\/book\/(\d+)/);
        const ledgerId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <LedgerBookPage
            ledgerId={ledgerId}
            onBack={() => { setActiveSidebarTab('ledger-master'); navigate('/ledger-master'); }}
          />
        );
      }

      case 'accounting-vouchers':
        return (
          <AccountingVoucherListPage
            onAdd={(type) => {
              setActiveSidebarTab('accounting-vouchers');
              navigate(`/accounting-vouchers/${type.toLowerCase()}`);
            }}
            onView={(id) => { navigate(`/accounting-vouchers/view/${id}`); }}
            onBackToDashboard={() => { setActiveSidebarTab('dashboard'); navigate('/'); }}
          />
        );

      case 'voucher-purchase':
        return (
          <AccountingVoucherForm
            voucherType="PURCHASE"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'voucher-receipt':
        return (
          <AccountingVoucherForm
            voucherType="RECEIPT"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'voucher-payment':
        return (
          <AccountingVoucherForm
            voucherType="PAYMENT"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'voucher-contra':
        return (
          <AccountingVoucherForm
            voucherType="CONTRA"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'voucher-journal':
        return (
          <AccountingVoucherForm
            voucherType="JOURNAL"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'voucher-sale':
        return (
          <AccountingVoucherForm
            voucherType="SALE"
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );

      case 'accounting-reports':
        return (
          <AccountingReportsPage
            key="accounting-reports"
            onBackToDashboard={() => { setActiveSidebarTab('dashboard'); navigate('/'); }}
          />
        );

      case 'cash-book':
        return (
          <AccountingReportsPage
            key="cash-book"
            initialTab="cash-book"
            onBackToDashboard={() => { setActiveSidebarTab('dashboard'); navigate('/'); }}
          />
        );

      case 'accounting-voucher-view': {
        const idMatch = location.pathname.match(/\/accounting-vouchers\/view\/(\d+)/);
        const vId = idMatch ? parseInt(idMatch[1], 10) : 0;
        return (
          <AccountingVoucherForm
            voucherType="JOURNAL"
            voucherId={vId}
            onBack={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
            onSuccess={() => { setActiveSidebarTab('accounting-vouchers'); navigate('/accounting-vouchers'); }}
          />
        );
      }

      case 'returns':
        return (
          <ReturnsPage
            onBackToDashboard={() => { setActiveSidebarTab('dashboard'); navigate('/'); }}
          />
        );

      case 'reminders':
        return <RemindersPage />;

      case 'age-wise-list':
        return (
          <AgeWiseModulePage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'invoice-history':
        return (
          <InvoiceHistoryPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'daily-entry':
        return (
          <DailyEntryDashboard
            summary={summary}
            onOpenVoucher={handleDailyEntryVoucher}
            onOpenLedger={() => {
              setActiveSidebarTab('ledger-master');
              navigate('/ledger-master');
            }}
          />
        );

      case 'reports':
        return (
          <ReportsPage
            summary={summary}
            onOpenVoucher={(type: string) => handleOpenBilling(type)}
            onOpenLedger={() => {
              setActiveSidebarTab('party-ledgers');
              setActiveTopTab('reports');
              navigate('/party-ledgers');
            }}
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'scale-connection':
        return (
          <ScaleConnectionPage
            liveWeight={liveWeight}
            isScaleConnected={isConnected}
            onConnectScale={connectScale}
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'printer-settings':
        return (
          <PrinterSettingsPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'user-management':
        return (
          <UserManagementPage
            currentUser={currentUser}
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'whatsapp-gateway':
        return (
          <WhatsAppGatewayPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      case 'settings':
        return (
          <SettingsPage
            onBackToDashboard={() => {
              setActiveSidebarTab('dashboard');
              setActiveTopTab('dashboard');
              navigate('/');
            }}
          />
        );

      default:
        return (
          <MainDashboard
            rates={rates}
            onOpenNewBilling={() => handleOpenBilling('SALE')}
            onOpenLedger={() => {
              setActiveSidebarTab('party-ledgers');
              setActiveTopTab('reports');
              navigate('/party-ledgers');
            }}
            onOpenWeighingModal={() => {
              setActiveSidebarTab('silver-weighing');
              navigate('/silver-weighing');
            }}
            onOpenRateModal={() => {
              setActiveSidebarTab('silver-rate');
              navigate('/silver-rate');
            }}
            onSelectCategory={handleSelectCategory}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-[#080a0d] text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased transition-colors duration-150">
      {/* 1. Common Top Navbar (Always visible across all pages) */}
      <TopNavbar
        activeTopTab={activeTopTab}
        setActiveTopTab={(tab) => {
          setActiveTopTab(tab);
          if (tab === 'dashboard') {
            setActiveSidebarTab('dashboard');
            navigate('/');
          }
          if (tab === 'billing') handleOpenBilling('SALE');
          if (tab === 'inventory') {
            setActiveSidebarTab('inventory');
            navigate('/inventory');
          }
          if (tab === 'reports') {
            setActiveSidebarTab('reports');
            navigate('/reports');
          }
          if (tab === 'settings') {
            setActiveSidebarTab('settings');
            navigate('/settings');
          }
        }}
        rates={rates}
        liveWeight={liveWeight}
        isScaleConnected={isConnected}
        onConnectScale={connectScale}
        onOpenNewBilling={() => handleOpenBilling('SALE')}
        onOpenLedger={() => {
          setActiveSidebarTab('party-ledgers');
          setActiveTopTab('reports');
          navigate('/party-ledgers');
        }}
        onOpenDailyEntry={() => {
          setActiveSidebarTab('daily-entry');
          setActiveTopTab('daily-entry');
          navigate('/daily-entry');
        }}
        onOpenCatalogue={() => {
          setSelectedCategory('Payal');
          setActiveSidebarTab('inventory');
          setActiveTopTab('inventory');
        }}
        onOpenRateModal={() => {
          setActiveSidebarTab('silver-rate');
          navigate('/silver-rate');
        }}
        currentUser={currentUser}
        onLogout={onLogout}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        onOpenSettings={() => {
          setActiveSidebarTab('settings');
          setActiveTopTab('settings');
          navigate('/settings');
        }}
      />

      {/* 2. Main Body with Left Sidebar + Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile sidebar backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Common Left Vertical Sidebar (drawer below lg, static on desktop) */}
        <div
          className={`fixed lg:static inset-y-0 left-0 z-50 h-full transform transition-transform duration-200 ease-out lg:transform-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            } lg:translate-x-0`}
        >
          <Sidebar
            activeTab={activeSidebarTab}
            setActiveTab={(tab) => {
              setActiveSidebarTab(tab);
              setSidebarOpen(false);
              if (tab === 'dashboard') setActiveTopTab('dashboard');
              else if (tab === 'new-billing') setActiveTopTab('billing');
              else if (tab === 'inventory' || tab === 'item-master' || tab === 'category-list') setActiveTopTab('inventory');
              else if (tab === 'reports' || tab === 'customers' || tab === 'invoice-history' || tab === 'customer-profit-report' || tab === 'age-wise-list') setActiveTopTab('reports');
              else if (tab === 'settings' || tab === 'printer-settings' || tab === 'user-management' || tab === 'scale-connection') setActiveTopTab('settings');
            }}
          />
        </div>

        {/* Dynamic Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col overflow-y-auto bg-[#f4f6f9] dark:bg-[#080a0d] transition-colors duration-150">
          <div className="flex-1 flex flex-col min-w-0">
            {routeFound ? (
              renderMainContent()
            ) : (
              <NotFoundPage
                onGoHome={() => {
                  setActiveSidebarTab('dashboard');
                  setActiveTopTab('dashboard');
                  navigate('/');
                }}
              />
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};

const AppRouter: React.FC = () => {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register' | 'forgot-password' | 'reset-password'>('login');
  const [resetToken, setResetToken] = useState<string>('');

  useEffect(() => {
    // Detect token in URL parameter or hash
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || params.get('reset_token');
    if (token) {
      setResetToken(token);
      setAuthView('reset-password');
    }
  }, []);

  useEffect(() => {
    if (isLoading) {
      document.title = 'Rudra Silver';
    } else if (!isAuthenticated) {
      const name =
        authView === 'register'
          ? 'Register'
          : authView === 'forgot-password'
            ? 'Forgot Password'
            : authView === 'reset-password'
              ? 'Reset Password'
              : 'Login';
      document.title = `${name} | Rudra Silver`;
    }
  }, [isLoading, isAuthenticated, authView]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080a0d] flex flex-col items-center justify-center gap-4 text-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-amber-500/20 border-t-amber-400 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-amber-400 font-bold text-xs">
            RS
          </div>
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-200 tracking-widest uppercase">
            RUDRA SILVER
          </h2>
          <p className="text-[11px] text-amber-500/70 font-mono">
            Verifying Authentication Session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <RegisterPage onGoLogin={() => setAuthView('login')} />;
    }
    if (authView === 'forgot-password') {
      return (
        <ForgotPasswordPage
          onGoLogin={() => setAuthView('login')}
          onGoResetWithToken={(token) => {
            setResetToken(token);
            setAuthView('reset-password');
          }}
        />
      );
    }
    if (authView === 'reset-password') {
      return (
        <ResetPasswordPage
          token={resetToken}
          onGoLogin={() => {
            // Clean token from URL query without full reload
            if (window.location.search.includes('token=')) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
            setAuthView('login');
          }}
          onGoForgotPassword={() => setAuthView('forgot-password')}
        />
      );
    }
    return (
      <LoginPage
        onGoRegister={() => setAuthView('register')}
        onGoForgotPassword={() => setAuthView('forgot-password')}
      />
    );
  }

  return <MainApp currentUser={user} onLogout={logout} />;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Toaster position="top-right" richColors closeButton duration={3000} />
        <AppRouter />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;

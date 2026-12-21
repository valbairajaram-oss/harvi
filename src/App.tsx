import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  BookHeart,
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Package,
  Settings,
  Sprout,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { fetchSettings } from './api/settings';
import { setCachedPublicContact } from './utils/whatsapp';
import { AlarmPopup } from './components/AlarmPopup';
import { GlobalLoader } from './components/GlobalLoader';
import { PoweredByFooter } from './components/PoweredByFooter';
import { useAlarmScheduler } from './hooks/useAlarmScheduler';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { I18nProvider, useI18n } from './i18n';
import { AdminUsersPage } from './pages/AdminUsers';
import { AgriculturePage } from './pages/Agriculture';
import { CasePaperPage } from './pages/CasePaper';
import { CustomersPage } from './pages/Customers';
import { DashboardPage } from './pages/Dashboard';
import { ImportExportPage } from './pages/ImportExport';
import { LedgerPage } from './pages/Ledger';
import { LoginPage } from './pages/Login';
import { PublicWebsite } from './pages/PublicWebsite';
import { RelativesPage } from './pages/Relatives';
import { SettingsPage } from './pages/Settings';
import { TodoListPage } from './pages/TodoList';
import { WebProductsAdminPage } from './pages/WebProductsAdmin';
import type { AppSettings } from './types/domain';

type Tab =
  | 'dashboard'
  | 'customers'
  | 'case-paper'
  | 'ledger'
  | 'agriculture'
  | 'relatives'
  | 'web-products'
  | 'todos'
  | 'import'
  | 'settings'
  | 'users';

function AppShell() {
  const { user, loading, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [highlightVisitId, setHighlightVisitId] = useState<string | null>(null);
  const [customerQuery, setCustomerQuery] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchSettings()
      .then((res) => {
        setSettings(res.settings);
        setCachedPublicContact(res.settings);
      })
      .catch(() => { });
  }, [user]);

  const { dashboard, dueAlarms, refreshDashboard, confirmAlarm, snoozeAlarm } =
    useAlarmScheduler(Boolean(user), settings?.alarm_tone || 'chime');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F0] text-[#0B2341] text-sm">
        {t('loadingText')}
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const isSuperAdmin = user.role === 'super_admin';
  const isAdminOrSuper = user.role === 'super_admin' || user.role === 'admin';
  const roleLabel =
    user.role === 'super_admin'
      ? t('roleSuperAdmin')
      : user.role === 'admin'
        ? t('roleAdmin')
        : t('roleUser');

  const openCustomerNote = (customerId: string, visitId?: string) => {
    setSelectedCustomerId(customerId);
    setHighlightVisitId(visitId || null);
    setTab('case-paper');
    setMobileMenuOpen(false);
  };

  const activeAlarm = dueAlarms[0] || null;

  const navItems: {
    id: Tab;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
    superAdminOnly?: boolean;
  }[] = [
      { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
      { id: 'customers', label: t('navCustomers'), icon: FileText },
      { id: 'todos', label: 'To-Do List', icon: ListTodo },
      { id: 'ledger', label: t('navLedger'), icon: Wallet, adminOnly: true },
      { id: 'agriculture', label: t('navAgriculture'), icon: Sprout, adminOnly: true },
      { id: 'relatives', label: t('navRelatives'), icon: BookHeart, adminOnly: true },
      { id: 'web-products', label: 'Web Products', icon: Package, adminOnly: true },
      { id: 'import', label: t('navImport'), icon: FileSpreadsheet, superAdminOnly: true },
      { id: 'settings', label: t('navSettings'), icon: Settings },
      { id: 'users', label: t('navUsers'), icon: Users, superAdminOnly: true },
    ];

  const visibleNavItems = navItems.filter(
    (item) => (!item.superAdminOnly || isSuperAdmin) && (!item.adminOnly || isAdminOrSuper)
  );

  const selectTab = (id: Tab) => {
    if (id === 'customers') setCustomerQuery('');
    setTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0]">
      <header className="bg-[#0B2341] text-white px-4 py-3 shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/logo.jpg"
              alt="HARVI"
              className="w-10 h-10 rounded-xl object-cover border border-[#D4AF37]"
            />
            <div>
              <div className="font-bold text-base leading-tight tracking-wide">{t('brandTitle')}</div>
              <div className="text-[11px] text-[#E5C76B]">{t('brandSubtitle')}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-full text-xs font-medium bg-white/10 text-[#E5C76B]">
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#E5C76B]" />
              {lang === 'gu' ? 'EN' : 'ગુ'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs text-red-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop horizontal tabs */}
      <nav className=" 11  hidden md:block bg-white border-b border-[#E5DEC9] px-4">
        <div className="max-w-6xl mx-auto flex gap-1 overflow-x-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id || (tab === 'case-paper' && item.id === 'customers');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition ${active
                    ? 'border-[#B8923A] text-[#0B2341]'
                    : 'border-transparent text-slate-500 hover:text-[#0B2341]'
                  }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Side Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="bg-[#0B2341] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg"
                  alt="HARVI"
                  className="w-10 h-10 rounded-xl object-cover border border-[#D4AF37]"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{user.name}</div>
                  <div className="text-[11px] text-[#E5C76B]">{roleLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active =
                  tab === item.id || (tab === 'case-paper' && item.id === 'customers');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-left cursor-pointer transition ${active
                        ? 'bg-[#0B2341] text-white'
                        : 'text-[#0B2341] hover:bg-[#FAF7F0]'
                      }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#E5C76B]' : 'text-[#B8923A]'}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="p-3 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#D4AF37]/40 text-xs font-medium text-[#0B2341] cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#B8923A]" />
                {lang === 'gu' ? 'Switch to English' : 'ગુજરાતીમાં જુઓ'}
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-medium cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t('logout')}
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        {tab === 'dashboard' && (
          <DashboardPage
            settings={settings}
            dashboard={dashboard}
            onRefreshDashboard={() => refreshDashboard(false)}
            onOpenCustomerNote={openCustomerNote}
            onSearchCustomers={(q) => {
              setCustomerQuery(q);
              setTab('customers');
            }}
          />
        )}

        {tab === 'customers' && (
          <CustomersPage
            initialQuery={customerQuery}
            onSelectCustomer={(id) => openCustomerNote(id)}
          />
        )}

        {tab === 'case-paper' && selectedCustomerId && (
          <CasePaperPage
            customerId={selectedCustomerId}
            highlightVisitId={highlightVisitId}
            onBack={() => {
              setHighlightVisitId(null);
              setTab('customers');
            }}
            onAlarmUpdated={() => refreshDashboard(false)}
          />
        )}

        {tab === 'ledger' && isAdminOrSuper && <LedgerPage />}

        {tab === 'agriculture' && isAdminOrSuper && <AgriculturePage />}

        {tab === 'relatives' && isAdminOrSuper && <RelativesPage />}

        {tab === 'web-products' && isAdminOrSuper && <WebProductsAdminPage />}

        {tab === 'todos' && <TodoListPage />}

        {tab === 'import' && isSuperAdmin && <ImportExportPage />}

        {tab === 'settings' && (
          <SettingsPage
            settings={settings}
            onUpdated={(next) => {
              setSettings(next);
              refreshDashboard(false);
            }}
          />
        )}

        {tab === 'users' && isSuperAdmin && <AdminUsersPage />}
      </main>

      <PoweredByFooter />

      {activeAlarm && (
        <AlarmPopup
          alarm={activeAlarm}
          onConfirm={() => confirmAlarm(activeAlarm.id)}
          onGoToNote={async () => {
            await confirmAlarm(activeAlarm.id);
            openCustomerNote(activeAlarm.customer_id, activeAlarm.id);
          }}
          onSnooze={() => snoozeAlarm(activeAlarm.id, 15)}
        />
      )}
    </div>
  );
}

export default function App() {
  const isNative = Capacitor.isNativePlatform();
  const isAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/harviport');

  if (!isNative && !isAdminRoute) {
    return (
      <I18nProvider>
        <PublicWebsite />
      </I18nProvider>
    );
  }

  return (
    <I18nProvider>
      <AuthProvider>
        <GlobalLoader />
        <AppShell />
      </AuthProvider>
    </I18nProvider>
  );
}

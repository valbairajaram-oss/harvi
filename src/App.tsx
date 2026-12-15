import { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { fetchSettings } from './api/settings';
import { AlarmPopup } from './components/AlarmPopup';
import { useAlarmScheduler } from './hooks/useAlarmScheduler';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { I18nProvider, useI18n } from './i18n';
import { AdminUsersPage } from './pages/AdminUsers';
import { CasePaperPage } from './pages/CasePaper';
import { CustomersPage } from './pages/Customers';
import { DashboardPage } from './pages/Dashboard';
import { ImportExportPage } from './pages/ImportExport';
import { LoginPage } from './pages/Login';
import { SettingsPage } from './pages/Settings';
import type { AppSettings } from './types/domain';

type Tab = 'dashboard' | 'customers' | 'case-paper' | 'import' | 'settings' | 'users';

function AppShell() {
  const { user, loading, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [highlightVisitId, setHighlightVisitId] = useState<string | null>(null);
  const [customerQuery, setCustomerQuery] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchSettings()
      .then((res) => setSettings(res.settings))
      .catch(() => {});
  }, [user]);

  const { dashboard, dueAlarms, refreshDashboard, confirmAlarm, snoozeAlarm } =
    useAlarmScheduler(Boolean(user), settings?.alarm_tone || 'chime');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F0] text-[#0B2341] text-sm">
        Loading HARVI VMS...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const openCustomerNote = (customerId: string, visitId?: string) => {
    setSelectedCustomerId(customerId);
    setHighlightVisitId(visitId || null);
    setTab('case-paper');
  };

  const activeAlarm = dueAlarms[0] || null;

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { id: 'customers', label: t('navCustomers'), icon: FileText },
    { id: 'import', label: t('navImport'), icon: FileSpreadsheet },
    { id: 'settings', label: t('navSettings'), icon: Settings },
    { id: 'users', label: t('navUsers'), icon: Users, adminOnly: true },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0]">
      <header className="bg-[#0B2341] text-white px-4 py-3 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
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
              {user.role === 'admin' ? t('roleAdmin') : t('roleUser')}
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

      <nav className="bg-white border-b border-[#E5DEC9] px-4">
        <div className="max-w-6xl mx-auto flex gap-1 overflow-x-auto">
          {navItems
            .filter((item) => !item.adminOnly || user.role === 'admin')
            .map((item) => {
              const Icon = item.icon;
              const active =
                tab === item.id || (tab === 'case-paper' && item.id === 'customers');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'customers') setCustomerQuery('');
                    setTab(item.id);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition ${
                    active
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

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        {tab === 'dashboard' && (
          <DashboardPage
            settings={settings}
            dashboard={dashboard}
            onRefreshDashboard={refreshDashboard}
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
            onAlarmUpdated={refreshDashboard}
          />
        )}

        {tab === 'import' && <ImportExportPage />}

        {tab === 'settings' && (
          <SettingsPage
            settings={settings}
            onUpdated={(next) => {
              setSettings(next);
              refreshDashboard();
            }}
          />
        )}

        {tab === 'users' && user.role === 'admin' && <AdminUsersPage />}
      </main>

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
  return (
    <I18nProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </I18nProvider>
  );
}

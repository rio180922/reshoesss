import React, { useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  Briefcase,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FileText,
  Home,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Package,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sun,
  Monitor,
  Users,
  Wallet,
  WifiOff,
  Workflow,
  X,
} from 'lucide-react';
import { useReShoes } from '../store/ReShoesContext';
import {
  APP_ROLE_LABELS,
  AppScreenId,
  PRODUCTION_NOTIFICATION_LABELS,
  ProductionNotification,
} from '../types/models';
import { formatDateTime } from '../utils/formatters';

interface NavEntry {
  id: AppScreenId;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  ownerOnly?: boolean;
  managerOnly?: boolean;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeMember,
    isManager,
    isOwner,
    currentScreen,
    setCurrentScreen,
    setHighlightedShoeId,
    connectionStatus,
    myNotifications,
    unreadNotificationCount,
    markNotificationsRead,
    setAppearanceMode,
    logout,
    toasts,
    dismissToast,
  } = useReShoes();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const readyQueueCount = state.assignments.filter((a) => !a.archived && a.status === 'READY').length;
  const pendingQcCount = state.assignments.filter((a) => !a.archived && a.status === 'PENDING_QC').length;
  const activeTaskCount = state.assignments.filter(
    (a) => !a.archived && (a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK')
  ).length;
  const reorderCount = state.inventoryItems.filter((i) => i.active && i.currentStock <= i.reorderLevel).length;

  const primaryBottomTabs: NavEntry[] = isManager
    ? [
        { id: 'dashboard', label: 'Beranda', icon: <Home className="h-4 w-4" /> },
        { id: 'production_queue', label: 'Antrean FIFO', icon: <Workflow className="h-4 w-4" />, badge: readyQueueCount },
        { id: 'production_control_center', label: 'Control', icon: <Sliders className="h-4 w-4" /> },
        { id: 'qc', label: 'QC', icon: <CheckCircle2 className="h-4 w-4" />, badge: pendingQcCount },
        { id: 'finance', label: 'Keuangan', icon: <Wallet className="h-4 w-4" /> },
      ]
    : [
        { id: 'production_queue', label: 'Antrean', icon: <Workflow className="h-4 w-4" />, badge: readyQueueCount },
        { id: 'tasks', label: 'Tugas', icon: <ClipboardList className="h-4 w-4" />, badge: activeTaskCount },
        { id: 'dashboard', label: 'Beranda', icon: <Home className="h-4 w-4" /> },
        { id: 'finance', label: 'Upah', icon: <Wallet className="h-4 w-4" /> },
        { id: 'audit_profile', label: 'Akun', icon: <ShieldCheck className="h-4 w-4" /> },
      ];

  const managementNav: NavEntry[] = [
    { id: 'production_control_center', label: 'Production Control Center', icon: <Sliders className="h-4 w-4" />, managerOnly: true },
    { id: 'waiting_list', label: 'Waiting List Tahap', icon: <ListChecks className="h-4 w-4" />, badge: readyQueueCount },
    { id: 'tasks', label: 'Daftar Tugas Kerja', icon: <ClipboardList className="h-4 w-4" />, badge: activeTaskCount },
    { id: 'orders', label: 'Order & POS', icon: <ShoppingBag className="h-4 w-4" />, managerOnly: true },
    { id: 'services', label: 'Master Layanan & Katalog', icon: <Layers className="h-4 w-4" />, managerOnly: true },
    { id: 'inventory', label: 'Persediaan Bahan', icon: <Package className="h-4 w-4" />, badge: reorderCount, managerOnly: true },
    { id: 'technicians', label: 'Tim Teknisi', icon: <Users className="h-4 w-4" />, managerOnly: true },
    { id: 'pos_printer_wa', label: 'Printer & WhatsApp', icon: <Printer className="h-4 w-4" />, managerOnly: true },
    { id: 'payroll_summary', label: 'Ringkasan Payroll', icon: <DollarSign className="h-4 w-4" />, managerOnly: true },
    { id: 'reports', label: 'Laporan Operasional', icon: <FileText className="h-4 w-4" />, managerOnly: true },
    { id: 'archive', label: 'Arsip & Reset Bulanan', icon: <Archive className="h-4 w-4" />, managerOnly: true },
    { id: 'owner_financial_center', label: 'Owner Financial Center', icon: <BarChart3 className="h-4 w-4" />, ownerOnly: true },
    { id: 'audit_profile', label: 'Akun, Tema & Audit', icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  const visibleManagementNav = managementNav.filter((item) => {
    if (item.ownerOnly && !isOwner) return false;
    if (item.managerOnly && !isManager) return false;
    return true;
  });

  const navigate = (id: AppScreenId) => {
    setCurrentScreen(id);
    setMobileDrawerOpen(false);
  };

  const handleNotificationClick = (notif: ProductionNotification) => {
    if (!notif.isRead) {
      void markNotificationsRead([notif.id]);
    }
    setHighlightedShoeId(notif.workOrderId);
    setCurrentScreen(notif.deepLinkScreen || 'production_queue');
    setNotifOpen(false);
  };

  const renderNavButton = (entry: NavEntry) => {
    const active = currentScreen === entry.id;
    return (
      <button
        key={entry.id}
        type="button"
        onClick={() => navigate(entry.id)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
          active
            ? 'bg-[var(--primary)] text-[var(--text-inverted)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          {entry.icon}
          <span className="truncate">{entry.label}</span>
        </span>
        {entry.badge !== undefined && entry.badge > 0 && (
          <span
            className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
              active
                ? 'bg-white/20 text-current'
                : 'bg-[var(--primary-tint)] text-[var(--warning)]'
            }`}
          >
            {entry.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      {toasts.length > 0 && (
        <div className="no-print fixed right-4 top-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
                t.tone === 'success'
                  ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]'
                  : t.tone === 'error'
                    ? 'border-[var(--error)]/30 bg-[var(--error-bg)] text-[var(--error)]'
                    : t.tone === 'warning'
                      ? 'border-[var(--warning)]/30 bg-[var(--warning-bg)] text-[var(--warning)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-primary)]'
              }`}
            >
              <span>{t.message}</span>
              <button type="button" onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex min-h-screen">
        <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--surface-primary)] lg:flex">
          <div className="flex items-center gap-3 border-b border-[var(--border-default)] px-4 py-4">
            <img
              src="/images/reshoes-logo.png"
              alt="ReShoes Logo"
              className="h-10 w-10 rounded-xl border border-[var(--border-default)] bg-[#101C28] object-cover"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold tracking-tight">ReShoes Atelier</div>
              <div className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                {state.settings.shopName}
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
            <div>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Operasional Produksi
              </div>
              <div className="space-y-1">{primaryBottomTabs.map(renderNavButton)}</div>
            </div>

            <div>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isManager ? 'Manajemen & Owner' : 'Pengaturan & Daftar'}
              </div>
              <div className="space-y-1">{visibleManagementNav.map(renderNavButton)}</div>
            </div>
          </div>

          <div className="border-t border-[var(--border-default)] p-3">
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[var(--surface-secondary)] px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">{activeMember?.displayName}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {activeMember ? `${APP_ROLE_LABELS[activeMember.role]} • ${activeMember.slotCode}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--error)]"
                title="Keluar sesi"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-1 rounded-xl border border-[var(--border-default)] p-1">
              {(
                [
                  { mode: 'light', icon: <Sun className="h-3.5 w-3.5" />, label: 'Terang' },
                  { mode: 'dark', icon: <Moon className="h-3.5 w-3.5" />, label: 'Gelap' },
                  { mode: 'system', icon: <Monitor className="h-3.5 w-3.5" />, label: 'Sistem' },
                ] as const
              ).map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setAppearanceMode(item.mode)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold ${
                    state.appearanceMode === item.mode
                      ? 'bg-[var(--primary)] text-[var(--text-inverted)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {mobileDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileDrawerOpen(false)} />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--surface-primary)] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/reshoes-logo.png"
                    alt="ReShoes"
                    className="h-8 w-8 rounded-lg bg-[#101C28] object-cover"
                  />
                  <div>
                    <div className="text-sm font-bold">ReShoes Atelier</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {activeMember?.displayName} ({activeMember ? APP_ROLE_LABELS[activeMember.role] : ''})
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => setMobileDrawerOpen(false)} className="p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-3">
                <div className="space-y-1">{primaryBottomTabs.map(renderNavButton)}</div>
                <div className="border-t border-[var(--divider-subtle)] pt-3">
                  <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Menu Lainnya
                  </div>
                  <div className="space-y-1">{visibleManagementNav.map(renderNavButton)}</div>
                </div>
              </div>
              <div className="border-t border-[var(--border-default)] p-3">
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--error)]/30 bg-[var(--error-bg)] py-2 text-xs font-bold text-[var(--error)]"
                >
                  <LogOut className="h-4 w-4" />
                  Ganti Akun / Keluar
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--surface-primary)]/95 px-4 py-3 backdrop-blur-sm lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-secondary)] lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 lg:hidden">
                <Briefcase className="h-4 w-4 text-[var(--brand-gold)]" />
                <span className="text-sm font-extrabold">ReShoes</span>
              </div>
              <div className="hidden items-center gap-2 lg:flex">
                <span className="text-xs font-semibold text-[var(--text-muted)]">Workshop:</span>
                <span className="text-xs font-bold text-[var(--text-primary)]">{state.settings.shopName}</span>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => navigate('owner_financial_center')}
                    className={`ml-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      currentScreen === 'owner_financial_center'
                        ? 'bg-[var(--brand-gold)] text-[#101C28]'
                        : 'bg-[var(--primary-tint)] text-[var(--warning)] hover:opacity-90'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Owner Financial Center
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {connectionStatus !== 'online' && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] px-2 py-1 text-[11px] font-bold text-[var(--error)]">
                  <WifiOff className="h-3.5 w-3.5" />
                  {connectionStatus === 'offline' ? 'Offline' : 'Sinkronisasi...'}
                </span>
              )}

              {/* In-App Notification Center Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
                  aria-label="Notifikasi produksi"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="font-mono-num absolute -right-1.5 -top-1.5 rounded-full bg-[var(--error)] px-1.5 text-[10px] font-extrabold text-white">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] shadow-2xl sm:w-96">
                    <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3">
                      <div>
                        <div className="text-xs font-extrabold">Notifikasi Produksi</div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {unreadNotificationCount} belum dibaca
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadNotificationCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markNotificationsRead()}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2 py-1 text-[11px] font-semibold hover:bg-[var(--surface-secondary)]"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Baca Semua
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-secondary)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="max-h-96 divide-y divide-[var(--divider-subtle)] overflow-y-auto">
                      {myNotifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                          Belum ada notifikasi produksi untuk akun ini.
                        </div>
                      ) : (
                        myNotifications.slice(0, 30).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-[var(--surface-secondary)] ${
                              n.isRead ? 'opacity-70' : 'bg-[var(--primary-tint)]/35'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--primary)]">
                                {PRODUCTION_NOTIFICATION_LABELS[n.notificationType]} · {n.shoeCode}
                              </span>
                              {!n.isRead && (
                                <span className="h-2 w-2 rounded-full bg-[var(--error)]" />
                              )}
                            </div>
                            <div className="text-xs font-bold text-[var(--text-primary)]">{n.title}</div>
                            <div className="text-[11px] text-[var(--text-secondary)]">{n.message}</div>
                            <div className="text-[10px] text-[var(--text-muted)]">
                              {formatDateTime(n.createdAt)}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {isManager && currentScreen !== 'orders' && (
                <button
                  type="button"
                  onClick={() => navigate('orders')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-inverted)] hover:bg-[var(--primary-hover)]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Order & POS</span>
                  <span className="sm:hidden">POS</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setAppearanceMode(
                    state.appearanceMode === 'dark' ? 'light' : state.appearanceMode === 'light' ? 'system' : 'dark'
                  )
                }
                className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] lg:hidden"
                aria-label="Ganti tema"
              >
                {state.appearanceMode === 'dark' ? (
                  <Moon className="h-4 w-4" />
                ) : state.appearanceMode === 'light' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Monitor className="h-4 w-4" />
                )}
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-10">
            {children}
          </main>

          <nav className="no-print fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[var(--border-default)] bg-[var(--surface-primary)]/95 py-1.5 backdrop-blur-sm lg:hidden">
            {primaryBottomTabs.map((tab) => {
              const active = currentScreen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigate(tab.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
                    active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  <div className="relative">
                    {tab.icon}
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="font-mono-num absolute -right-2.5 -top-1.5 rounded-full bg-[var(--brand-gold)] px-1 text-[9px] font-bold text-[#101C28]">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};

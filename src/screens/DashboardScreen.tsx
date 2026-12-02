import React from 'react';
import {
  Archive,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FileText,
  Layers,
  ListChecks,
  Package,
  Printer,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  KpiMetricCard,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { APP_ROLE_LABELS, AppScreenId } from '../types/models';
import { currentPeriodMonth, formatCompactRupiah, formatRupiah } from '../utils/formatters';

export const DashboardScreen: React.FC = () => {
  const {
    state,
    activeMember,
    activeTechnician,
    isManager,
    isOwner,
    setCurrentScreen,
    ownerAnalytics,
    loadDemoWorkshopData,
  } = useReShoes();

  const currentMonth = currentPeriodMonth();
  const activeOrders = state.orders.filter((o) => !o.archived && o.status !== 'COMPLETED');
  const readyStages = state.assignments.filter((a) => !a.archived && a.status === 'READY');
  const waitingStages = state.assignments.filter(
    (a) => !a.archived && (a.status === 'READY' || a.status === 'WAITING')
  );
  const pendingQcStages = state.assignments.filter((a) => !a.archived && a.status === 'PENDING_QC');
  const activeTechStages = state.assignments.filter(
    (a) =>
      !a.archived &&
      (a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK') &&
      (!activeTechnician || a.technicianId === activeTechnician.id)
  );
  const myMonthEarnings = state.earnings
    .filter((e) => e.periodMonth === currentMonth && (!activeTechnician || e.technicianId === activeTechnician.id))
    .reduce((sum, e) => sum + e.amountRp, 0);

  const lowStockCount = state.inventoryItems.filter((i) => i.active && i.currentStock <= i.reorderLevel).length;

  const allQuickActions: Array<{
    id: AppScreenId;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    ownerOnly?: boolean;
    managerOnly?: boolean;
  }> = [
    {
      id: 'production_queue',
      title: 'Antrean Produksi (FIFO)',
      subtitle: `${readyStages.length} tahap READY siap diklaim FIFO`,
      icon: <ListChecks className="h-5 w-5" />,
    },
    {
      id: 'production_control_center',
      title: 'Production Control Center',
      subtitle: 'Monitor antrean per stage, override & hold',
      icon: <SlidersHorizontal className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'orders',
      title: 'Order & POS',
      subtitle: 'Input order baru, DP/lunas & foto awal',
      icon: <ShoppingBag className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'services',
      title: 'Master Layanan',
      subtitle: '35+ item katalog POS & tahapan',
      icon: <Layers className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'inventory',
      title: 'Persediaan Bahan',
      subtitle: lowStockCount > 0 ? `${lowStockCount} SKU perlu reorder` : 'Stok sole, kulit & aksesori',
      icon: <Package className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'technicians',
      title: 'Tim Teknisi',
      subtitle: 'Kapasitas, keahlian & QC pass rate',
      icon: <Users className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'pos_printer_wa',
      title: 'Printer & WhatsApp',
      subtitle: 'Kwitansi 58/80mm & 10 template WA',
      icon: <Printer className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'payroll_summary',
      title: 'Ringkasan Payroll',
      subtitle: 'Rekap bulanan & detail transfer',
      icon: <DollarSign className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'reports',
      title: 'Laporan PDF',
      subtitle: '7 laporan produksi, QC & histori',
      icon: <FileText className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'archive',
      title: 'Arsip & Reset',
      subtitle: 'Arsip 2 bulanan & reset per bulan',
      icon: <Archive className="h-5 w-5" />,
      managerOnly: true,
    },
    {
      id: 'owner_financial_center',
      title: 'Owner Financial Center',
      subtitle: 'Laba rugi akrual, OPEX, target & AI',
      icon: <BarChart3 className="h-5 w-5" />,
      ownerOnly: true,
    },
    {
      id: 'audit_profile',
      title: 'Akun, Tema & Audit',
      subtitle: 'Slot workshop, Google Drive & log',
      icon: <ShieldCheck className="h-5 w-5" />,
    },
  ];

  const quickActions = allQuickActions.filter((a) => {
    if (a.ownerOnly && !isOwner) return false;
    if (a.managerOnly && !isManager) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[#101C28] p-6 text-white">
        <img
          src="/images/hero-workshop.jpg"
          alt="Workshop"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <StatusBadge
                label={activeMember ? `${APP_ROLE_LABELS[activeMember.role]} • ${activeMember.slotCode}` : 'Workshop'}
                tone="gold"
              />
              <span className="text-xs text-slate-300">{state.settings.shopName}</span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
              Halo, {activeMember?.displayName}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {isManager
                ? 'Pantau antrean produksi, verifikasi QC, kas POS, dan performa keuangan workshop secara real-time.'
                : 'Ambil tahap dari Waiting List, unggah foto bukti kerja, dan kirim ke Quality Control.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {state.orders.length === 0 && isManager && (
              <button
                type="button"
                onClick={loadDemoWorkshopData}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5B339] px-3.5 py-2 text-xs font-bold text-[#101C28] hover:opacity-95"
              >
                <Sparkles className="h-4 w-4" />
                Muat Contoh Workshop
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => setCurrentScreen('owner_financial_center')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <BarChart3 className="h-4 w-4 text-[#E5B339]" />
                Buka Financial Center
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Role KPI Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiMetricCard
          title="Antrean FIFO"
          value={String(waitingStages.length)}
          subtitle={`${readyStages.length} siap diklaim sekarang`}
          accent="purple"
          icon={<ListChecks className="h-4 w-4" />}
          onClick={() => setCurrentScreen('production_queue')}
        />
        <KpiMetricCard
          title={isManager ? 'Sedang Dikerjakan' : 'Tugas Aktif Saya'}
          value={String(activeTechStages.length)}
          subtitle="Klaim, proses & rework"
          accent="info"
          icon={<ClipboardList className="h-4 w-4" />}
          onClick={() => setCurrentScreen('tasks')}
        />
        <KpiMetricCard
          title={isManager ? 'Menunggu QC' : 'Order Berjalan'}
          value={String(isManager ? pendingQcStages.length : activeOrders.length)}
          subtitle={isManager ? 'Perlu inspeksi & approval' : 'Total order aktif workshop'}
          accent="warning"
          icon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => setCurrentScreen(isManager ? 'qc' : 'waiting_list')}
        />
        <KpiMetricCard
          title={isOwner ? 'Pendapatan Diakui' : isManager ? 'Total Upah Bulan Ini' : 'Upah Saya Bulan Ini'}
          value={formatCompactRupiah(isOwner ? ownerAnalytics.current.recognizedRevenueRp : myMonthEarnings)}
          subtitle={
            isOwner
              ? `Laba Bersih ${formatRupiah(ownerAnalytics.current.netProfitRp)}`
              : formatRupiah(myMonthEarnings)
          }
          accent="success"
          icon={<Wallet className="h-4 w-4" />}
          onClick={() => setCurrentScreen(isOwner ? 'owner_financial_center' : 'finance')}
        />
      </div>

      {/* Quick Action Modules */}
      <div className="space-y-3">
        <SectionHeader
          title="Modul Workshop"
          subtitle="Akses cepat seluruh alur operasional, POS, persediaan, dan pelaporan"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((act) => (
            <ReShoesCard
              key={act.id}
              onClick={() => setCurrentScreen(act.id)}
              className="flex items-center gap-3.5 hover:bg-[var(--surface-secondary)]/50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--primary)]">
                {act.icon}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)]">{act.title}</div>
                <div className="truncate text-xs text-[var(--text-secondary)]">{act.subtitle}</div>
              </div>
            </ReShoesCard>
          ))}
        </div>
      </div>

      {/* Active Orders Snapshot */}
      {activeOrders.length > 0 && (
        <div className="space-y-3">
          <SectionHeader
            title="Order Aktif Terbaru"
            subtitle={`${activeOrders.length} order sedang diproses di workshop`}
            action={
              isManager ? (
                <button
                  type="button"
                  onClick={() => setCurrentScreen('orders')}
                  className="text-xs font-bold text-[var(--primary)] hover:underline"
                >
                  Lihat Semua Order
                </button>
              ) : null
            }
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {activeOrders.slice(0, 4).map((o) => (
              <ReShoesCard key={o.id} className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-sm font-extrabold">{o.orderNumber}</span>
                    <StatusBadge label={o.status} tone="info" />
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {o.customerName} • {o.totalShoes} pasang
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-xs font-bold">{formatRupiah(o.totalBillRp)}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Bayar: {formatRupiah(o.amountPaidRp)}
                  </div>
                </div>
              </ReShoesCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

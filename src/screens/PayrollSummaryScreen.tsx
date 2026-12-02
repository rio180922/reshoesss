import React, { useMemo, useState } from 'react';
import { DollarSign, Search, Wallet } from 'lucide-react';
import {
  EmptyStateCard,
  KpiMetricCard,
  ModalDialog,
  ReShoesCard,
  ResponsiveDataView,
  SectionHeader,
  StatusBadge,
  TableColumn,
  getStatusToneAndLabel,
} from '../components/SharedComponents';
import { buildMonthlyPayrollSummary, TechnicianMonthlyPayrollSummaryRow } from '../domain/financialEngine';
import { useReShoes } from '../store/ReShoesContext';
import { currentPeriodMonth, formatDateTime, formatPeriodMonthLabel, formatRupiah, recentPeriodMonths } from '../utils/formatters';

export const PayrollSummaryScreen: React.FC = () => {
  const { state, isManager } = useReShoes();
  const [periodMonth, setPeriodMonth] = useState(currentPeriodMonth());
  const [search, setSearch] = useState('');
  const [detailRow, setDetailRow] = useState<TechnicianMonthlyPayrollSummaryRow | null>(null);

  const monthOptions = useMemo(() => {
    const set = new Set(recentPeriodMonths(6));
    state.payrolls.forEach((p) => set.add(p.periodMonth));
    state.earnings.forEach((e) => set.add(e.periodMonth));
    return Array.from(set).sort().reverse();
  }, [state.payrolls, state.earnings]);

  const rows = useMemo(() => {
    const all = buildMonthlyPayrollSummary({
      periodMonth,
      payrolls: state.payrolls,
      earnings: state.earnings,
      payments: state.payrollPayments,
    });
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => r.technicianName.toLowerCase().includes(q));
  }, [periodMonth, state.payrolls, state.earnings, state.payrollPayments, search]);

  const totalNet = rows.reduce((a, r) => a + r.netPayableRp, 0);
  const totalPaid = rows.reduce((a, r) => a + r.totalPaidRp, 0);
  const totalOutstanding = rows.reduce((a, r) => a + r.outstandingRp, 0);

  if (!isManager) {
    return (
      <EmptyStateCard
        icon={<Wallet className="h-6 w-6" />}
        title="Akses Khusus Manager"
        subtitle="Ringkasan payroll lintas teknisi hanya tersedia untuk Admin & Owner."
      />
    );
  }

  const columns: TableColumn<TechnicianMonthlyPayrollSummaryRow>[] = [
    {
      key: 'tech',
      header: 'Teknisi',
      render: (r) => <span className="font-bold">{r.technicianName}</span>,
    },
    {
      key: 'stages',
      header: 'Tahap',
      align: 'right',
      render: (r) => <span className="font-mono-num">{r.stageCount}</span>,
    },
    {
      key: 'net',
      header: 'Total Net',
      align: 'right',
      render: (r) => <span className="font-mono-num font-bold">{formatRupiah(r.netPayableRp)}</span>,
    },
    {
      key: 'paid',
      header: 'Dibayar',
      align: 'right',
      render: (r) => <span className="font-mono-num text-[var(--success)]">{formatRupiah(r.totalPaidRp)}</span>,
    },
    {
      key: 'out',
      header: 'Outstanding',
      align: 'right',
      render: (r) => <span className="font-mono-num font-bold text-[var(--warning)]">{formatRupiah(r.outstandingRp)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (r) => {
        const b = getStatusToneAndLabel(r.status);
        return <StatusBadge label={b.label} tone={b.tone} />;
      },
    },
    {
      key: 'act',
      header: 'Detail',
      align: 'center',
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetailRow(r)}
          className="rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
        >
          Inspeksi
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Ringkasan Payroll Teknisi"
        subtitle="Rekapitulasi total upah bersih, pencairan & sisa saldo per teknisi"
        action={
          <select
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-semibold"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {formatPeriodMonthLabel(m)}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiMetricCard title="Total Net Payable" value={formatRupiah(totalNet)} accent="info" icon={<DollarSign className="h-4 w-4" />} />
        <KpiMetricCard title="Total Terbayar" value={formatRupiah(totalPaid)} accent="success" />
        <KpiMetricCard title="Total Outstanding" value={formatRupiah(totalOutstanding)} accent={totalOutstanding > 0 ? 'warning' : 'success'} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama teknisi..."
          className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[var(--primary)]"
        />
      </div>

      <ResponsiveDataView
        data={rows}
        columns={columns}
        emptyState={
          <EmptyStateCard
            icon={<DollarSign className="h-6 w-6" />}
            title="Belum Ada Data Payroll"
            subtitle={`Tidak ditemukan data upah atau payroll untuk ${formatPeriodMonthLabel(periodMonth)}.`}
          />
        }
        renderMobileCard={(r) => {
          const b = getStatusToneAndLabel(r.status);
          return (
            <ReShoesCard onClick={() => setDetailRow(r)} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">{r.technicianName}</span>
                <StatusBadge label={b.label} tone={b.tone} />
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">{r.stageCount} tahap</span>
                <span className="font-mono-num font-bold">{formatRupiah(r.netPayableRp)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Dibayar: {formatRupiah(r.totalPaidRp)}</span>
                <span className="font-bold text-[var(--warning)]">Sisa: {formatRupiah(r.outstandingRp)}</span>
              </div>
            </ReShoesCard>
          );
        }}
      />

      <ModalDialog
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={`Detail Payroll • ${detailRow?.technicianName ?? ''}`}
        subtitle={detailRow ? formatPeriodMonthLabel(detailRow.periodMonth) : ''}
      >
        {detailRow && (
          <div className="space-y-4 text-xs">
            <div>
              <div className="mb-2 font-bold">Rincian Tahap Disetujui ({detailRow.earnings.length})</div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {detailRow.earnings.map((e) => (
                  <div key={e.id} className="flex items-center justify-between rounded-xl bg-[var(--surface-secondary)] px-3 py-2">
                    <div>
                      <span className="font-mono-num font-bold">{e.shoeCode}</span> • {e.stageName}
                    </div>
                    <span className="font-mono-num font-bold">{formatRupiah(e.amountRp)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-2 font-bold">Riwayat Pencairan ({detailRow.payments.length})</div>
              {detailRow.payments.length === 0 ? (
                <p className="text-[var(--text-muted)]">Belum ada pembayaran tercatat.</p>
              ) : (
                <div className="space-y-1.5">
                  {detailRow.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-xl border border-[var(--border-default)] px-3 py-2">
                      <div>
                        <div className="font-semibold">{p.method}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{formatDateTime(p.createdAt)}</div>
                      </div>
                      <span className="font-mono-num font-bold text-[var(--success)]">{formatRupiah(p.amountRp)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import {
  EmptyStateCard,
  PrintableDocumentModal,
  ReShoesCard,
  SectionHeader,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { REPORT_TYPE_META, ReportType } from '../types/models';
import {
  currentPeriodMonth,
  formatDate,
  formatDateTime,
  formatPeriodMonthLabel,
  formatRupiah,
  recentPeriodMonths,
} from '../utils/formatters';

export const ReportsScreen: React.FC = () => {
  const { state, isManager } = useReShoes();
  const [periodMonth, setPeriodMonth] = useState(currentPeriodMonth());
  const [previewType, setPreviewType] = useState<ReportType | null>(null);
  const [renderTimestamp] = useState(() => Date.now());

  const monthOptions = useMemo(() => {
    const set = new Set(recentPeriodMonths(6));
    state.orders.forEach((o) => set.add(currentPeriodMonth(o.createdAt)));
    return Array.from(set).sort().reverse();
  }, [state.orders]);

  if (!isManager) {
    return (
      <EmptyStateCard
        icon={<FileText className="h-6 w-6" />}
        title="Akses Khusus Manager"
        subtitle="Laporan operasional & cetak PDF tersedia untuk Owner dan Admin."
      />
    );
  }

  const renderReportBody = (type: ReportType) => {
    const periodOrders = state.orders.filter((o) => currentPeriodMonth(o.createdAt) === periodMonth);
    const periodShoes = state.shoes.filter((s) => currentPeriodMonth(s.createdAt) === periodMonth);
    const periodEarnings = state.earnings.filter((e) => e.periodMonth === periodMonth);
    const periodPayrolls = state.payrolls.filter((p) => p.periodMonth === periodMonth);
    const periodQc = state.qcInspections.filter((q) => currentPeriodMonth(q.createdAt) === periodMonth);

    switch (type) {
      case 'PRODUCTION':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Order Masuk</div>
                <div className="font-mono text-lg font-bold">{periodOrders.length}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Total Sepatu</div>
                <div className="font-mono text-lg font-bold">{periodShoes.length}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Sepatu Selesai</div>
                <div className="font-mono text-lg font-bold text-emerald-700">
                  {periodShoes.filter((s) => s.status === 'COMPLETED' || s.status === 'ARCHIVED').length}
                </div>
              </div>
            </div>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                  <th className="py-2">Kode</th>
                  <th className="py-2">Pelanggan</th>
                  <th className="py-2">Sepatu & Layanan</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {periodShoes.map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono py-2 font-bold">{s.shoeCode}</td>
                    <td className="py-2">{s.customerName}</td>
                    <td className="py-2">
                      {s.brand} {s.model} • {s.serviceName}
                    </td>
                    <td className="py-2">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'TECHNICIAN_PRODUCTIVITY':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Teknisi</th>
                <th className="py-2 text-right">Tahap Selesai</th>
                <th className="py-2 text-right">QC Approve</th>
                <th className="py-2 text-right">Rework</th>
                <th className="py-2 text-right">Total Upah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.technicians.map((t) => {
                const earns = periodEarnings.filter((e) => e.technicianId === t.id);
                const qcs = periodQc.filter((q) => q.technicianId === t.id);
                return (
                  <tr key={t.id}>
                    <td className="py-2 font-bold">{t.name}</td>
                    <td className="font-mono py-2 text-right">{earns.length}</td>
                    <td className="font-mono py-2 text-right">{qcs.filter((q) => q.result === 'APPROVED').length}</td>
                    <td className="font-mono py-2 text-right">{qcs.filter((q) => q.result === 'REJECTED').length}</td>
                    <td className="font-mono py-2 text-right font-bold">
                      {formatRupiah(earns.reduce((a, e) => a + e.amountRp, 0))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );

      case 'TECHNICIAN_EARNINGS':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Tanggal</th>
                <th className="py-2">Teknisi</th>
                <th className="py-2">Sepatu & Tahap</th>
                <th className="py-2 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periodEarnings.map((e) => (
                <tr key={e.id}>
                  <td className="py-2">{formatDate(e.earnedAtMillis)}</td>
                  <td className="py-2">{e.technicianName}</td>
                  <td className="py-2">
                    {e.shoeCode} • {e.stageName}
                  </td>
                  <td className="font-mono py-2 text-right font-bold">{formatRupiah(e.amountRp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'MONTHLY_PAYROLL':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Teknisi</th>
                <th className="py-2 text-right">Gross</th>
                <th className="py-2 text-right">Adjustment</th>
                <th className="py-2 text-right">Dibayar</th>
                <th className="py-2 text-right">Sisa</th>
                <th className="py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periodPayrolls.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 font-bold">{p.technicianName}</td>
                  <td className="font-mono py-2 text-right">{formatRupiah(p.grossEarningsRp)}</td>
                  <td className="font-mono py-2 text-right">{formatRupiah(p.adjustmentTotalRp)}</td>
                  <td className="font-mono py-2 text-right">{formatRupiah(p.totalPaidRp)}</td>
                  <td className="font-mono py-2 text-right font-bold">{formatRupiah(p.outstandingRp)}</td>
                  <td className="py-2 text-center">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'QC_REPORT':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Waktu</th>
                <th className="py-2">Sepatu & Tahap</th>
                <th className="py-2">Teknisi</th>
                <th className="py-2">Keputusan</th>
                <th className="py-2">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periodQc.map((q) => (
                <tr key={q.id}>
                  <td className="py-2">{formatDateTime(q.createdAt)}</td>
                  <td className="py-2">
                    {q.shoeCode} • {q.stageName}
                  </td>
                  <td className="py-2">{q.technicianName}</td>
                  <td className="py-2 font-bold">{q.result}</td>
                  <td className="py-2">{q.rejectionReason || q.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'ORDER_HISTORY':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Order</th>
                <th className="py-2">Pelanggan</th>
                <th className="py-2 text-right">Total Tagihan</th>
                <th className="py-2 text-right">Dibayar</th>
                <th className="py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periodOrders.map((o) => (
                <tr key={o.id}>
                  <td className="font-mono py-2 font-bold">{o.orderNumber}</td>
                  <td className="py-2">{o.customerName}</td>
                  <td className="font-mono py-2 text-right">{formatRupiah(o.totalBillRp)}</td>
                  <td className="font-mono py-2 text-right">{formatRupiah(o.amountPaidRp)}</td>
                  <td className="py-2 text-center">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'ARCHIVE_REPORT':
        return (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                <th className="py-2">Periode</th>
                <th className="py-2 text-right">Order</th>
                <th className="py-2 text-right">Sepatu</th>
                <th className="py-2">Hash Integritas</th>
                <th className="py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.archiveBatches.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 font-bold">{b.periodLabel}</td>
                  <td className="font-mono py-2 text-right">{b.orderCount}</td>
                  <td className="font-mono py-2 text-right">{b.shoeCount}</td>
                  <td className="font-mono py-2">{b.integrityHash}</td>
                  <td className="py-2 text-center">{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Pusat Laporan Operasional & Cetak PDF"
        subtitle="7 laporan standar workshop siap pratinjau dan cetak/simpan ke PDF"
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

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(REPORT_TYPE_META) as ReportType[]).map((rt) => (
          <ReShoesCard key={rt} className="flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                <h3 className="text-sm font-extrabold">{REPORT_TYPE_META[rt].title}</h3>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{REPORT_TYPE_META[rt].subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewType(rt)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-[var(--text-inverted)]"
            >
              <Printer className="h-3.5 w-3.5" />
              Pratinjau & Cetak PDF
            </button>
          </ReShoesCard>
        ))}
      </div>

      <PrintableDocumentModal
        open={Boolean(previewType)}
        onClose={() => setPreviewType(null)}
        title={previewType ? `${REPORT_TYPE_META[previewType].title} • ${formatPeriodMonthLabel(periodMonth)}` : ''}
      >
        {previewType && (
          <div className="space-y-4">
            <div className="border-b border-slate-300 pb-3">
              <div className="text-base font-extrabold">{state.settings.shopName}</div>
              <div className="text-xs font-bold text-slate-700">{REPORT_TYPE_META[previewType].title}</div>
              <div className="text-[11px] text-slate-500">
                Periode: {formatPeriodMonthLabel(periodMonth)} • Dicetak: {formatDateTime(renderTimestamp)}
              </div>
            </div>
            {renderReportBody(previewType)}
          </div>
        )}
      </PrintableDocumentModal>
    </div>
  );
};

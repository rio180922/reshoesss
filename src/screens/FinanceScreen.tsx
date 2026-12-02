import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  Plus,
  Printer,
  Wallet,
} from 'lucide-react';
import {
  EmptyStateCard,
  KpiMetricCard,
  ModalDialog,
  PrintableDocumentModal,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
  getStatusToneAndLabel,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { PAYROLL_STATUS_LABELS, Payroll, PayrollStatus } from '../types/models';
import {
  compressImageFileToDataUrl,
  currentPeriodMonth,
  formatDateTime,
  formatPeriodMonthLabel,
  formatRupiah,
  recentPeriodMonths,
} from '../utils/formatters';

export const FinanceScreen: React.FC = () => {
  const {
    state,
    activeTechnician,
    isManager,
    isOwner,
    setCurrentScreen,
    generateMonthlyPayroll,
    advancePayrollStatus,
    addFinancialAdjustment,
    recordPayrollPayment,
    showToast,
  } = useReShoes();

  const [selectedMonth, setSelectedMonth] = useState(currentPeriodMonth());
  const [adjModalPayroll, setAdjModalPayroll] = useState<Payroll | null>(null);
  const [adjAmount, setAdjAmount] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [payModalPayroll, setPayModalPayroll] = useState<Payroll | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Transfer Bank');
  const [payRef, setPayRef] = useState('');
  const [payReceiptUrl, setPayReceiptUrl] = useState<string | null>(null);
  const [slipPayroll, setSlipPayroll] = useState<Payroll | null>(null);

  const monthOptions = useMemo(() => {
    const set = new Set(recentPeriodMonths(6));
    state.earnings.forEach((e) => set.add(e.periodMonth));
    state.payrolls.forEach((p) => set.add(p.periodMonth));
    return Array.from(set).sort().reverse();
  }, [state.earnings, state.payrolls]);

  const scopedEarnings = useMemo(() => {
    return state.earnings.filter((e) => {
      if (e.periodMonth !== selectedMonth) return false;
      if (!isManager && activeTechnician) return e.technicianId === activeTechnician.id;
      return true;
    });
  }, [state.earnings, selectedMonth, isManager, activeTechnician]);

  const scopedPayrolls = useMemo(() => {
    return state.payrolls.filter((p) => {
      if (p.periodMonth !== selectedMonth) return false;
      if (!isManager && activeTechnician) return p.technicianId === activeTechnician.id;
      return true;
    });
  }, [state.payrolls, selectedMonth, isManager, activeTechnician]);

  const totalGross = scopedEarnings.reduce((a, e) => a + e.amountRp, 0);
  const totalPaid = scopedPayrolls.reduce((a, p) => a + p.totalPaidRp, 0);
  const totalOutstanding = scopedPayrolls.length > 0
    ? scopedPayrolls.reduce((a, p) => a + p.outstandingRp, 0)
    : totalGross;

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isManager ? 'Keuangan & Payroll Teknisi' : 'Upah & Slip Gaji Saya'}
        subtitle={`Periode ${formatPeriodMonthLabel(selectedMonth)} • Upah terbit otomatis saat QC disetujui`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-semibold outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {formatPeriodMonthLabel(m)}
                </option>
              ))}
            </select>
            {isManager && (
              <>
                <button
                  type="button"
                  onClick={() => setCurrentScreen('payroll_summary')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface-secondary)]"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Ringkasan
                </button>
                <button
                  type="button"
                  onClick={() => generateMonthlyPayroll(selectedMonth)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-[var(--text-inverted)]"
                >
                  <Plus className="h-4 w-4" />
                  Generate Payroll
                </button>
              </>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => setCurrentScreen('owner_financial_center')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5B339] px-3.5 py-2 text-xs font-bold text-[#101C28]"
              >
                <BarChart3 className="h-4 w-4" />
                Owner Financial
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiMetricCard
          title="Total Upah Tahap"
          value={formatRupiah(totalGross)}
          subtitle={`${scopedEarnings.length} tahap disetujui QC`}
          accent="info"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <KpiMetricCard
          title="Sudah Dibayarkan"
          value={formatRupiah(totalPaid)}
          subtitle="Total pencairan tercatat"
          accent="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiMetricCard
          title="Sisa Belum Dibayar"
          value={formatRupiah(totalOutstanding)}
          subtitle="Saldo menunggu pelunasan"
          accent={totalOutstanding > 0 ? 'warning' : 'success'}
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      {/* Payroll Batches */}
      <div className="space-y-3">
        <SectionHeader
          title="Daftar Payroll Bulanan"
          subtitle="Alur: Draft -> Ditinjau -> Disetujui -> Dibayar Sebagian / Lunas"
        />

        {scopedPayrolls.length === 0 ? (
          <EmptyStateCard
            icon={<Wallet className="h-6 w-6" />}
            title="Belum Ada Payroll Digenerate"
            subtitle={
              scopedEarnings.length > 0
                ? 'Klik Generate Payroll untuk merangkum upah periode ini menjadi dokumen payroll.'
                : 'Belum ada upah yang disetujui QC pada periode terpilih.'
            }
          />
        ) : (
          <div className="space-y-3">
            {scopedPayrolls.map((pay) => {
              const badge = getStatusToneAndLabel(pay.status);
              const netPayable = Math.max(0, pay.grossEarningsRp + pay.adjustmentTotalRp);
              return (
                <ReShoesCard key={pay.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold">{pay.technicianName}</span>
                        <StatusBadge label={PAYROLL_STATUS_LABELS[pay.status]} tone={badge.tone} />
                      </div>
                      <div className="mt-1 text-xs text-[var(--text-secondary)]">
                        {pay.stageCount} tahap selesai • Periode {formatPeriodMonthLabel(pay.periodMonth)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono-num text-sm font-extrabold">{formatRupiah(netPayable)}</div>
                      <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        Dibayar: {formatRupiah(pay.totalPaidRp)} • Sisa: {formatRupiah(pay.outstandingRp)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-secondary)] p-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)]">Gross Upah</span>
                      <div className="font-mono-num font-bold">{formatRupiah(pay.grossEarningsRp)}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)]">Bonus / Potongan</span>
                      <div className="font-mono-num font-bold">{formatRupiah(pay.adjustmentTotalRp)}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)]">Outstanding</span>
                      <div className="font-mono-num font-bold text-[var(--warning)]">
                        {formatRupiah(pay.outstandingRp)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => setSlipPayroll(pay)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Slip Payroll
                    </button>

                    {isManager && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjModalPayroll(pay);
                            setAdjAmount('');
                            setAdjReason('');
                          }}
                          className="rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                        >
                          + Bonus / Potongan
                        </button>
                        {pay.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => advancePayrollStatus(pay.id, 'REVIEWED')}
                            className="rounded-xl border border-[var(--info)]/30 bg-[var(--info-bg)] px-3 py-1.5 text-xs font-bold text-[var(--info)]"
                          >
                            Tandai Ditinjau
                          </button>
                        )}
                        {(pay.status === 'DRAFT' || pay.status === 'REVIEWED') && isOwner && (
                          <button
                            type="button"
                            onClick={() => advancePayrollStatus(pay.id, 'APPROVED')}
                            className="rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-inverted)]"
                          >
                            Setujui Owner
                          </button>
                        )}
                        {pay.outstandingRp > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayModalPayroll(pay);
                              setPayAmount(String(pay.outstandingRp));
                              setPayMethod('Transfer Bank');
                              setPayRef('');
                              setPayReceiptUrl(null);
                            }}
                            className="rounded-xl bg-[#167942] px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            Catat Pembayaran
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </ReShoesCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Earnings Breakdown */}
      <div className="space-y-3">
        <SectionHeader title="Rincian Upah Per Tahap" subtitle={`${scopedEarnings.length} catatan upah QC approved`} />
        {scopedEarnings.length === 0 ? (
          <EmptyStateCard
            icon={<DollarSign className="h-6 w-6" />}
            title="Belum Ada Catatan Upah"
            subtitle="Upah akan otomatis muncul setiap kali tahap pengerjaan disetujui Quality Control."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--surface-secondary)] text-[11px] font-bold uppercase text-[var(--text-muted)]">
                  <th className="px-4 py-3">Sepatu</th>
                  <th className="px-4 py-3">Layanan & Tahap</th>
                  <th className="px-4 py-3">Teknisi</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider-subtle)]">
                {scopedEarnings.map((e) => {
                  const badge = getStatusToneAndLabel(e.paidStatus);
                  return (
                    <tr key={e.id} className="hover:bg-[var(--surface-secondary)]/40">
                      <td className="font-mono-num px-4 py-3 font-bold">{e.shoeCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{e.stageName}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{e.serviceName}</div>
                      </td>
                      <td className="px-4 py-3">{e.technicianName}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTime(e.earnedAtMillis)}</td>
                      <td className="font-mono-num px-4 py-3 text-right font-bold">{formatRupiah(e.amountRp)}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adjustment Modal */}
      <ModalDialog
        open={Boolean(adjModalPayroll)}
        onClose={() => setAdjModalPayroll(null)}
        title={`Penyesuaian Payroll • ${adjModalPayroll?.technicianName ?? ''}`}
        maxWidthClass="max-w-sm"
      >
        {adjModalPayroll && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold">Nominal (Positif = Bonus, Negatif = Potongan)</label>
              <input
                type="number"
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                placeholder="Contoh: 50000 atau -25000"
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Alasan Penyesuaian</label>
              <input
                type="text"
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Contoh: Bonus target lembur / potongan bahan"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const amt = Number(adjAmount);
                if (!amt || !adjReason.trim()) {
                  showToast('Nominal dan alasan wajib diisi.', 'warning');
                  return;
                }
                addFinancialAdjustment(adjModalPayroll.id, amt, adjReason);
                setAdjModalPayroll(null);
              }}
              className="w-full rounded-xl bg-[var(--primary)] py-2.5 text-xs font-bold text-[var(--text-inverted)]"
            >
              Simpan Penyesuaian
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Payment Modal */}
      <ModalDialog
        open={Boolean(payModalPayroll)}
        onClose={() => setPayModalPayroll(null)}
        title={`Bayar Payroll • ${payModalPayroll?.technicianName ?? ''}`}
        maxWidthClass="max-w-sm"
      >
        {payModalPayroll && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold">Nominal Dibayar (Rp)</label>
              <input
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Metode Pembayaran</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Tunai">Tunai</option>
                <option value="E-Wallet / QRIS">E-Wallet / QRIS</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Catatan Referensi</label>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="No. referensi transfer..."
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3 py-2 text-xs font-semibold">
                <Camera className="h-3.5 w-3.5" />
                <span>{payReceiptUrl ? 'Bukti Transfer Terlampir ✓' : 'Unggah Bukti Transfer (Opsional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const { dataUrl } = await compressImageFileToDataUrl(file);
                    setPayReceiptUrl(dataUrl);
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                const amt = Number(payAmount);
                if (!amt || amt <= 0) {
                  showToast('Nominal pembayaran harus lebih dari Rp0.', 'warning');
                  return;
                }
                recordPayrollPayment({
                  payrollId: payModalPayroll.id,
                  amountRp: amt,
                  method: payMethod,
                  referenceNote: payRef,
                  receiptImageDataUrl: payReceiptUrl,
                });
                setPayModalPayroll(null);
              }}
              className="w-full rounded-xl bg-[#167942] py-2.5 text-xs font-bold text-white"
            >
              Konfirmasi Pembayaran
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Printable Payroll Slip */}
      <PrintableDocumentModal
        open={Boolean(slipPayroll)}
        onClose={() => setSlipPayroll(null)}
        title={`Slip Payroll • ${slipPayroll?.technicianName ?? ''}`}
      >
        {slipPayroll && (
          <div className="space-y-4 text-xs text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-300 pb-4">
              <div>
                <h2 className="text-lg font-extrabold">{state.settings.shopName}</h2>
                <p className="text-slate-500">SLIP GAJI & UPAH PRODUKSI TEKNISI</p>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatPeriodMonthLabel(slipPayroll.periodMonth)}</div>
                <div className="text-slate-500">Status: {PAYROLL_STATUS_LABELS[slipPayroll.status as PayrollStatus]}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <div className="text-slate-500">Nama Teknisi</div>
                <div className="text-sm font-bold">{slipPayroll.technicianName}</div>
              </div>
              <div>
                <div className="text-slate-500">Total Tahap Disetujui QC</div>
                <div className="font-mono text-sm font-bold">{slipPayroll.stageCount} tahap</div>
              </div>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-[11px] uppercase text-slate-500">
                  <th className="py-2">Komponen</th>
                  <th className="py-2 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2">Total Upah Tahap Produksi</td>
                  <td className="font-mono py-2 text-right font-semibold">{formatRupiah(slipPayroll.grossEarningsRp)}</td>
                </tr>
                <tr>
                  <td className="py-2">Penyesuaian (Bonus / Potongan)</td>
                  <td className="font-mono py-2 text-right font-semibold">{formatRupiah(slipPayroll.adjustmentTotalRp)}</td>
                </tr>
                <tr className="font-bold">
                  <td className="py-2">Total Net Payroll</td>
                  <td className="font-mono py-2 text-right">
                    {formatRupiah(Math.max(0, slipPayroll.grossEarningsRp + slipPayroll.adjustmentTotalRp))}
                  </td>
                </tr>
                <tr>
                  <td className="py-2">Sudah Dibayarkan</td>
                  <td className="font-mono py-2 text-right text-emerald-700">{formatRupiah(slipPayroll.totalPaidRp)}</td>
                </tr>
                <tr className="font-extrabold">
                  <td className="py-2">Sisa Saldo (Outstanding)</td>
                  <td className="font-mono py-2 text-right text-amber-700">{formatRupiah(slipPayroll.outstandingRp)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </PrintableDocumentModal>
    </div>
  );
};

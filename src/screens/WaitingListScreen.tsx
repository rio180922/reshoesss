import React, { useMemo, useState } from 'react';
import { Clock, ListChecks, PlayCircle, Search, Wrench } from 'lucide-react';
import {
  EmptyStateCard,
  FilterChipRow,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { SERVICE_CODE_LABELS, ServiceCode } from '../types/models';
import { formatDate, formatRupiah } from '../utils/formatters';

export const WaitingListScreen: React.FC = () => {
  const { state, activeTechnician, isManager, claimAssignment } = useReShoes();
  const [skillFilter, setSkillFilter] = useState<'ALL' | ServiceCode>('ALL');
  const [search, setSearch] = useState('');

  const waitingAssignments = useMemo(
    () =>
      state.assignments
        .filter((a) => !a.archived && (a.status === 'READY' || a.status === 'WAITING'))
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'READY' ? -1 : 1;
          const qa = a.queueNumber ?? 999999;
          const qb = b.queueNumber ?? 999999;
          if (qa !== qb) return qa - qb;
          return a.createdAt - b.createdAt;
        }),
    [state.assignments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return waitingAssignments.filter((a) => {
      if (skillFilter !== 'ALL' && a.requiredSkill !== skillFilter) return false;
      if (!q) return true;
      return (
        a.shoeCode.toLowerCase().includes(q) ||
        a.orderNumber.toLowerCase().includes(q) ||
        a.stageName.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q) ||
        (a.shoeSummary ?? '').toLowerCase().includes(q)
      );
    });
  }, [waitingAssignments, skillFilter, search]);

  const myActiveCount = useMemo(() => {
    if (!activeTechnician) return 0;
    return state.assignments.filter(
      (a) =>
        a.technicianId === activeTechnician.id &&
        !a.archived &&
        (a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK')
    ).length;
  }, [state.assignments, activeTechnician]);

  const maxCap = activeTechnician?.maxActiveTasks ?? state.settings.maxActiveTasksPerTech;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Waiting List Produksi"
        subtitle="Tahapan yang siap diambil teknisi sesuai keahlian"
        action={
          activeTechnician ? (
            <StatusBadge
              label={`Kapasitas Anda: ${myActiveCount} / ${maxCap} aktif`}
              tone={myActiveCount >= maxCap ? 'error' : 'info'}
            />
          ) : null
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode sepatu, order, tahap..."
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[var(--primary)]"
          />
        </div>
        <FilterChipRow
          options={[
            { value: 'ALL' as const, label: 'Semua', count: waitingAssignments.length },
            ...(Object.keys(SERVICE_CODE_LABELS) as ServiceCode[]).map((code) => ({
              value: code,
              label: SERVICE_CODE_LABELS[code],
              count: waitingAssignments.filter((a) => a.requiredSkill === code).length,
            })),
          ]}
          selected={skillFilter}
          onSelect={setSkillFilter}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={<ListChecks className="h-6 w-6" />}
          title="Antrean Waiting List Kosong"
          subtitle="Tidak ada tahap yang menunggu untuk filter ini. Buat order baru dari POS atau selesaikan tahap sebelumnya."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((a) => {
            const hasSkill = !activeTechnician || activeTechnician.skills.includes(a.requiredSkill);
            const isReady = a.status === 'READY';
            const canClaim = isReady && (hasSkill || isManager);
            return (
              <ReShoesCard key={a.id} className="flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof a.queueNumber === 'number' && (
                        <StatusBadge label={`FIFO #${a.queueNumber}`} tone={isReady ? 'success' : 'neutral'} />
                      )}
                      <span className="font-mono-num text-sm font-extrabold">{a.shoeCode}</span>
                      <StatusBadge label={a.stageName} tone="purple" />
                      <StatusBadge label={isReady ? 'Siap Diambil' : 'Menunggu Giliran'} tone={isReady ? 'success' : 'warning'} />
                      {a.requireQc && <StatusBadge label="Perlu QC" tone="warning" />}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                      {a.shoeSummary || a.serviceName}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {a.orderNumber} • {a.serviceName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-extrabold text-[var(--success)]">
                      {formatRupiah(a.wageSnapshotRp)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">Upah tahap</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider-subtle)] pt-3 text-xs">
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Wrench className="h-3.5 w-3.5" />
                      {SERVICE_CODE_LABELS[a.requiredSkill]}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {a.estimatedMinutes} mnt • DL {formatDate(a.deadlineMillis)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!canClaim}
                    onClick={() => {
                      void claimAssignment(a.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                      canClaim
                        ? 'bg-[var(--primary)] text-[var(--text-inverted)] hover:bg-[var(--primary-hover)]'
                        : 'cursor-not-allowed bg-[var(--surface-secondary)] text-[var(--text-muted)]'
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    {!isReady
                      ? 'Menunggu Giliran (FIFO)'
                      : hasSkill || isManager
                        ? 'Ambil Tahap'
                        : 'Butuh Skill Lain'}
                  </button>
                </div>
              </ReShoesCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

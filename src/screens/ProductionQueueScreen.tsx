import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  PauseCircle,
  Play,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Timer,
  UserCheck,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  EmptyStateCard,
  FilterChipRow,
  FullScreenPhotoModal,
  ModalDialog,
  ReShoesCard,
  SectionHeader,
  ShoeQrCodeModal,
  StatusBadge,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import {
  ASSIGNMENT_STATUS_LABELS,
  AssignmentStatus,
  PHOTO_TYPE_LABELS,
  PhotoType,
  SERVICE_CODE_LABELS,
  SHOE_QUEUE_STATUS_LABELS,
  ServiceCode,
  Shoe,
  WorkAssignment,
} from '../types/models';
import {
  compressImageFileToDataUrl,
  formatDateTime,
  formatRupiah,
} from '../utils/formatters';

type QueueScopeFilter = 'ALL' | 'READY' | 'MINE' | 'REWORK' | 'HELD' | 'COMPLETED';

function formatElapsed(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatWaitDuration(fromMillis: number, nowMillis: number): string {
  const diffMin = Math.max(0, Math.floor((nowMillis - fromMillis) / 60_000));
  if (diffMin < 60) return `${diffMin} mnt`;
  const hrs = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  if (hrs < 24) return `${hrs}j ${remMin}m`;
  const days = Math.floor(hrs / 24);
  return `${days}h ${hrs % 24}j`;
}

function maskPhonePrivacy(phone: string | null | undefined, showFull: boolean): string {
  if (!phone) return '-';
  if (showFull) return phone;
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 6) return '***';
  return `${digits.slice(0, 4)}••••${digits.slice(-3)}`;
}

function stageStepVisual(status: AssignmentStatus, isHeld: boolean): {
  chipClass: string;
  dotClass: string;
  shortLabel: string;
} {
  if (isHeld && status !== 'APPROVED') {
    return {
      chipClass: 'border-[var(--error)]/40 bg-[var(--error-bg)] text-[var(--error)]',
      dotClass: 'bg-[var(--error)]',
      shortLabel: 'Hold',
    };
  }
  switch (status) {
    case 'APPROVED':
      return {
        chipClass: 'border-[var(--success)]/40 bg-[var(--success-bg)] text-[var(--success)]',
        dotClass: 'bg-[var(--success)]',
        shortLabel: 'Approved',
      };
    case 'READY':
      return {
        chipClass: 'border-[var(--info)]/50 bg-[var(--info-bg)] text-[var(--info)]',
        dotClass: 'bg-[var(--info)]',
        shortLabel: 'Ready',
      };
    case 'CLAIMED':
    case 'IN_PROGRESS':
    case 'PENDING_QC':
      return {
        chipClass: 'border-[var(--warning)]/50 bg-[var(--warning-bg)] text-[var(--warning)]',
        dotClass: 'bg-[var(--warning)]',
        shortLabel: status === 'PENDING_QC' ? 'QC' : 'In Progress',
      };
    case 'REWORK':
      return {
        chipClass: 'border-[var(--error)]/50 bg-[var(--error-bg)] text-[var(--error)]',
        dotClass: 'bg-[var(--error)]',
        shortLabel: 'Rework',
      };
    default:
      return {
        chipClass: 'border-[var(--border-default)] bg-[var(--surface-secondary)] text-[var(--text-muted)]',
        dotClass: 'bg-[var(--text-muted)]',
        shortLabel: status === 'LOCKED' ? 'Locked' : 'Waiting',
      };
  }
}

export const ProductionQueueScreen: React.FC = () => {
  const {
    state,
    activeTechnician,
    isManager,
    connectionStatus,
    highlightedShoeId,
    setHighlightedShoeId,
    setCurrentScreen,
    claimAssignment,
    startAssignment,
    uploadWorkPhoto,
    submitToQc,
    refreshFromServer,
    showToast,
  } = useReShoes();

  const [scope, setScope] = useState<QueueScopeFilter>('ALL');
  const [serviceFilter, setServiceFilter] = useState<'ALL' | ServiceCode>('ALL');
  const [search, setSearch] = useState('');
  const [busyAssignmentId, setBusyAssignmentId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Completion modal state
  const [completeModalTask, setCompleteModalTask] = useState<WorkAssignment | null>(null);
  const [completeNotes, setCompleteNotes] = useState('');
  const [completeUploading, setCompleteUploading] = useState(false);

  // Quick photo / QR / lightbox state
  const [qrShoe, setQrShoe] = useState<Shoe | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; caption?: string } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const isOfflineOrReconnecting = connectionStatus === 'offline';

  const activeShoes = useMemo(() => {
    return [...state.shoes]
      .filter((s) => !s.archived)
      .sort((a, b) => {
        if (highlightedShoeId && a.id === highlightedShoeId) return -1;
        if (highlightedShoeId && b.id === highlightedShoeId) return 1;
        const seqA = a.globalQueueSeq ?? 999999;
        const seqB = b.globalQueueSeq ?? 999999;
        if (seqA !== seqB) return seqA - seqB;
        return a.createdAt - b.createdAt;
      });
  }, [state.shoes, highlightedShoeId]);

  const assignmentsByShoe = useMemo(() => {
    const map = new Map<string, WorkAssignment[]>();
    state.assignments.forEach((a) => {
      if (a.archived) return;
      const list = map.get(a.shoeId) ?? [];
      list.push(a);
      map.set(a.shoeId, list);
    });
    map.forEach((list) => list.sort((a, b) => a.stageOrder - b.stageOrder));
    return map;
  }, [state.assignments]);

  const myActiveTaskCount = useMemo(() => {
    if (!activeTechnician) return 0;
    return state.assignments.filter(
      (a) =>
        !a.archived &&
        a.technicianId === activeTechnician.id &&
        (a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK')
    ).length;
  }, [state.assignments, activeTechnician]);

  const maxCap = activeTechnician?.maxActiveTasks ?? state.settings.maxActiveTasksPerTech;

  const filteredShoes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeShoes.filter((shoe) => {
      if (serviceFilter !== 'ALL' && shoe.serviceCode !== serviceFilter) return false;
      const tasks = assignmentsByShoe.get(shoe.id) ?? [];
      const queueStat = shoe.queueStatus ?? 'ACTIVE';

      if (scope === 'READY') {
        const hasReady = tasks.some(
          (t) => t.status === 'READY' && (!activeTechnician || activeTechnician.skills.includes(t.requiredSkill))
        );
        if (!hasReady || queueStat !== 'ACTIVE') return false;
      } else if (scope === 'MINE') {
        const hasMine = tasks.some(
          (t) =>
            (t.status === 'CLAIMED' || t.status === 'IN_PROGRESS' || t.status === 'REWORK') &&
            (!activeTechnician || t.technicianId === activeTechnician.id)
        );
        if (!hasMine) return false;
      } else if (scope === 'REWORK') {
        if (!tasks.some((t) => t.status === 'REWORK') && shoe.status !== 'REWORK') return false;
      } else if (scope === 'HELD') {
        if (queueStat !== 'HOLD' && queueStat !== 'BLOCKED') return false;
      } else if (scope === 'COMPLETED') {
        if (shoe.status !== 'COMPLETED') return false;
      }

      if (!q) return true;
      return (
        shoe.shoeCode.toLowerCase().includes(q) ||
        shoe.orderNumber.toLowerCase().includes(q) ||
        shoe.customerName.toLowerCase().includes(q) ||
        shoe.brand.toLowerCase().includes(q) ||
        shoe.serviceName.toLowerCase().includes(q) ||
        tasks.some((t) => t.stageName.toLowerCase().includes(q) || (t.technicianName ?? '').toLowerCase().includes(q))
      );
    });
  }, [activeShoes, assignmentsByShoe, serviceFilter, scope, activeTechnician, search]);

  const counts = useMemo(() => {
    let ready = 0;
    let mine = 0;
    let rework = 0;
    let held = 0;
    let completed = 0;
    activeShoes.forEach((s) => {
      const tasks = assignmentsByShoe.get(s.id) ?? [];
      const qStat = s.queueStatus ?? 'ACTIVE';
      if (qStat === 'ACTIVE' && tasks.some((t) => t.status === 'READY' && (!activeTechnician || activeTechnician.skills.includes(t.requiredSkill)))) {
        ready += 1;
      }
      if (
        tasks.some(
          (t) =>
            (t.status === 'CLAIMED' || t.status === 'IN_PROGRESS' || t.status === 'REWORK') &&
            (!activeTechnician || t.technicianId === activeTechnician.id)
        )
      ) {
        mine += 1;
      }
      if (tasks.some((t) => t.status === 'REWORK') || s.status === 'REWORK') rework += 1;
      if (qStat === 'HOLD' || qStat === 'BLOCKED') held += 1;
      if (s.status === 'COMPLETED') completed += 1;
    });
    return { all: activeShoes.length, ready, mine, rework, held, completed };
  }, [activeShoes, assignmentsByShoe, activeTechnician]);

  const handleClaim = async (asg: WorkAssignment) => {
    if (busyAssignmentId) return;
    setBusyAssignmentId(asg.id);
    try {
      await claimAssignment(asg.id);
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const handleStart = async (asg: WorkAssignment) => {
    if (busyAssignmentId) return;
    setBusyAssignmentId(asg.id);
    try {
      await startAssignment(asg.id);
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const handleModalPhotoUpload = async (assignmentId: string, photoType: PhotoType, file: File) => {
    setCompleteUploading(true);
    try {
      const { dataUrl, sizeBytes } = await compressImageFileToDataUrl(file);
      await uploadWorkPhoto({
        assignmentId,
        photoType,
        imageDataUrl: dataUrl,
        fileSizeBytes: sizeBytes,
        caption: PHOTO_TYPE_LABELS[photoType],
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses foto.', 'error');
    } finally {
      setCompleteUploading(false);
    }
  };

  const handleCompleteConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeModalTask || busyAssignmentId) return;
    setBusyAssignmentId(completeModalTask.id);
    try {
      const res = await submitToQc(completeModalTask.id, completeNotes);
      if (res.ok) {
        setCompleteModalTask(null);
        setCompleteNotes('');
      }
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const modalPhotos = completeModalTask
    ? state.workPhotos.filter((p) => p.assignmentId === completeModalTask.id)
    : [];

  return (
    <div className="space-y-5">
      <SectionHeader
        title="TECHNICIAN PRODUCTION QUEUE"
        subtitle="Antrean produksi berbasis FIFO per tahapan layanan (Global Order Queue & Stage Queue terproteksi server)"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {activeTechnician && (
              <StatusBadge
                label={`Kapasitas: ${myActiveTaskCount}/${maxCap} aktif`}
                tone={myActiveTaskCount >= maxCap ? 'error' : 'info'}
              />
            )}
            <button
              type="button"
              onClick={() => void refreshFromServer()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sinkronkan
            </button>
          </div>
        }
      />

      {/* Offline / Reconnecting Banner */}
      {connectionStatus !== 'online' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--error)]/40 bg-[var(--error-bg)] px-4 py-3 text-xs text-[var(--error)]">
          <div className="flex items-start gap-2.5">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-bold">
                {connectionStatus === 'offline'
                  ? 'Koneksi Internet Terputus (Mode Offline)'
                  : 'Menghubungkan Ulang ke Server Realtime...'}
              </div>
              <p className="mt-0.5 opacity-90">
                Data antrean yang tampil mungkin belum terbaru. Pengambilan antrean (`AMBIL ANTREAN`) dan perubahan status FIFO diblokir sementara hingga server terhubung kembali.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Highlighted Deep-Link Banner */}
      {highlightedShoeId && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--brand-gold)]/50 bg-[var(--primary-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--warning)]">
          <span>Menampilkan Work Order prioritas dari notifikasi.</span>
          <button
            type="button"
            onClick={() => setHighlightedShoeId(null)}
            className="underline hover:opacity-80"
          >
            Reset Sorotan
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari WO (SH-...), pelanggan, merek, atau tahap..."
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[var(--primary)]"
            />
          </div>
          <FilterChipRow
            options={[
              { value: 'ALL' as const, label: 'Semua WO', count: counts.all },
              { value: 'READY' as const, label: 'Siap Diambil', count: counts.ready },
              { value: 'MINE' as const, label: 'Tugas Aktif', count: counts.mine },
              { value: 'REWORK' as const, label: 'Rework', count: counts.rework },
              { value: 'HELD' as const, label: 'Hold / Blocked', count: counts.held },
              { value: 'COMPLETED' as const, label: 'Selesai', count: counts.completed },
            ]}
            selected={scope}
            onSelect={setScope}
          />
        </div>

        <FilterChipRow
          options={[
            { value: 'ALL' as const, label: 'Semua Layanan' },
            ...(Object.keys(SERVICE_CODE_LABELS) as ServiceCode[]).map((code) => ({
              value: code,
              label: SERVICE_CODE_LABELS[code],
              count: activeShoes.filter((s) => s.serviceCode === code).length,
            })),
          ]}
          selected={serviceFilter}
          onSelect={setServiceFilter}
        />
      </div>

      {/* Queue Cards */}
      {filteredShoes.length === 0 ? (
        <EmptyStateCard
          icon={<Wrench className="h-6 w-6" />}
          title="Belum Ada Work Order pada Filter Ini"
          subtitle="Buat order baru melalui Order & POS atau ubah filter untuk melihat antrean produksi lainnya."
        />
      ) : (
        <div className="space-y-4">
          {filteredShoes.map((shoe) => {
            const order = state.orders.find((o) => o.id === shoe.orderId);
            const tasks = assignmentsByShoe.get(shoe.id) ?? [];
            const shoePhotos = state.orderPhotos.filter((p) => p.shoeId === shoe.id || (p.orderId === shoe.orderId && !p.shoeId));
            const thumbPhoto =
              shoePhotos[0]?.imageDataUrl ||
              state.workPhotos.find((p) => p.shoeId === shoe.id)?.imageDataUrl ||
              null;

            const queueStat = shoe.queueStatus ?? 'ACTIVE';
            const isHeld = queueStat === 'HOLD' || queueStat === 'BLOCKED';
            const isOverdue = shoe.status !== 'COMPLETED' && shoe.deadlineMillis > 0 && nowTick > shoe.deadlineMillis;

            // Determine current focal stage: REWORK > IN_PROGRESS > CLAIMED > PENDING_QC > READY > WAITING > last APPROVED
            const activeTask =
              tasks.find((t) => t.status === 'REWORK') ??
              tasks.find((t) => t.status === 'IN_PROGRESS') ??
              tasks.find((t) => t.status === 'CLAIMED') ??
              tasks.find((t) => t.status === 'PENDING_QC') ??
              tasks.find((t) => t.status === 'READY') ??
              tasks.find((t) => t.status === 'WAITING') ??
              tasks[tasks.length - 1] ??
              null;

            const isHighlighted = highlightedShoeId === shoe.id;
            const approvedCount = tasks.filter((t) => t.status === 'APPROVED').length;
            const isAssignedToMe =
              activeTask && activeTechnician ? activeTask.technicianId === activeTechnician.id : false;
            const canTechOperate = isManager || !activeTechnician || isAssignedToMe;
            const hasRequiredSkill =
              activeTask && (!activeTechnician || activeTechnician.skills.includes(activeTask.requiredSkill));

            // Find head-of-line blocker on same stageQueueKey if activeTask is WAITING
            const stageBlocker =
              activeTask && activeTask.status === 'WAITING'
                ? state.assignments.find(
                    (a) =>
                      !a.archived &&
                      a.stageQueueKey === activeTask.stageQueueKey &&
                      a.status === 'READY' &&
                      a.id !== activeTask.id
                  ) ?? null
                : null;

            return (
              <ReShoesCard
                key={shoe.id}
                className={`space-y-4 ${
                  isHighlighted
                    ? 'ring-2 ring-[var(--brand-gold)]'
                    : activeTask?.status === 'READY' && !isHeld
                      ? 'border-[var(--info)]/60'
                      : isHeld || activeTask?.status === 'REWORK'
                        ? 'border-[var(--error)]/50'
                        : ''
                }`}
              >
                {/* A. INFORMASI ORDER + B. INFORMASI ANTREAN */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row">
                  <div className="flex gap-3.5">
                    {thumbPhoto ? (
                      <button
                        type="button"
                        onClick={() => setLightbox({ url: thumbPhoto, caption: `${shoe.shoeCode} • ${shoe.brand}` })}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)]"
                      >
                        <img src={thumbPhoto} alt={shoe.shoeCode} className="h-full w-full object-cover" />
                      </button>
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-secondary)] text-[var(--text-muted)]">
                        <Camera className="h-5 w-5" />
                        <span className="mt-1 text-[9px] font-semibold">Tanpa Foto</span>
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num rounded-md bg-[var(--primary)] px-2 py-0.5 text-xs font-extrabold text-[var(--text-inverted)]">
                          #{shoe.globalQueueSeq ?? '-'}
                        </span>
                        <span className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                          {shoe.shoeCode}
                        </span>
                        <StatusBadge label={shoe.serviceName} tone="purple" />
                        {isHeld && (
                          <StatusBadge label={SHOE_QUEUE_STATUS_LABELS[queueStat]} tone="error" />
                        )}
                        {isOverdue && (
                          <StatusBadge label="OVERDUE" tone="error" />
                        )}
                        {shoe.status === 'COMPLETED' && (
                          <StatusBadge label="WO SELESAI" tone="success" />
                        )}
                      </div>

                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {shoe.brand}
                        {shoe.model ? ` ${shoe.model}` : ''}
                        {shoe.color ? ` · ${shoe.color}` : ''}
                        {shoe.material ? ` (${shoe.material})` : ''}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-secondary)]">
                        <span>
                          Pelanggan: <strong className="text-[var(--text-primary)]">{shoe.customerName}</strong>
                        </span>
                        <span>Telp: {maskPhonePrivacy(order?.customerPhone, isManager)}</span>
                        <span>Order: {shoe.orderNumber}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                        <span>Masuk: {formatDateTime(shoe.createdAt)}</span>
                        <span>Target Selesai: {formatDateTime(shoe.deadlineMillis)}</span>
                        <span>
                          Tunggu: <strong className="font-mono-num text-[var(--text-primary)]">{formatWaitDuration(shoe.createdAt, nowTick)}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Queue Status & Action Block */}
                  <div className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)]/60 p-3 lg:min-w-[280px]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Tahap Saat Ini ({approvedCount}/{tasks.length})
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold text-[var(--text-primary)]">
                          {activeTask ? activeTask.stageName : 'Selesai'}
                        </div>
                        {activeTask && (
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            Antrean Tahap <span className="font-mono-num font-bold">#{activeTask.queueNumber ?? 1}</span> · Est. {activeTask.estimatedMinutes} mnt ·{' '}
                            <span className="font-mono-num font-semibold text-[var(--success)]">
                              {formatRupiah(activeTask.wageSnapshotRp)}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setQrShoe(shoe)}
                        className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        title="Lihat Tag QR"
                      >
                        <QrCode className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Hold/Block Alert */}
                    {isHeld && (
                      <div className="flex items-start gap-2 rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-2 text-[11px] font-semibold text-[var(--error)]">
                        <PauseCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          {queueStat}: {shoe.holdReason || 'Ditahan sementara oleh supervisor.'}
                        </span>
                      </div>
                    )}

                    {/* Controlled Technician Action Area */}
                    {!isHeld && activeTask && shoe.status !== 'COMPLETED' && (
                      <div className="space-y-2 pt-1">
                        {activeTask.status === 'READY' && (
                          <>
                            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--info)]">
                              <span>● GILIRAN SAAT INI (FIFO READY)</span>
                            </div>
                            <button
                              type="button"
                              disabled={isOfflineOrReconnecting || busyAssignmentId === activeTask.id || (!hasRequiredSkill && !isManager)}
                              onClick={() => void handleClaim(activeTask)}
                              className={`flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-extrabold transition-colors ${
                                isOfflineOrReconnecting || (!hasRequiredSkill && !isManager)
                                  ? 'cursor-not-allowed bg-[var(--surface-elevated)] text-[var(--text-muted)]'
                                  : 'bg-[var(--primary)] text-[var(--text-inverted)] hover:bg-[var(--primary-hover)]'
                              }`}
                            >
                              <Play className="h-4 w-4" />
                              {busyAssignmentId === activeTask.id
                                ? 'Memvalidasi Antrean...'
                                : !hasRequiredSkill && !isManager
                                  ? `Butuh Skill ${SERVICE_CODE_LABELS[activeTask.requiredSkill]}`
                                  : 'AMBIL ANTREAN'}
                            </button>
                          </>
                        )}

                        {activeTask.status === 'WAITING' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-bold text-[var(--text-muted)]">
                              <Lock className="h-3.5 w-3.5 shrink-0" />
                              <span>Menunggu Giliran</span>
                            </div>
                            {stageBlocker && (
                              <div className="text-[11px] text-[var(--text-secondary)]">
                                Antrean di depan: <strong className="font-mono-num">{stageBlocker.shoeCode}</strong> (#{stageBlocker.queueNumber ?? 1})
                              </div>
                            )}
                          </div>
                        )}

                        {activeTask.status === 'LOCKED' && (
                          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-bold text-[var(--text-muted)]">
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            <span>Belum Dapat Dimulai (Tahap sebelumnya belum selesai)</span>
                          </div>
                        )}

                        {activeTask.status === 'CLAIMED' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[var(--text-secondary)]">PIC: {activeTask.technicianName}</span>
                              <StatusBadge label="CLAIMED" tone="info" />
                            </div>
                            <button
                              type="button"
                              disabled={isOfflineOrReconnecting || busyAssignmentId === activeTask.id || !canTechOperate}
                              onClick={() => void handleStart(activeTask)}
                              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--info)] px-4 py-2.5 text-xs font-extrabold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Timer className="h-4 w-4" />
                              {busyAssignmentId === activeTask.id ? 'Memulai...' : 'MULAI PENGERJAAN'}
                            </button>
                          </div>
                        )}

                        {(activeTask.status === 'IN_PROGRESS' || activeTask.status === 'REWORK') && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[var(--text-secondary)]">
                                PIC: {activeTask.technicianName || '-'}
                              </span>
                              <span className="font-mono-num inline-flex items-center gap-1 rounded-md bg-[var(--warning-bg)] px-2 py-0.5 font-bold text-[var(--warning)]">
                                <Clock className="h-3 w-3" />
                                {activeTask.startedAtMillis ? formatElapsed(nowTick - activeTask.startedAtMillis) : '00:00'}
                              </span>
                            </div>

                            {activeTask.status === 'REWORK' && (
                              <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-2 text-[11px] text-[var(--error)]">
                                <strong>PERLU PERBAIKAN:</strong> {activeTask.qcRejectionReason || 'Perbaiki detail hasil QC.'}
                              </div>
                            )}

                            <button
                              type="button"
                              disabled={isOfflineOrReconnecting || !canTechOperate}
                              onClick={() => {
                                setCompleteModalTask(activeTask);
                                setCompleteNotes(activeTask.workNotes ?? '');
                              }}
                              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#167942] px-4 py-2.5 text-xs font-extrabold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              SELESAI TAHAPAN
                            </button>
                          </div>
                        )}

                        {activeTask.status === 'PENDING_QC' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-bg)] px-3 py-2 text-xs font-bold text-[var(--warning)]">
                              <span>Menunggu Persetujuan QC</span>
                            </div>
                            {isManager && (
                              <button
                                type="button"
                                onClick={() => setCurrentScreen('qc')}
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface-secondary)]"
                              >
                                <ShieldAlert className="h-3.5 w-3.5" />
                                Buka Antrean QC
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* D. PROGRESS TRACKER (Color + Explicit Text Label) */}
                <div className="space-y-2 border-t border-[var(--divider-subtle)] pt-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Progress Tracker Tahapan
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tasks.map((stage, idx) => {
                      const vis = stageStepVisual(stage.status, isHeld);
                      return (
                        <React.Fragment key={stage.id}>
                          <div
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${vis.chipClass}`}
                          >
                            <span className={`h-2 w-2 shrink-0 rounded-full ${vis.dotClass}`} />
                            <span>{stage.stageName}</span>
                            <span className="opacity-80">· {vis.shortLabel}</span>
                          </div>
                          {idx < tasks.length - 1 && (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* C. INFORMASI TEKNISI / PIC SETIAP TAHAPAN */}
                <div className="grid grid-cols-1 gap-2 border-t border-[var(--divider-subtle)] pt-3 sm:grid-cols-2 lg:grid-cols-4">
                  {tasks.map((stage) => {
                    const lastActivity =
                      stage.approvedAtMillis ??
                      stage.completedAtMillis ??
                      stage.startedAtMillis ??
                      stage.claimedAtMillis ??
                      null;
                    return (
                      <div
                        key={stage.id}
                        className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)]/40 px-3 py-2 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[var(--text-primary)]">{stage.stageName}</span>
                          <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                            #{stage.queueNumber ?? 1}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[var(--text-secondary)]">
                          <UserCheck className="h-3 w-3 shrink-0" />
                          <span className="truncate">{stage.technicianName || 'Belum diambil'}</span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                          <span>{ASSIGNMENT_STATUS_LABELS[stage.status]}</span>
                          <span>{lastActivity ? formatDateTime(lastActivity) : '-'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ReShoesCard>
            );
          })}
        </div>
      )}

      {/* Mandatory Notes + SOP Photo Completion Modal */}
      <ModalDialog
        open={Boolean(completeModalTask)}
        onClose={() => setCompleteModalTask(null)}
        title={`Selesaikan Tahapan · ${completeModalTask?.stageName ?? ''}`}
        subtitle={
          completeModalTask
            ? `${completeModalTask.shoeCode} (${completeModalTask.serviceName}) · Upah ${formatRupiah(completeModalTask.wageSnapshotRp)}`
            : ''
        }
      >
        {completeModalTask && (
          <form onSubmit={(e) => void handleCompleteConfirm(e)} className="space-y-4">
            <div className="rounded-xl bg-[var(--surface-secondary)] p-3 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-bold">Kelengkapan Foto SOP ({modalPhotos.length})</span>
                <div className="flex flex-wrap gap-1.5">
                  {completeModalTask.requirePhotoBefore && (
                    <StatusBadge
                      label={modalPhotos.some((p) => p.photoType === 'BEFORE') ? 'Before ✓' : 'Wajib Before'}
                      tone={modalPhotos.some((p) => p.photoType === 'BEFORE') ? 'success' : 'warning'}
                    />
                  )}
                  {completeModalTask.requirePhotoProcess && (
                    <StatusBadge
                      label={modalPhotos.some((p) => p.photoType === 'PROCESS') ? 'Proses ✓' : 'Wajib Proses'}
                      tone={modalPhotos.some((p) => p.photoType === 'PROCESS') ? 'success' : 'warning'}
                    />
                  )}
                  {completeModalTask.requirePhotoAfter && (
                    <StatusBadge
                      label={modalPhotos.some((p) => p.photoType === 'AFTER') ? 'After ✓' : 'Wajib After'}
                      tone={modalPhotos.some((p) => p.photoType === 'AFTER') ? 'success' : 'warning'}
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['BEFORE', 'PROCESS', 'AFTER'] as PhotoType[]).map((pt) => (
                  <label
                    key={pt}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[var(--primary)]" />
                    <span>{completeUploading ? 'Mengunggah...' : `Unggah ${PHOTO_TYPE_LABELS[pt]}`}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={completeUploading}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleModalPhotoUpload(completeModalTask.id, pt, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                ))}
              </div>

              {modalPhotos.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {modalPhotos.map((ph) => (
                    <div
                      key={ph.id}
                      className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border-default)]"
                    >
                      <img src={ph.imageDataUrl} alt={ph.photoType} className="h-full w-full object-cover" />
                      <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 text-[9px] font-bold text-white">
                        {ph.photoType}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold">
                Hasil Pekerjaan & Catatan Teknisi <span className="text-[var(--error)]">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={completeNotes}
                onChange={(e) => setCompleteNotes(e.target.value)}
                placeholder="Tuliskan hasil pengerjaan, material/catatan khusus, atau kendala yang ditemukan..."
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-3 text-xs outline-none focus:border-[var(--primary)]"
              />
            </div>

            {!completeModalTask.requireQc && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--info)]/30 bg-[var(--info-bg)] p-2.5 text-[11px] text-[var(--info)]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Tahap ini otomatis disetujui (Auto-QC SOP) dan langsung membuka antrean tahap berikutnya.</span>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-[var(--divider-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setCompleteModalTask(null)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busyAssignmentId === completeModalTask.id || completeUploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167942] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busyAssignmentId === completeModalTask.id
                  ? 'Mengirim...'
                  : completeModalTask.requireQc
                    ? 'Kirim ke Antrean QC'
                    : 'Selesaikan Tahapan'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ShoeQrCodeModal shoe={qrShoe} onClose={() => setQrShoe(null)} />
      <FullScreenPhotoModal
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};

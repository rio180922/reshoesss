import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  Play,
  QrCode,
  Send,
  UserCog,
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
  getStatusToneAndLabel,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { PHOTO_TYPE_LABELS, PhotoType, Shoe, WorkAssignment } from '../types/models';
import {
  buildStageWhatsAppMessage,
  buildWaMeUrl,
  compressImageFileToDataUrl,
  formatRupiah,
  mapStageToWhatsAppTemplateKey,
  normalizePhoneNumber,
} from '../utils/formatters';

export const TasksScreen: React.FC = () => {
  const {
    state,
    activeTechnician,
    isManager,
    startAssignment,
    uploadWorkPhoto,
    submitToQc,
    reassignAssignment,
    recordWhatsAppLog,
    showToast,
  } = useReShoes();

  const [scopeFilter, setScopeFilter] = useState<'ACTIVE' | 'REWORK' | 'ALL'>('ACTIVE');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [qrShoe, setQrShoe] = useState<Shoe | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; caption?: string } | null>(null);
  const [reassignTarget, setReassignTarget] = useState<WorkAssignment | null>(null);
  const [waModalTask, setWaModalTask] = useState<WorkAssignment | null>(null);
  const [waDraftBody, setWaDraftBody] = useState('');

  const myTasks = useMemo(() => {
    return state.assignments.filter((a) => {
      if (a.archived) return false;
      const isMine = isManager || !activeTechnician || a.technicianId === activeTechnician.id;
      if (!isMine) return false;
      if (scopeFilter === 'REWORK') return a.status === 'REWORK';
      if (scopeFilter === 'ACTIVE') return a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK';
      return a.status !== 'LOCKED' && a.status !== 'WAITING' && a.status !== 'READY';
    });
  }, [state.assignments, isManager, activeTechnician, scopeFilter]);

  const handlePhotoUpload = async (assignmentId: string, photoType: PhotoType, file: File) => {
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
      showToast(err instanceof Error ? err.message : 'Gagal memproses gambar.', 'error');
    }
  };

  const openWaNotification = (asg: WorkAssignment) => {
    const order = state.orders.find((o) => o.id === asg.orderId);
    const shoe = state.shoes.find((s) => s.id === asg.shoeId);
    if (!order || !shoe) return;
    const key = mapStageToWhatsAppTemplateKey(asg.stageCode, asg.stageName, false);
    const tpl =
      state.whatsappTemplates.find((t) => t.templateKey === key) ?? state.whatsappTemplates[0];
    setWaDraftBody(buildStageWhatsAppMessage(order, shoe, asg.stageName, tpl));
    setWaModalTask(asg);
  };

  const waOrder = waModalTask ? state.orders.find((o) => o.id === waModalTask.orderId) : null;
  const waNormalizedPhone = normalizePhoneNumber(waOrder?.customerPhone);

  return (
    <div className="space-y-5">
      <SectionHeader
        title={isManager ? 'Monitor Tugas Workshop' : 'Tugas Aktif Saya'}
        subtitle="Kerjakan tahap, unggah foto BEFORE/PROSES/AFTER, lalu kirim ke Quality Control"
      />

      <FilterChipRow
        options={[
          { value: 'ACTIVE' as const, label: 'Sedang Dikerjakan', count: myTasks.length },
          {
            value: 'REWORK' as const,
            label: 'Rework',
            count: state.assignments.filter((a) => !a.archived && a.status === 'REWORK').length,
          },
          { value: 'ALL' as const, label: 'Semua Riwayat Tugas' },
        ]}
        selected={scopeFilter}
        onSelect={setScopeFilter}
      />

      {myTasks.length === 0 ? (
        <EmptyStateCard
          icon={<ClipboardList className="h-6 w-6" />}
          title="Belum Ada Tugas Aktif"
          subtitle="Ambil tahap pekerjaan dari menu Waiting List untuk mulai mengerjakan sepatu."
        />
      ) : (
        <div className="space-y-4">
          {myTasks.map((asg) => {
            const shoe = state.shoes.find((s) => s.id === asg.shoeId) ?? null;
            const photos = state.workPhotos.filter((p) => p.assignmentId === asg.id);
            const hasBefore = photos.some((p) => p.photoType === 'BEFORE');
            const hasProcess = photos.some((p) => p.photoType === 'PROCESS');
            const hasAfter = photos.some((p) => p.photoType === 'AFTER');
            const badge = getStatusToneAndLabel(asg.status);
            const noteValue = notesDraft[asg.id] ?? asg.workNotes ?? '';

            return (
              <ReShoesCard key={asg.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-sm font-extrabold">{asg.shoeCode}</span>
                      <StatusBadge label={asg.stageName} tone="purple" />
                      <StatusBadge label={badge.label} tone={badge.tone} />
                      {asg.reworkCount > 0 && (
                        <StatusBadge label={`Rework #${asg.reworkCount}`} tone="error" />
                      )}
                    </div>
                    <div className="mt-1 text-xs font-semibold">
                      {asg.shoeSummary || asg.serviceName} • {asg.orderNumber}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Teknisi: <span className="font-semibold">{asg.technicianName || '-'}</span> • Upah{' '}
                      <span className="font-mono-num font-bold text-[var(--success)]">
                        {formatRupiah(asg.wageSnapshotRp)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {shoe && (
                      <button
                        type="button"
                        onClick={() => setQrShoe(shoe)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR
                      </button>
                    )}
                    {isManager && (
                      <button
                        type="button"
                        onClick={() => setReassignTarget(asg)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                      >
                        <UserCog className="h-3.5 w-3.5" />
                        Alihkan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openWaNotification(asg)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--success)]/30 bg-[var(--success-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--success)]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Update WA
                    </button>
                  </div>
                </div>

                {asg.qcRejectionReason && (
                  <div className="rounded-xl border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
                    <span className="font-bold">Catatan Rework QC: </span>
                    {asg.qcRejectionReason}
                  </div>
                )}

                {/* Photo Requirement Badges & Uploaders */}
                <div className="space-y-2 rounded-xl bg-[var(--surface-secondary)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold">Dokumentasi Foto Tahap ({photos.length})</span>
                    <div className="flex flex-wrap gap-1.5">
                      {asg.requirePhotoBefore && (
                        <StatusBadge
                          label={hasBefore ? 'Before ✓' : 'Wajib Before'}
                          tone={hasBefore ? 'success' : 'warning'}
                        />
                      )}
                      {asg.requirePhotoProcess && (
                        <StatusBadge
                          label={hasProcess ? 'Proses ✓' : 'Wajib Proses'}
                          tone={hasProcess ? 'success' : 'warning'}
                        />
                      )}
                      {asg.requirePhotoAfter && (
                        <StatusBadge
                          label={hasAfter ? 'After ✓' : 'Wajib After'}
                          tone={hasAfter ? 'success' : 'warning'}
                        />
                      )}
                    </div>
                  </div>

                  {(asg.status === 'CLAIMED' || asg.status === 'IN_PROGRESS' || asg.status === 'REWORK') && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(['BEFORE', 'PROCESS', 'AFTER'] as PhotoType[]).map((pt) => (
                        <label
                          key={pt}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)]"
                        >
                          <Camera className="h-3.5 w-3.5 text-[var(--primary)]" />
                          <span>Unggah {PHOTO_TYPE_LABELS[pt]}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handlePhotoUpload(asg.id, pt, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      ))}
                    </div>
                  )}

                  {photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-2 sm:grid-cols-6">
                      {photos.map((ph) => (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => setLightbox({ url: ph.imageDataUrl, caption: `${ph.photoType} • ${ph.shoeCode}` })}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border-default)]"
                        >
                          <img src={ph.imageDataUrl} alt={ph.photoType} className="h-full w-full object-cover" />
                          <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {ph.photoType}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {(asg.status === 'CLAIMED' || asg.status === 'IN_PROGRESS' || asg.status === 'REWORK') && (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={noteValue}
                      onChange={(e) => setNotesDraft((prev) => ({ ...prev, [asg.id]: e.target.value }))}
                      placeholder="Catatan teknis pengerjaan (opsional)..."
                      className="flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none focus:border-[var(--primary)]"
                    />
                    <div className="flex gap-2">
                      {asg.status === 'CLAIMED' && (
                        <button
                          type="button"
                          onClick={() => {
                            void startAssignment(asg.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--info)]/30 bg-[var(--info-bg)] px-3.5 py-2 text-xs font-bold text-[var(--info)]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Mulai Kerjakan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          void submitToQc(asg.id, noteValue);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)] hover:bg-[var(--primary-hover)]"
                      >
                        {asg.requireQc ? <Send className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {asg.requireQc ? 'Kirim ke QC' : 'Selesaikan Tahap'}
                      </button>
                    </div>
                  </div>
                )}
              </ReShoesCard>
            );
          })}
        </div>
      )}

      <ShoeQrCodeModal shoe={qrShoe} onClose={() => setQrShoe(null)} />
      <FullScreenPhotoModal
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />

      {/* Reassign Modal */}
      <ModalDialog
        open={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title={`Alihkan Tahap ${reassignTarget?.stageName ?? ''}`}
        subtitle={reassignTarget ? `${reassignTarget.shoeCode} • ${reassignTarget.serviceName}` : ''}
        maxWidthClass="max-w-md"
      >
        {reassignTarget && (
          <div className="space-y-2">
            {state.technicians
              .filter((t) => t.active)
              .map((tech) => (
                <button
                  key={tech.id}
                  type="button"
                  onClick={() => {
                    void reassignAssignment(reassignTarget.id, tech.id);
                    setReassignTarget(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border-default)] p-3 text-left text-xs hover:border-[var(--primary)] hover:bg-[var(--surface-secondary)]"
                >
                  <div>
                    <div className="font-bold">{tech.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Keahlian: {tech.skills.join(', ')}
                    </div>
                  </div>
                  <StatusBadge label="Pilih" tone="info" />
                </button>
              ))}
          </div>
        )}
      </ModalDialog>

      {/* WhatsApp Update Modal */}
      <ModalDialog
        open={Boolean(waModalTask)}
        onClose={() => setWaModalTask(null)}
        title="Kirim Update Tahap via WhatsApp"
        subtitle={waOrder ? `${waOrder.orderNumber} • ${waOrder.customerName} (${waOrder.customerPhone || 'No. HP kosong'})` : ''}
      >
        {waModalTask && waOrder && (
          <div className="space-y-3">
            <textarea
              rows={7}
              value={waDraftBody}
              onChange={(e) => setWaDraftBody(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-3 text-xs outline-none focus:border-[var(--primary)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(waDraftBody);
                  showToast('Pesan disalin ke clipboard.', 'info');
                }}
                className="rounded-xl border border-[var(--border-default)] px-3 py-2 text-xs font-semibold"
              >
                Salin Pesan
              </button>

              {waNormalizedPhone ? (
                <a
                  href={buildWaMeUrl(waNormalizedPhone, waDraftBody)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    recordWhatsAppLog({
                      eventKey: `${waModalTask.orderId}_${waModalTask.stageCode}`,
                      orderId: waModalTask.orderId,
                      orderNumber: waModalTask.orderNumber,
                      shoeId: waModalTask.shoeId,
                      stageCode: waModalTask.stageCode,
                      templateKey: mapStageToWhatsAppTemplateKey(waModalTask.stageCode, waModalTask.stageName, false),
                      recipientPhone: waNormalizedPhone,
                      messageBody: waDraftBody,
                      status: 'OPENED_IN_WHATSAPP',
                      isResend: false,
                    });
                    setWaModalTask(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#167942] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  <MessageCircle className="h-4 w-4" />
                  Buka WhatsApp
                </a>
              ) : (
                <span className="text-xs font-semibold text-[var(--error)]">
                  Nomor WhatsApp pelanggan belum diisi / tidak valid.
                </span>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};

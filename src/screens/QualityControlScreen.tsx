import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import {
  EmptyStateCard,
  FullScreenPhotoModal,
  ModalDialog,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { WorkAssignment } from '../types/models';
import { formatDateTime, formatRupiah } from '../utils/formatters';

export const QualityControlScreen: React.FC = () => {
  const { state, isManager, processQcInspection } = useReShoes();
  const [inspectTarget, setInspectTarget] = useState<WorkAssignment | null>(null);
  const [qcNotes, setQcNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [lightbox, setLightbox] = useState<{ url: string; caption?: string } | null>(null);

  const pendingQc = useMemo(
    () => state.assignments.filter((a) => !a.archived && a.status === 'PENDING_QC'),
    [state.assignments]
  );

  const recentInspections = useMemo(
    () => [...state.qcInspections].sort((a, b) => b.createdAt - a.createdAt).slice(0, 12),
    [state.qcInspections]
  );

  if (!isManager) {
    return (
      <EmptyStateCard
        icon={<ShieldAlert className="h-6 w-6" />}
        title="Akses Terbatas"
        subtitle="Modul inspeksi Quality Control hanya tersedia untuk akun Owner / Admin."
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Antrean Quality Control (QC)"
        subtitle="Setujui hasil kerja teknisi untuk menerbitkan upah & membuka tahap berikutnya, atau kembalikan ke Rework"
        action={<StatusBadge label={`${pendingQc.length} Menunggu QC`} tone={pendingQc.length > 0 ? 'warning' : 'success'} />}
      />

      {pendingQc.length === 0 ? (
        <EmptyStateCard
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="Antrean QC Bersih"
          subtitle="Belum ada tahap yang menunggu verifikasi Quality Control saat ini."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {pendingQc.map((asg) => {
            const photos = state.workPhotos.filter((p) => p.assignmentId === asg.id);
            return (
              <ReShoesCard key={asg.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-sm font-extrabold">{asg.shoeCode}</span>
                      <StatusBadge label={asg.stageName} tone="warning" />
                    </div>
                    <div className="mt-1 text-xs font-semibold">
                      {asg.shoeSummary || asg.serviceName} • {asg.orderNumber}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Teknisi: <span className="font-bold">{asg.technicianName || '-'}</span> • Upah:{' '}
                      <span className="font-mono-num font-bold text-[var(--success)]">
                        {formatRupiah(asg.wageSnapshotRp)}
                      </span>
                    </div>
                  </div>
                </div>

                {asg.workNotes && (
                  <div className="rounded-xl bg-[var(--surface-secondary)] p-2.5 text-xs text-[var(--text-secondary)]">
                    <span className="font-bold text-[var(--text-primary)]">Catatan Teknisi: </span>
                    {asg.workNotes}
                  </div>
                )}

                {photos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {photos.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => setLightbox({ url: ph.imageDataUrl, caption: `${ph.photoType} • ${ph.shoeCode}` })}
                        className="relative aspect-square overflow-hidden rounded-xl border border-[var(--border-default)]"
                      >
                        <img src={ph.imageDataUrl} alt={ph.photoType} className="h-full w-full object-cover" />
                        <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white">
                          {ph.photoType}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--divider-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectTarget(asg);
                      setQcNotes('');
                      setRejectReason('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Inspeksi & Putuskan QC
                  </button>
                </div>
              </ReShoesCard>
            );
          })}
        </div>
      )}

      {/* Recent QC History */}
      {recentInspections.length > 0 && (
        <div className="space-y-3">
          <SectionHeader title="Riwayat Inspeksi QC Terbaru" />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentInspections.map((qc) => (
              <ReShoesCard key={qc.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-extrabold">{qc.shoeCode}</span>
                  <StatusBadge
                    label={qc.result === 'APPROVED' ? 'Disetujui' : 'Rework'}
                    tone={qc.result === 'APPROVED' ? 'success' : 'error'}
                  />
                </div>
                <div className="text-xs font-semibold">
                  {qc.stageName} • {qc.serviceName}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Teknisi: {qc.technicianName} • QC: {qc.inspectorName}
                </div>
                {(qc.rejectionReason || qc.notes) && (
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {qc.rejectionReason || qc.notes}
                  </div>
                )}
                <div className="text-[10px] text-[var(--text-muted)]">{formatDateTime(qc.createdAt)}</div>
              </ReShoesCard>
            ))}
          </div>
        </div>
      )}

      {/* QC Decision Modal */}
      <ModalDialog
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={`Inspeksi QC • ${inspectTarget?.shoeCode ?? ''}`}
        subtitle={inspectTarget ? `${inspectTarget.stageName} (${inspectTarget.serviceName}) oleh ${inspectTarget.technicianName}` : ''}
      >
        {inspectTarget && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold">Catatan Inspeksi QC (Opsional)</label>
              <textarea
                rows={2}
                value={qcNotes}
                onChange={(e) => setQcNotes(e.target.value)}
                placeholder="Contoh: Daya rekat sol rapi, finishing bersih."
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-2.5 text-xs outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--error)]">
                Alasan Penolakan / Instruksi Rework (Jika Ditolak)
              </label>
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Isi alasan spesifik bila hasil harus diperbaiki..."
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-2.5 text-xs outline-none focus:border-[var(--error)]"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--divider-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  void processQcInspection({
                    assignmentId: inspectTarget.id,
                    approved: false,
                    notes: qcNotes,
                    rejectionReason: rejectReason || 'Perlu perbaikan detail QC.',
                  });
                  setInspectTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--error)]/40 bg-[var(--error-bg)] px-4 py-2 text-xs font-bold text-[var(--error)]"
              >
                <XCircle className="h-4 w-4" />
                Tolak & Rework
              </button>
              <button
                type="button"
                onClick={() => {
                  void processQcInspection({
                    assignmentId: inspectTarget.id,
                    approved: true,
                    notes: qcNotes,
                  });
                  setInspectTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167942] px-4 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                Setujui & Terbitkan Upah
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      <FullScreenPhotoModal
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};

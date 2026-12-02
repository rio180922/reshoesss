import React, { useState } from 'react';
import { Edit3, Plus, Users } from 'lucide-react';
import {
  ModalDialog,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
} from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { SERVICE_CODE_LABELS, ServiceCode, Technician } from '../types/models';
import { formatRupiah, generateId } from '../utils/formatters';

export const TechniciansScreen: React.FC = () => {
  const { state, isManager, saveTechnician, showToast } = useReShoes();
  const [editingTech, setEditingTech] = useState<Technician | null>(null);

  const openNew = () => {
    setEditingTech({
      id: '',
      name: '',
      phone: '',
      roleTitle: 'TECHNICIAN',
      skills: ['DEEP_CLEAN', 'REGLUE'],
      active: true,
      maxActiveTasks: 3,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  const toggleSkill = (skill: ServiceCode) => {
    if (!editingTech) return;
    const has = editingTech.skills.includes(skill);
    setEditingTech({
      ...editingTech,
      skills: has ? editingTech.skills.filter((s) => s !== skill) : [...editingTech.skills, skill],
    });
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Tim Teknisi & Kapasitas Workshop"
        subtitle="Pantau beban tugas aktif, keahlian layanan, QC pass rate & total upah teknisi"
        action={
          isManager ? (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)]"
            >
              <Plus className="h-4 w-4" />
              Tambah Teknisi
            </button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {state.technicians.map((tech) => {
          const activeLoad = state.assignments.filter(
            (a) =>
              !a.archived &&
              a.technicianId === tech.id &&
              (a.status === 'CLAIMED' || a.status === 'IN_PROGRESS' || a.status === 'REWORK')
          ).length;
          const techQc = state.qcInspections.filter((q) => q.technicianId === tech.id);
          const passRate =
            techQc.length > 0
              ? `${Math.round((techQc.filter((q) => q.result === 'APPROVED').length / techQc.length) * 100)}%`
              : 'N/A';
          const totalEarnings = state.earnings
            .filter((e) => e.technicianId === tech.id)
            .reduce((sum, e) => sum + e.amountRp, 0);

          return (
            <ReShoesCard key={tech.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--primary)]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold">{tech.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{tech.phone || 'No. HP belum diisi'}</div>
                  </div>
                </div>
                <StatusBadge
                  label={tech.active ? 'Aktif' : 'Nonaktif'}
                  tone={tech.active ? 'success' : 'neutral'}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tech.skills.map((sk) => (
                  <StatusBadge key={sk} label={SERVICE_CODE_LABELS[sk]} tone="info" />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-secondary)] p-2.5 text-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Beban Aktif</span>
                  <div className="font-mono-num font-bold">
                    {activeLoad} / {tech.maxActiveTasks}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">QC Pass Rate</span>
                  <div className="font-mono-num font-bold">{passRate}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Total Upah</span>
                  <div className="font-mono-num font-bold text-[var(--success)]">
                    {formatRupiah(totalEarnings)}
                  </div>
                </div>
              </div>

              {isManager && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingTech({ ...tech })}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Profil & Skill
                  </button>
                </div>
              )}
            </ReShoesCard>
          );
        })}
      </div>

      <ModalDialog
        open={Boolean(editingTech)}
        onClose={() => setEditingTech(null)}
        title={editingTech?.id ? `Edit Teknisi • ${editingTech.name}` : 'Tambah Teknisi Baru'}
        maxWidthClass="max-w-md"
      >
        {editingTech && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingTech.name.trim()) {
                showToast('Nama teknisi wajib diisi.', 'warning');
                return;
              }
              saveTechnician({
                ...editingTech,
                id: editingTech.id || generateId('tech'),
              });
              setEditingTech(null);
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="mb-1 block font-bold">Nama Teknisi *</label>
              <input
                type="text"
                required
                value={editingTech.name}
                onChange={(e) => setEditingTech({ ...editingTech, name: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-bold">No. Telepon / WA</label>
                <input
                  type="text"
                  value={editingTech.phone ?? ''}
                  onChange={(e) => setEditingTech({ ...editingTech, phone: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Maks. Tugas Aktif</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={editingTech.maxActiveTasks}
                  onChange={(e) =>
                    setEditingTech({ ...editingTech, maxActiveTasks: Math.max(1, Number(e.target.value) || 3) })
                  }
                  className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-bold">Keahlian Layanan</label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SERVICE_CODE_LABELS) as ServiceCode[]).map((code) => {
                  const checked = editingTech.skills.includes(code);
                  return (
                    <label
                      key={code}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold ${
                        checked
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--text-inverted)]'
                          : 'border-[var(--border-default)] bg-[var(--surface-secondary)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSkill(code)}
                        className="hidden"
                      />
                      {SERVICE_CODE_LABELS[code]}
                    </label>
                  );
                })}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editingTech.active}
                onChange={(e) => setEditingTech({ ...editingTech, active: e.target.checked })}
              />
              Status Teknisi Aktif
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTech(null)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
              >
                Simpan Teknisi
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};

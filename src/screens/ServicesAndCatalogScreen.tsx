import React, { useMemo, useState } from 'react';
import { Edit3, Layers, Package, Plus, Trash2 } from 'lucide-react';
import {
  FilterChipRow,
  ModalDialog,
  ReShoesCard,
  SectionHeader,
  StatusBadge,
} from '../components/SharedComponents';
import { CATALOG_GROUP_NAMES } from '../data/masterData';
import { useReShoes } from '../store/ReShoesContext';
import {
  FINANCIAL_CATEGORIES,
  FINANCIAL_CATEGORY_LABELS,
  FinancialCategory,
  MasterServiceItem,
  SERVICE_CODE_LABELS,
  ServiceCode,
  ServiceStageConfig,
  ServiceTemplate,
} from '../types/models';
import { formatRupiah, sanitizeCode } from '../utils/formatters';

export const ServicesAndCatalogScreen: React.FC = () => {
  const { state, isManager, saveCatalogItem, deleteCatalogItem, saveServiceTemplate, showToast } = useReShoes();
  const [tab, setTab] = useState<'CATALOG' | 'TEMPLATES'>('CATALOG');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');

  // Catalog Modal
  const [editingItem, setEditingItem] = useState<MasterServiceItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  // Template Modal
  const [editingTpl, setEditingTpl] = useState<ServiceTemplate | null>(null);

  const filteredCatalog = useMemo(() => {
    if (groupFilter === 'ALL') return state.catalogItems;
    return state.catalogItems.filter((c) => c.groupName === groupFilter);
  }, [state.catalogItems, groupFilter]);

  const openNewCatalogModal = () => {
    setIsNewItem(true);
    setEditingItem({
      catalogCode: '',
      displayName: '',
      groupName: CATALOG_GROUP_NAMES[0],
      financialCategory: 'DEEP_CLEANING',
      workshopServiceCode: 'DEEP_CLEAN',
      defaultPosPriceRp: 75_000,
      defaultDirectMaterialCostRp: 15_000,
      isAddon: false,
      linkedInventoryItemId: null,
      inventoryUsageQty: 0,
      active: true,
      sortOrder: state.catalogItems.length + 1,
    });
  };

  const handleSaveCatalog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.displayName.trim()) {
      showToast('Nama layanan wajib diisi.', 'warning');
      return;
    }
    const code = isNewItem
      ? sanitizeCode(editingItem.catalogCode || editingItem.displayName, 'SVC')
      : editingItem.catalogCode;
    saveCatalogItem({
      ...editingItem,
      catalogCode: code,
      inventoryUsageQty: editingItem.linkedInventoryItemId ? Math.max(1, editingItem.inventoryUsageQty || 1) : 0,
    });
    setEditingItem(null);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTpl) return;
    saveServiceTemplate(editingTpl);
    setEditingTpl(null);
  };

  const updateStage = (idx: number, patch: Partial<ServiceStageConfig>) => {
    if (!editingTpl) return;
    setEditingTpl({
      ...editingTpl,
      stageConfigs: editingTpl.stageConfigs.map((st, i) => (i === idx ? { ...st, ...patch } : st)),
    });
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Master Layanan & Katalog POS"
        subtitle="Kelola 35+ item katalog POS (harga, HPP bahan, tautan stok) serta template alur kerja teknisi"
        action={
          isManager && tab === 'CATALOG' ? (
            <button
              type="button"
              onClick={openNewCatalogModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)]"
            >
              <Plus className="h-4 w-4" />
              Tambah Layanan POS
            </button>
          ) : null
        }
      />

      <FilterChipRow
        options={[
          { value: 'CATALOG' as const, label: 'Katalog Layanan POS', count: state.catalogItems.length },
          { value: 'TEMPLATES' as const, label: 'Template Alur Kerja & Upah', count: state.templates.length },
        ]}
        selected={tab}
        onSelect={setTab}
      />

      {tab === 'CATALOG' ? (
        <div className="space-y-4">
          <FilterChipRow
            options={[
              { value: 'ALL', label: 'Semua Grup', count: state.catalogItems.length },
              ...CATALOG_GROUP_NAMES.map((g) => ({
                value: g,
                label: g,
                count: state.catalogItems.filter((c) => c.groupName === g).length,
              })),
            ]}
            selected={groupFilter}
            onSelect={setGroupFilter}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((item) => {
              const marginRp = item.defaultPosPriceRp - item.defaultDirectMaterialCostRp;
              const marginPct =
                item.defaultPosPriceRp > 0 ? Math.round((marginRp / item.defaultPosPriceRp) * 100) : 0;
              const linkedInv = item.linkedInventoryItemId
                ? state.inventoryItems.find((i) => i.id === item.linkedInventoryItemId)
                : null;

              return (
                <ReShoesCard key={item.catalogCode} className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        {item.groupName}
                      </span>
                      <StatusBadge
                        label={item.active ? SERVICE_CODE_LABELS[item.workshopServiceCode] : 'Nonaktif'}
                        tone={item.active ? 'info' : 'neutral'}
                      />
                    </div>
                    <h3 className="mt-1 text-sm font-bold">{item.displayName}</h3>
                    <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {FINANCIAL_CATEGORY_LABELS[item.financialCategory].label}
                    </div>
                    {linkedInv && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--info-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--info)]">
                        <Package className="h-3 w-3" />
                        Auto-deduct: {linkedInv.name}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[var(--divider-subtle)] pt-3">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-[var(--text-muted)]">Harga POS</span>
                      <span className="font-mono-num text-sm font-extrabold">{formatRupiah(item.defaultPosPriceRp)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                      <span>HPP Bahan: {formatRupiah(item.defaultDirectMaterialCostRp)}</span>
                      <span className="font-mono-num font-bold text-[var(--success)]">Margin {marginPct}%</span>
                    </div>

                    {isManager && (
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewItem(false);
                            setEditingItem({ ...item });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-secondary)]"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCatalogItem(item.catalogCode)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--error)]/30 px-2.5 py-1 text-[11px] font-semibold text-[var(--error)] hover:bg-[var(--error-bg)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </ReShoesCard>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {state.templates.map((tpl) => {
            const totalTariff = tpl.stageConfigs.reduce((a, s) => a + s.tariffRp, 0);
            const totalMinutes = tpl.stageConfigs.reduce((a, s) => a + s.estimatedMinutes, 0);
            return (
              <ReShoesCard key={tpl.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[var(--primary)]" />
                      <h3 className="text-sm font-extrabold">{tpl.name}</h3>
                      <StatusBadge label={`v${tpl.version}`} tone="gold" />
                      <StatusBadge label={`${tpl.stageConfigs.length} Tahap`} tone="info" />
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{tpl.description}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <div className="font-mono-num font-extrabold text-[var(--success)]">
                        Total Upah: {formatRupiah(totalTariff)}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">Estimasi {totalMinutes} menit</div>
                    </div>
                    {isManager && (
                      <button
                        type="button"
                        onClick={() => setEditingTpl(JSON.parse(JSON.stringify(tpl)) as ServiceTemplate)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit Tahap
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {tpl.stageConfigs.map((st, idx) => (
                    <div
                      key={st.stageCode}
                      className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">
                          {idx + 1}. {st.name}
                        </span>
                        <span className="font-mono-num font-bold text-[var(--success)]">
                          {formatRupiah(st.tariffRp)}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--text-secondary)]">{st.description}</div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {st.requireQc && <StatusBadge label="Wajib QC" tone="warning" />}
                        {st.requirePhotoBefore && <StatusBadge label="Before" tone="neutral" />}
                        {st.requirePhotoProcess && <StatusBadge label="Proses" tone="neutral" />}
                        {st.requirePhotoAfter && <StatusBadge label="After" tone="neutral" />}
                      </div>
                    </div>
                  ))}
                </div>
              </ReShoesCard>
            );
          })}
        </div>
      )}

      {/* Edit/Create Catalog Item Modal */}
      <ModalDialog
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={isNewItem ? 'Tambah Item Layanan POS' : `Edit ${editingItem?.displayName ?? ''}`}
      >
        {editingItem && (
          <form onSubmit={handleSaveCatalog} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-bold">Nama Layanan *</label>
              <input
                type="text"
                required
                value={editingItem.displayName}
                onChange={(e) => setEditingItem({ ...editingItem, displayName: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-bold">Grup Katalog</label>
                <select
                  value={editingItem.groupName}
                  onChange={(e) => setEditingItem({ ...editingItem, groupName: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                >
                  {CATALOG_GROUP_NAMES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Workflow Teknisi</label>
                <select
                  value={editingItem.workshopServiceCode}
                  onChange={(e) => setEditingItem({ ...editingItem, workshopServiceCode: e.target.value as ServiceCode })}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                >
                  {(Object.keys(SERVICE_CODE_LABELS) as ServiceCode[]).map((sc) => (
                    <option key={sc} value={sc}>
                      {SERVICE_CODE_LABELS[sc]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Kategori P&L Akrual</label>
                <select
                  value={editingItem.financialCategory}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, financialCategory: e.target.value as FinancialCategory })
                  }
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                >
                  {FINANCIAL_CATEGORIES.map((fc) => (
                    <option key={fc} value={fc}>
                      {FINANCIAL_CATEGORY_LABELS[fc].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Tautan SKU Persediaan</label>
                <select
                  value={editingItem.linkedInventoryItemId ?? ''}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, linkedInventoryItemId: e.target.value || null })
                  }
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                >
                  <option value="">Tidak ada potong stok otomatis</option>
                  {state.inventoryItems.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.name} ({inv.currentStock} {inv.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Harga POS (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.defaultPosPriceRp}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, defaultPosPriceRp: Number(e.target.value) || 0 })
                  }
                  className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">HPP Bahan Langsung (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.defaultDirectMaterialCostRp}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, defaultDirectMaterialCostRp: Number(e.target.value) || 0 })
                  }
                  className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editingItem.active}
                onChange={(e) => setEditingItem({ ...editingItem, active: e.target.checked })}
              />
              Aktif di POS
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
              >
                Simpan Item
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Edit Template Stages Modal */}
      <ModalDialog
        open={Boolean(editingTpl)}
        onClose={() => setEditingTpl(null)}
        title={`Edit Tahap Template • ${editingTpl?.name ?? ''}`}
        maxWidthClass="max-w-2xl"
      >
        {editingTpl && (
          <form onSubmit={handleSaveTemplate} className="space-y-3 text-xs">
            {editingTpl.stageConfigs.map((st, idx) => (
              <div
                key={st.stageCode}
                className="space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-3"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold">Nama Tahap</label>
                    <input
                      type="text"
                      value={st.name}
                      onChange={(e) => updateStage(idx, { name: e.target.value })}
                      className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold">Tarif Upah (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={st.tariffRp}
                      onChange={(e) => updateStage(idx, { tariffRp: Number(e.target.value) || 0 })}
                      className="font-mono-num w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold">Estimasi (Menit)</label>
                    <input
                      type="number"
                      min={5}
                      value={st.estimatedMinutes}
                      onChange={(e) => updateStage(idx, { estimatedMinutes: Number(e.target.value) || 15 })}
                      className="font-mono-num w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={st.requireQc}
                      onChange={(e) => updateStage(idx, { requireQc: e.target.checked })}
                    />
                    Wajib QC
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={st.requirePhotoBefore}
                      onChange={(e) => updateStage(idx, { requirePhotoBefore: e.target.checked })}
                    />
                    Foto Before
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={st.requirePhotoProcess}
                      onChange={(e) => updateStage(idx, { requirePhotoProcess: e.target.checked })}
                    />
                    Foto Proses
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={st.requirePhotoAfter}
                      onChange={(e) => updateStage(idx, { requirePhotoAfter: e.target.checked })}
                    />
                    Foto After
                  </label>
                </div>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTpl(null)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
              >
                Simpan Template (Naikkan Versi)
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};

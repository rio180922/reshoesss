import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Edit3,
  MessageCircle,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  EmptyStateCard,
  FilterChipRow,
  FullScreenPhotoModal,
  ModalDialog,
  PrintableDocumentModal,
  ReShoesCard,
  SectionHeader,
  ShoeQrCodeModal,
  StatusBadge,
  getStatusToneAndLabel,
} from '../components/SharedComponents';
import { defaultCatalogForServiceCode } from '../data/masterData';
import { useReShoes } from '../store/ReShoesContext';
import {
  FINANCIAL_CATEGORY_LABELS,
  NewShoeInput,
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_SOURCE_LABELS,
  Order,
  OrderPhotoDocType,
  OrderSource,
  OrderStatus,
  SERVICE_CODE_LABELS,
  ServiceCode,
  Shoe,
} from '../types/models';
import {
  buildPlainTextReceipt,
  buildReceiptWhatsAppMessage,
  buildWaMeUrl,
  compressImageFileToDataUrl,
  formatDate,
  formatDateTime,
  formatRupiah,
  normalizePhoneNumber,
  resolveInventoryItemIdForShoe,
} from '../utils/formatters';

interface DraftPhoto {
  id: string;
  dataUrl: string;
  sizeBytes: number;
  docType: OrderPhotoDocType;
  caption: string;
  targetShoeIndex: number;
}

export const OrdersScreen: React.FC = () => {
  const {
    state,
    activeMember,
    isManager,
    createOrderWithShoes,
    recordOrderPosPayment,
    updateShoeFinancials,
    addPhotosToOrder,
    deleteOrder,
    recordWhatsAppLog,
    showToast,
  } = useReShoes();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  // Create order form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [deadlineHours, setDeadlineHours] = useState(48);
  const [expressFeeRp, setExpressFeeRp] = useState(0);
  const [deliveryFeeRp, setDeliveryFeeRp] = useState(0);
  const [discountRp, setDiscountRp] = useState(0);
  const [amountPaidRp, setAmountPaidRp] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [orderSource, setOrderSource] = useState<OrderSource>('POS_COUNTER');
  const [draftShoes, setDraftShoes] = useState<NewShoeInput[]>(() => {
    const def = defaultCatalogForServiceCode('DEEP_CLEAN');
    return [
      {
        brand: '',
        model: '',
        color: '',
        material: '',
        serviceCode: def.workshopServiceCode,
        initialConditionNotes: '',
        serviceCatalogCode: def.catalogCode,
        catalogDisplayName: def.displayName,
        financialCategory: def.financialCategory,
        posPriceRp: def.defaultPosPriceRp,
        directMaterialCostRp: def.defaultDirectMaterialCostRp,
        linkedInventoryItemId: def.linkedInventoryItemId ?? null,
        inventoryUsageQty: def.inventoryUsageQty,
      },
    ];
  });
  const [draftPhotos, setDraftPhotos] = useState<DraftPhoto[]>([]);

  // Detail & Action Modals
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentMethodInput, setPaymentMethodInput] = useState('QRIS');
  const [editShoeTarget, setEditShoeTarget] = useState<Shoe | null>(null);
  const [editShoePrice, setEditShoePrice] = useState('');
  const [editShoeCost, setEditShoeCost] = useState('');
  const [qrShoe, setQrShoe] = useState<Shoe | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [receiptShoesOverride, setReceiptShoesOverride] = useState<Shoe[] | null>(null);
  const [waDraftBody, setWaDraftBody] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; caption?: string } | null>(null);

  const visibleOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (o.archived) return false;
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.customerPhone ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.orders, search, statusFilter]);

  const subtotalDraft = draftShoes.reduce((a, s) => a + Math.max(0, s.posPriceRp), 0);
  const totalBillDraft = Math.max(0, subtotalDraft + expressFeeRp + deliveryFeeRp - discountRp);

  const resetCreateForm = () => {
    const def = defaultCatalogForServiceCode('DEEP_CLEAN');
    setCustomerName('');
    setCustomerPhone('');
    setOrderNotes('');
    setDeadlineHours(48);
    setExpressFeeRp(0);
    setDeliveryFeeRp(0);
    setDiscountRp(0);
    setAmountPaidRp(0);
    setPaymentMethod('QRIS');
    setOrderSource('POS_COUNTER');
    setDraftShoes([
      {
        brand: '',
        model: '',
        color: '',
        material: '',
        serviceCode: def.workshopServiceCode,
        initialConditionNotes: '',
        serviceCatalogCode: def.catalogCode,
        catalogDisplayName: def.displayName,
        financialCategory: def.financialCategory,
        posPriceRp: def.defaultPosPriceRp,
        directMaterialCostRp: def.defaultDirectMaterialCostRp,
        linkedInventoryItemId: def.linkedInventoryItemId ?? null,
        inventoryUsageQty: def.inventoryUsageQty,
      },
    ]);
    setDraftPhotos([]);
  };

  const addDraftShoe = () => {
    const def = defaultCatalogForServiceCode('REGLUE');
    setDraftShoes((prev) => [
      ...prev,
      {
        brand: '',
        model: '',
        color: '',
        material: '',
        serviceCode: def.workshopServiceCode,
        initialConditionNotes: '',
        serviceCatalogCode: def.catalogCode,
        catalogDisplayName: def.displayName,
        financialCategory: def.financialCategory,
        posPriceRp: def.defaultPosPriceRp,
        directMaterialCostRp: def.defaultDirectMaterialCostRp,
        linkedInventoryItemId: def.linkedInventoryItemId ?? null,
        inventoryUsageQty: def.inventoryUsageQty,
      },
    ]);
  };

  const selectCatalogForShoe = (idx: number, catalogCode: string) => {
    const item = state.catalogItems.find((c) => c.catalogCode === catalogCode);
    if (!item) return;
    setDraftShoes((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...s,
              serviceCatalogCode: item.catalogCode,
              catalogDisplayName: item.displayName,
              serviceCode: item.workshopServiceCode,
              financialCategory: item.financialCategory,
              posPriceRp: item.defaultPosPriceRp,
              directMaterialCostRp: item.defaultDirectMaterialCostRp,
              linkedInventoryItemId: item.linkedInventoryItemId ?? null,
              inventoryUsageQty: item.inventoryUsageQty || (item.linkedInventoryItemId ? 1 : 0),
            }
          : s
      )
    );
  };

  const handleDraftPhotoUpload = async (file: File, shoeIndex: number) => {
    try {
      const { dataUrl, sizeBytes } = await compressImageFileToDataUrl(file);
      setDraftPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}_${Math.random()}`,
          dataUrl,
          sizeBytes,
          docType: 'INITIAL_CONDITION',
          caption: `Kondisi Awal Sepatu #${shoeIndex + 1}`,
          targetShoeIndex: shoeIndex,
        },
      ]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membaca foto.', 'error');
    }
  };

  const openReceiptModal = (order: Order, overrideShoes?: Shoe[]) => {
    const orderShoes = overrideShoes ?? state.shoes.filter((s) => s.orderId === order.id);
    setReceiptShoesOverride(overrideShoes ?? null);
    const tpl = state.whatsappTemplates.find((t) => t.templateKey === 'RECEIPT_POS');
    setWaDraftBody(buildReceiptWhatsAppMessage(order, orderShoes, tpl));
    setReceiptOrder(order);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftShoes.some((s) => !s.brand.trim())) {
      showToast('Merk setiap pasang sepatu wajib diisi.', 'warning');
      return;
    }
    const res = await createOrderWithShoes({
      customerName,
      customerPhone,
      notes: orderNotes,
      deadlineHours,
      shoes: draftShoes,
      billing: {
        expressFeeRp,
        deliveryFeeRp,
        discountRp,
        amountPaidRp,
        paymentMethod,
        orderSource,
      },
      initialPhotos: draftPhotos.map((p, idx) => ({
        dataUrl: p.dataUrl,
        sizeBytes: p.sizeBytes,
        docType: p.docType,
        caption: p.caption,
        targetShoeIndex: p.targetShoeIndex,
        isPrimary: idx === 0,
      })),
    });
    if (!res.ok) {
      showToast(res.error || 'Gagal membuat order.', 'error');
      return;
    }
    setCreateOpen(false);
    resetCreateForm();
    if (res.order) {
      openReceiptModal(res.order, res.shoes);
    }
  };

  if (!isManager) {
    return (
      <EmptyStateCard
        icon={<ShoppingBag className="h-6 w-6" />}
        title="Akses Khusus Admin / Owner"
        subtitle="Pembuatan order POS dan manajemen tagihan dikelola oleh Admin atau Owner."
      />
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Order & Point of Sale (POS)"
        subtitle="Buat transaksi multi-sepatu, potong stok otomatis, cetak kwitansi thermal & kirim WhatsApp"
        action={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)] hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            Order Baru POS
          </button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor order, nama pelanggan, HP..."
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[var(--primary)]"
          />
        </div>
        <FilterChipRow
          options={[
            { value: 'ALL' as const, label: 'Semua', count: state.orders.filter((o) => !o.archived).length },
            { value: 'OPEN' as const, label: 'Baru Masuk' },
            { value: 'IN_PROGRESS' as const, label: 'Diproses' },
            { value: 'COMPLETED' as const, label: 'Selesai' },
          ]}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />
      </div>

      {visibleOrders.length === 0 ? (
        <EmptyStateCard
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Belum Ada Order Aktif"
          subtitle="Klik Order Baru POS untuk mencatat sepatu masuk, memilih katalog layanan, dan menerbitkan kwitansi."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)]"
            >
              <Plus className="h-4 w-4" />
              Buat Order Pertama
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const orderShoes = state.shoes.filter((s) => s.orderId === order.id);
            const photos = state.orderPhotos.filter((p) => p.orderId === order.id);
            const stBadge = getStatusToneAndLabel(order.status);
            const payBadge = getStatusToneAndLabel(order.paymentStatus);
            const remaining = Math.max(0, order.totalBillRp - order.amountPaidRp);

            return (
              <ReShoesCard key={order.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-base font-extrabold">{order.orderNumber}</span>
                      <StatusBadge label={stBadge.label} tone={stBadge.tone} />
                      <StatusBadge label={payBadge.label} tone={payBadge.tone} />
                      <StatusBadge label={ORDER_SOURCE_LABELS[order.orderSource]} tone="neutral" />
                    </div>
                    <div className="mt-1 text-xs font-bold text-[var(--text-primary)]">
                      {order.customerName} {order.customerPhone ? `• ${order.customerPhone}` : ''}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Masuk: {formatDateTime(order.createdAt)} • Est. Jadi: {formatDate(order.deadlineMillis)}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono-num text-base font-extrabold">{formatRupiah(order.totalBillRp)}</div>
                    <div className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                      Dibayar: {formatRupiah(order.amountPaidRp)}
                      {remaining > 0 && (
                        <span className="ml-1 font-bold text-[var(--error)]">
                          (Sisa {formatRupiah(remaining)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Shoes Table/List */}
                <div className="space-y-2 rounded-xl bg-[var(--surface-secondary)] p-3">
                  {orderShoes.map((shoe) => {
                    const sBadge = getStatusToneAndLabel(shoe.status);
                    return (
                      <div
                        key={shoe.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2.5 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num font-extrabold">{shoe.shoeCode}</span>
                            <StatusBadge label={sBadge.label} tone={sBadge.tone} />
                            <span className="text-[11px] text-[var(--text-muted)]">
                              Tahap {shoe.currentStageIndex}/{shoe.totalStages}
                            </span>
                          </div>
                          <div className="mt-0.5 font-semibold">
                            {shoe.brand} {shoe.model} • {shoe.serviceName}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {FINANCIAL_CATEGORY_LABELS[shoe.financialCategory].shortLabel} • Harga:{' '}
                            <span className="font-mono-num font-bold text-[var(--text-primary)]">
                              {formatRupiah(shoe.posPriceRp)}
                            </span>{' '}
                            • HPP Bahan:{' '}
                            <span className="font-mono-num">{formatRupiah(shoe.directMaterialCostRp)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQrShoe(shoe)}
                            className="rounded-lg border border-[var(--border-default)] p-1.5 hover:bg-[var(--surface-secondary)]"
                            title="QR Tag Sepatu"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditShoeTarget(shoe);
                              setEditShoePrice(String(shoe.posPriceRp));
                              setEditShoeCost(String(shoe.directMaterialCostRp));
                            }}
                            className="rounded-lg border border-[var(--border-default)] p-1.5 hover:bg-[var(--surface-secondary)]"
                            title="Edit Harga & HPP Bahan"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Order Photos Strip */}
                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {photos.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => setLightbox({ url: ph.imageDataUrl, caption: `${order.orderNumber} • ${ph.caption ?? ''}` })}
                        className="h-14 w-14 overflow-hidden rounded-xl border border-[var(--border-default)]"
                      >
                        <img src={ph.imageDataUrl} alt="Order" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Order Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider-subtle)] pt-3">
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]">
                      <Camera className="h-3.5 w-3.5" />
                      <span>Tambah Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const { dataUrl, sizeBytes } = await compressImageFileToDataUrl(file);
                          await addPhotosToOrder(order.id, [
                            { dataUrl, sizeBytes, docType: 'INITIAL_CONDITION', caption: 'Dokumentasi Tambahan' },
                          ]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => openReceiptModal(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-secondary)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Kwitansi & WA
                    </button>
                    {remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalOrder(order);
                          setPaymentAmountInput(String(remaining));
                          setPaymentMethodInput(order.paymentMethod || 'QRIS');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#167942] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Catat Pelunasan
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(order)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--error)]/30 px-2.5 py-1.5 text-xs font-semibold text-[var(--error)] hover:bg-[var(--error-bg)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              </ReShoesCard>
            );
          })}
        </div>
      )}

      {/* Create POS Order Modal */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Input Order Baru (POS Workshop)"
        subtitle="Pilih layanan dari master katalog; item Custom Sole/Kulit akan memotong stok persediaan otomatis"
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">Nama Pelanggan *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Raka Pratama"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">No. WhatsApp Pelanggan</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Sumber Order</label>
              <select
                value={orderSource}
                onChange={(e) => setOrderSource(e.target.value as OrderSource)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none"
              >
                {(Object.keys(ORDER_SOURCE_LABELS) as OrderSource[]).map((src) => (
                  <option key={src} value={src}>
                    {ORDER_SOURCE_LABELS[src]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Estimasi Selesai (Jam)</label>
              <input
                type="number"
                min={4}
                max={720}
                value={deadlineHours}
                onChange={(e) => setDeadlineHours(Number(e.target.value) || 48)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none"
              />
            </div>
          </div>

          {/* Shoes List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                Daftar Sepatu ({draftShoes.length} Pasang)
              </span>
              <button
                type="button"
                onClick={addDraftShoe}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] px-3 py-1 text-xs font-bold hover:bg-[var(--surface-secondary)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Sepatu
              </button>
            </div>

            {draftShoes.map((shoe, idx) => {
              const linkedInvId = resolveInventoryItemIdForShoe(shoe, state.catalogItems);
              const invItem = linkedInvId ? state.inventoryItems.find((i) => i.id === linkedInvId) : null;
              return (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Sepatu #{idx + 1}</span>
                    {draftShoes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDraftShoes((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-semibold text-[var(--error)]"
                      >
                        Hapus
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold">Layanan Katalog POS</label>
                      <select
                        value={shoe.serviceCatalogCode}
                        onChange={(e) => selectCatalogForShoe(idx, e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs outline-none"
                      >
                        {state.catalogItems
                          .filter((c) => c.active)
                          .map((item) => (
                            <option key={item.catalogCode} value={item.catalogCode}>
                              [{item.groupName}] {item.displayName} — {formatRupiah(item.defaultPosPriceRp)}
                            </option>
                          ))}
                      </select>
                      {invItem && (
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--info)]">
                          <Package className="h-3.5 w-3.5" />
                          <span>
                            Potong otomatis stok: {invItem.name} (Stok saat ini: {invItem.currentStock} {invItem.unit})
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Merk Sepatu *</label>
                      <input
                        type="text"
                        required
                        value={shoe.brand}
                        onChange={(e) =>
                          setDraftShoes((prev) => prev.map((s, i) => (i === idx ? { ...s, brand: e.target.value } : s)))
                        }
                        placeholder="Nike / Adidas / NB"
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Model / Seri</label>
                      <input
                        type="text"
                        value={shoe.model}
                        onChange={(e) =>
                          setDraftShoes((prev) => prev.map((s, i) => (i === idx ? { ...s, model: e.target.value } : s)))
                        }
                        placeholder="Air Force 1 / Samba"
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Warna & Material</label>
                      <input
                        type="text"
                        value={shoe.color}
                        onChange={(e) =>
                          setDraftShoes((prev) => prev.map((s, i) => (i === idx ? { ...s, color: e.target.value } : s)))
                        }
                        placeholder="Putih / Mesh & Suede"
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Workflow Teknisi</label>
                      <select
                        value={shoe.serviceCode}
                        onChange={(e) =>
                          setDraftShoes((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, serviceCode: e.target.value as ServiceCode } : s))
                          )
                        }
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      >
                        {(Object.keys(SERVICE_CODE_LABELS) as ServiceCode[]).map((sc) => (
                          <option key={sc} value={sc}>
                            {SERVICE_CODE_LABELS[sc]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Harga POS (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={shoe.posPriceRp}
                        onChange={(e) =>
                          setDraftShoes((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, posPriceRp: Number(e.target.value) || 0 } : s))
                          )
                        }
                        className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">HPP Bahan Langsung (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={shoe.directMaterialCostRp}
                        onChange={(e) =>
                          setDraftShoes((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, directMaterialCostRp: Number(e.target.value) || 0 } : s
                            )
                          )
                        }
                        className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold">
                      <Camera className="h-3.5 w-3.5" />
                      <span>Foto Kondisi Awal</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleDraftPhotoUpload(file, idx);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {draftPhotos.filter((p) => p.targetShoeIndex === idx).length} foto terlampir
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Billing POS */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-default)] p-3.5 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold">Express Fee (Rp)</label>
              <input
                type="number"
                min={0}
                value={expressFeeRp}
                onChange={(e) => setExpressFeeRp(Number(e.target.value) || 0)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold">Antar-Jemput (Rp)</label>
              <input
                type="number"
                min={0}
                value={deliveryFeeRp}
                onChange={(e) => setDeliveryFeeRp(Number(e.target.value) || 0)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold">Diskon (Rp)</label>
              <input
                type="number"
                min={0}
                value={discountRp}
                onChange={(e) => setDiscountRp(Number(e.target.value) || 0)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold">Metode Bayar</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs"
              >
                <option value="QRIS">QRIS</option>
                <option value="Tunai">Tunai</option>
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Debit / EDC">Debit / EDC</option>
              </select>
            </div>

            <div className="col-span-2 flex flex-col justify-center sm:col-span-2">
              <span className="text-[11px] text-[var(--text-muted)]">Total Tagihan POS</span>
              <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                {formatRupiah(totalBillDraft)}
              </span>
            </div>

            <div className="col-span-2 sm:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-bold">Dibayar Sekarang (DP / Lunas)</label>
                <button
                  type="button"
                  onClick={() => setAmountPaidRp(totalBillDraft)}
                  className="text-[11px] font-bold text-[var(--primary)] hover:underline"
                >
                  Set Lunas
                </button>
              </div>
              <input
                type="number"
                min={0}
                value={amountPaidRp}
                onChange={(e) => setAmountPaidRp(Number(e.target.value) || 0)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-bold"
              />
            </div>
          </div>

          <input
            type="text"
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            placeholder="Catatan umum order (opsional)..."
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs outline-none"
          />

          <div className="flex justify-end gap-2 border-t border-[var(--divider-subtle)] pt-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-bold text-[var(--text-inverted)]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Simpan Order & Buat Tiket
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* POS Payment Modal */}
      <ModalDialog
        open={Boolean(paymentModalOrder)}
        onClose={() => setPaymentModalOrder(null)}
        title={`Catat Pembayaran • ${paymentModalOrder?.orderNumber ?? ''}`}
        maxWidthClass="max-w-sm"
      >
        {paymentModalOrder && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-secondary)] p-3 text-xs">
              <div className="flex justify-between">
                <span>Total Tagihan</span>
                <span className="font-mono-num font-bold">{formatRupiah(paymentModalOrder.totalBillRp)}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Sudah Dibayar</span>
                <span className="font-mono-num">{formatRupiah(paymentModalOrder.amountPaidRp)}</span>
              </div>
              <div className="mt-1 flex justify-between font-bold text-[var(--error)]">
                <span>Sisa Tagihan</span>
                <span className="font-mono-num">
                  {formatRupiah(Math.max(0, paymentModalOrder.totalBillRp - paymentModalOrder.amountPaidRp))}
                </span>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Nominal Pembayaran (Rp)</label>
              <input
                type="number"
                value={paymentAmountInput}
                onChange={(e) => setPaymentAmountInput(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Metode</label>
              <select
                value={paymentMethodInput}
                onChange={(e) => setPaymentMethodInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              >
                <option value="QRIS">QRIS</option>
                <option value="Tunai">Tunai</option>
                <option value="Transfer Bank">Transfer Bank</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                void recordOrderPosPayment(paymentModalOrder.id, Number(paymentAmountInput) || 0, paymentMethodInput);
                setPaymentModalOrder(null);
              }}
              className="w-full rounded-xl bg-[#167942] py-2.5 text-xs font-bold text-white"
            >
              Simpan Pembayaran
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Edit Shoe Price & Cost Modal */}
      <ModalDialog
        open={Boolean(editShoeTarget)}
        onClose={() => setEditShoeTarget(null)}
        title={`Edit Harga & HPP • ${editShoeTarget?.shoeCode ?? ''}`}
        maxWidthClass="max-w-sm"
      >
        {editShoeTarget && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold">Harga Layanan POS (Rp)</label>
              <input
                type="number"
                value={editShoePrice}
                onChange={(e) => setEditShoePrice(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Biaya Bahan Langsung / HPP (Rp)</label>
              <input
                type="number"
                value={editShoeCost}
                onChange={(e) => setEditShoeCost(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                void updateShoeFinancials(editShoeTarget.id, Number(editShoePrice) || 0, Number(editShoeCost) || 0);
                setEditShoeTarget(null);
              }}
              className="w-full rounded-xl bg-[var(--primary)] py-2.5 text-xs font-bold text-[var(--text-inverted)]"
            >
              Simpan Perubahan
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Thermal Receipt & WhatsApp Modal */}
      <PrintableDocumentModal
        open={Boolean(receiptOrder)}
        onClose={() => {
          setReceiptOrder(null);
          setReceiptShoesOverride(null);
        }}
        title={`Kwitansi POS & WhatsApp • ${receiptOrder?.orderNumber ?? ''}`}
      >
        {receiptOrder && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Thermal Paper Preview */}
            <div className="mx-auto w-full max-w-[320px] rounded-xl border border-slate-300 bg-white p-4 font-mono text-[11px] text-slate-900 shadow-xs">
              {state.printerSettings.showLogo && (
                <div className="mb-2 flex justify-center">
                  <img
                    src="/images/reshoes-receipt-silhouette.png"
                    alt="ReShoes"
                    className="h-12 object-contain"
                  />
                </div>
              )}
              <pre className="whitespace-pre-wrap break-words leading-relaxed">
                {buildPlainTextReceipt(
                  receiptOrder,
                  receiptShoesOverride ?? state.shoes.filter((s) => s.orderId === receiptOrder.id),
                  state.printerSettings,
                  activeMember?.displayName ?? 'Kasir'
                )}
              </pre>
            </div>

            {/* WhatsApp Handoff Panel */}
            <div className="no-print space-y-3">
              <div className="text-xs font-bold text-slate-800">
                Pesan Kwitansi WhatsApp ({ORDER_PAYMENT_STATUS_LABELS[receiptOrder.paymentStatus]})
              </div>
              <textarea
                rows={11}
                value={waDraftBody}
                onChange={(e) => setWaDraftBody(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(waDraftBody);
                    showToast('Kwitansi WA disalin ke clipboard.', 'info');
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Salin Teks
                </button>
                {(() => {
                  const norm = normalizePhoneNumber(receiptOrder.customerPhone);
                  if (!norm) {
                    return (
                      <span className="text-xs font-semibold text-red-600">
                        Nomor HP pelanggan belum diisi / tidak valid.
                      </span>
                    );
                  }
                  return (
                    <a
                      href={buildWaMeUrl(norm, waDraftBody)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        recordWhatsAppLog({
                          eventKey: `${receiptOrder.id}_RECEIPT_POS`,
                          orderId: receiptOrder.id,
                          orderNumber: receiptOrder.orderNumber,
                          templateKey: 'RECEIPT_POS',
                          recipientPhone: norm,
                          messageBody: waDraftBody,
                          status: 'OPENED_IN_WHATSAPP',
                          isResend: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#167942] px-4 py-2 text-xs font-bold text-white"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Kirim ke WhatsApp
                    </a>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </PrintableDocumentModal>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Hapus Order ${deleteTarget?.orderNumber ?? ''}?`}
        maxWidthClass="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Order milik <span className="font-bold">{deleteTarget.customerName}</span> beserta seluruh daftar sepatu dan tahapan kerjanya akan dihapus.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[var(--border-default)] px-3.5 py-2 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  void deleteOrder(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-[var(--error)] px-4 py-2 text-xs font-bold text-white"
              >
                Ya, Hapus Order
              </button>
            </div>
          </div>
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

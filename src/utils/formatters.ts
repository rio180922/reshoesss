import {
  DEFAULT_INVENTORY_ITEMS,
  INV_CUSTOM_KULIT_DOMBA,
  INV_CUSTOM_KULIT_SAPI,
  INV_CUSTOM_SOLE_AMPLIFOAM,
  INV_CUSTOM_SOLE_CLOUDFOAM,
  INV_CUSTOM_SOLE_DREAMSTRIKE,
  INV_CUSTOM_SOLE_LOKAL,
  INV_CUSTOM_SOLE_MUCKBOOTS,
  INV_CUSTOM_SOLE_ORTUSEIGHT,
  INV_CUSTOM_SOLE_VIBRAM,
  INV_CUSTOM_TAPAK,
} from '../data/masterData';
import {
  MasterServiceItem,
  NewShoeInput,
  ORDER_PAYMENT_STATUS_LABELS,
  Order,
  PrinterReceiptSettings,
  Shoe,
  WhatsAppTemplate,
  WhatsAppTemplateKey,
} from '../types/models';

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const SHORT_MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const SHORT_DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(safe));
  return safe < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatCompactRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  return formatRupiah(safe);
}

export function formatDate(millis: number): string {
  if (!millis) return '-';
  const d = new Date(millis);
  const day = String(d.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS_ID[d.getMonth()] ?? 'Jan';
  return `${day} ${mon} ${d.getFullYear()}`;
}

export function formatShortDate(millis: number): string {
  if (!millis) return '-';
  const d = new Date(millis);
  const day = String(d.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS_ID[d.getMonth()] ?? 'Jan';
  return `${day} ${mon}`;
}

export function getShortDayNameId(millis: number): string {
  return SHORT_DAYS_ID[new Date(millis).getDay()] ?? 'Sen';
}

export function formatDateTime(millis: number): string {
  if (!millis) return '-';
  const d = new Date(millis);
  const day = String(d.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS_ID[d.getMonth()] ?? 'Jan';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${d.getFullYear()}, ${hh}:${mm}`;
}

export function formatDateInput(millis: number): string {
  const d = new Date(millis);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateInput(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return Date.now();
  return new Date(y, m - 1, d, 12, 0, 0, 0).getTime();
}

export function currentPeriodMonth(millis = Date.now()): string {
  const d = new Date(millis);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function recentPeriodMonths(count = 6): string[] {
  const now = new Date();
  const res: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    res.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return res;
}

export function formatPeriodMonthLabel(periodMonth: string): string {
  const [yStr, mStr] = periodMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return periodMonth;
  return `${MONTH_NAMES_ID[m - 1]} ${y}`;
}

export function formatMonthYear(millis: number): string {
  const d = new Date(millis);
  return `${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeCode(raw: string, prefix: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned ? `${prefix}_${cleaned}` : `${prefix}_${Date.now() % 100000}`;
}

export function resolveInventoryItemIdForShoe(
  shoe: Pick<NewShoeInput, 'linkedInventoryItemId' | 'serviceCatalogCode' | 'catalogDisplayName'>,
  catalogItems: MasterServiceItem[]
): string | null {
  if (shoe.linkedInventoryItemId) return shoe.linkedInventoryItemId;
  const fromCatalog = catalogItems.find((c) => c.catalogCode === shoe.serviceCatalogCode)?.linkedInventoryItemId;
  if (fromCatalog) return fromCatalog;

  const normalized = `${shoe.serviceCatalogCode} ${shoe.catalogDisplayName}`.toLowerCase();
  if (normalized.includes('muckboots')) return INV_CUSTOM_SOLE_MUCKBOOTS;
  if (normalized.includes('vibram')) return INV_CUSTOM_SOLE_VIBRAM;
  if (normalized.includes('dreamstrike')) return INV_CUSTOM_SOLE_DREAMSTRIKE;
  if (normalized.includes('amplifoam')) return INV_CUSTOM_SOLE_AMPLIFOAM;
  if (normalized.includes('ortuseight')) return INV_CUSTOM_SOLE_ORTUSEIGHT;
  if (normalized.includes('cloudfoam')) return INV_CUSTOM_SOLE_CLOUDFOAM;
  if (normalized.includes('custom sole') && normalized.includes('lokal')) return INV_CUSTOM_SOLE_LOKAL;
  if (normalized.includes('custom tapak')) return INV_CUSTOM_TAPAK;
  if (normalized.includes('kulit') && normalized.includes('sapi')) return INV_CUSTOM_KULIT_SAPI;
  if (normalized.includes('kulit') && normalized.includes('domba')) return INV_CUSTOM_KULIT_DOMBA;
  return null;
}

export function findDefaultInventoryName(itemId: string): string | null {
  return DEFAULT_INVENTORY_ITEMS.find((i) => i.id === itemId)?.name ?? null;
}

export function normalizePhoneNumber(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D+/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `62${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function buildWaMeUrl(normalizedPhone: string, message: string): string {
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function mapStageToWhatsAppTemplateKey(
  stageCode: string,
  stageName: string,
  isFinalApproved = false
): WhatsAppTemplateKey {
  if (isFinalApproved) return 'READY_FOR_PICKUP';
  const key = `${stageCode}_${stageName}`.toUpperCase();
  if (key.includes('IDENTIF') || key.includes('INSPEK_AWAL') || key.includes('PERIKSA_AWAL')) return 'IDENTIFY';
  if (
    key.includes('PREP') ||
    key.includes('BONGKAR') ||
    key.includes('CLEAN') ||
    key.includes('CUCI') ||
    key.includes('SIAP') ||
    key.includes('STRIP') ||
    key.includes('MASK')
  ) {
    return 'PREPARE';
  }
  if (
    key.includes('TREAT') ||
    key.includes('PRIMER') ||
    key.includes('DEOX') ||
    key.includes('WHITEN') ||
    key.includes('CAT') ||
    key.includes('BASE')
  ) {
    return 'TREAT';
  }
  if (key.includes('BOND') || key.includes('LEM') || key.includes('GLUE') || key.includes('PASANG') || key.includes('SWAP')) {
    return 'BOND';
  }
  if (key.includes('PRESS') || key.includes('JEPIT')) return 'PRESS';
  if (key.includes('CURE') || key.includes('KERING') || key.includes('UV') || key.includes('DRY')) return 'CURE';
  if (key.includes('QC') || key.includes('FINISH') || key.includes('FINAL') || key.includes('INSPECT')) return 'INSPECT';
  return 'PREPARE';
}

export function renderWaTemplate(templateBody: string, vars: Record<string, string>): string {
  let result = templateBody;
  for (const [k, v] of Object.entries(vars)) {
    result = result.split(`{{${k}}}`).join(v);
  }
  return result.trim();
}

export function buildReceiptWhatsAppMessage(
  order: Order,
  shoes: Shoe[],
  template?: WhatsAppTemplate
): string {
  const serviceSummary = shoes.length === 0
    ? '-'
    : shoes
        .map((s) => {
          const modelPart = s.model ? ` ${s.model}` : '';
          return `• ${s.shoeCode} (${s.brand}${modelPart}) - ${s.serviceName}: ${formatRupiah(s.posPriceRp)}`;
        })
        .join('\n');

  const body = template?.body ?? `Halo {{nama_pelanggan}},\n\nNo. Order: {{nomor_order}}\nTanggal: {{tanggal_order}}\nTotal: {{total_transaksi}}\nStatus Pembayaran: {{status_pembayaran}}\n\nDetail layanan:\n{{daftar_layanan}}`;

  return renderWaTemplate(body, {
    nama_pelanggan: order.customerName || 'Pelanggan',
    nomor_order: order.orderNumber,
    tanggal_order: formatDateTime(order.createdAt),
    total_transaksi: formatRupiah(order.totalBillRp),
    status_pembayaran: ORDER_PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus,
    daftar_layanan: serviceSummary,
  });
}

export function buildStageWhatsAppMessage(
  order: Order,
  shoe: Shoe,
  stageName: string,
  template: WhatsAppTemplate
): string {
  const shoeName = `${shoe.shoeCode} (${shoe.brand}${shoe.model ? ` ${shoe.model}` : ''})`.trim();
  return renderWaTemplate(template.body, {
    nama_pelanggan: order.customerName || shoe.customerName || 'Pelanggan',
    nomor_order: order.orderNumber,
    tanggal_order: formatDateTime(order.createdAt),
    total_transaksi: formatRupiah(order.totalBillRp),
    status_pembayaran: ORDER_PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus,
    daftar_layanan: `${shoe.serviceName} - ${formatRupiah(shoe.posPriceRp)}`,
    nama_sepatu: shoeName,
    nama_layanan: shoe.serviceName,
    nama_tahap: stageName,
  });
}

export function buildPlainTextReceipt(
  order: Order,
  shoes: Shoe[],
  settings: PrinterReceiptSettings,
  cashierName: string
): string {
  const maxWidth = settings.paperWidthMm >= 80 ? 46 : 32;
  const divider = '-'.repeat(maxWidth);
  const lines: string[] = [];

  const centerText = (txt: string) => {
    const t = txt.trim().slice(0, maxWidth);
    const pad = Math.max(0, Math.floor((maxWidth - t.length) / 2));
    return ' '.repeat(pad) + t;
  };

  lines.push(centerText(settings.businessName.toUpperCase()));
  if (settings.tagline) lines.push(centerText(settings.tagline));
  if (settings.addressContact) lines.push(centerText(settings.addressContact));
  lines.push(divider);
  lines.push(centerText(settings.receiptTitle));
  lines.push(divider);
  lines.push(`No. Order : ${order.orderNumber}`);
  lines.push(`Tanggal   : ${formatDateTime(order.createdAt)}`);
  lines.push(`Pelanggan : ${order.customerName}`);
  if (settings.showCustomerPhone && order.customerPhone) {
    lines.push(`Telepon   : ${order.customerPhone}`);
  }
  if (settings.showCashierName) {
    lines.push(`Kasir/Adm : ${cashierName}`);
  }
  if (settings.showDeadlineEstimate && order.deadlineMillis > 0) {
    lines.push(`Est. Jadi : ${formatDateTime(order.deadlineMillis)}`);
  }
  lines.push(divider);
  lines.push('ITEM LAYANAN:');
  if (shoes.length === 0) {
    lines.push(`- ${order.totalShoes} pasang sepatu`);
  } else {
    shoes.forEach((s) => {
      lines.push(`${s.shoeCode} • ${s.brand}${s.model ? ` ${s.model}` : ''}`);
      lines.push(`  ${s.serviceName}`);
      lines.push(`  Harga: ${formatRupiah(s.posPriceRp)}`);
    });
  }
  lines.push(divider);
  lines.push(`Subtotal   : ${formatRupiah(order.posSubtotalRp)}`);
  if (order.expressFeeRp > 0) lines.push(`Express    : ${formatRupiah(order.expressFeeRp)}`);
  if (order.deliveryFeeRp > 0) lines.push(`Antar/Jmpt : ${formatRupiah(order.deliveryFeeRp)}`);
  if (order.discountRp > 0) lines.push(`Diskon     : -${formatRupiah(order.discountRp)}`);
  lines.push(`TOTAL      : ${formatRupiah(order.totalBillRp)}`);
  lines.push(`Dibayar    : ${formatRupiah(order.amountPaidRp)} (${order.paymentMethod || 'Tunai'})`);
  const remaining = Math.max(0, order.totalBillRp - order.amountPaidRp);
  lines.push(`Sisa       : ${formatRupiah(remaining)}`);
  lines.push(`Status     : ${ORDER_PAYMENT_STATUS_LABELS[order.paymentStatus]}`);
  if (settings.policyNotes) {
    lines.push(divider);
    lines.push(settings.policyNotes);
  }
  if (settings.closingMessage) {
    lines.push(divider);
    lines.push(settings.closingMessage);
  }
  return lines.join('\n');
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1080,
  quality = 0.78
): Promise<{ dataUrl: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Len = dataUrl.split(',')[1]?.length ?? 0;
        const sizeBytes = Math.round((base64Len * 3) / 4);
        resolve({ dataUrl, sizeBytes });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function computeIntegrityHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  return `RS-${hex}`;
}

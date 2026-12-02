export type AppRole = 'OWNER' | 'ADMIN' | 'QC_INSPECTOR' | 'TECHNICIAN';

export const APP_ROLE_LABELS: Record<AppRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  QC_INSPECTOR: 'QC Inspector',
  TECHNICIAN: 'Teknisi',
};

export type ServiceCode = 'REGLUE' | 'DEEP_CLEAN' | 'REPAINT' | 'UNYELLOWING' | 'SWAP_SOLE';

export const SERVICE_CODE_LABELS: Record<ServiceCode, string> = {
  REGLUE: 'Reglue',
  DEEP_CLEAN: 'Deep Clean',
  REPAINT: 'Repaint',
  UNYELLOWING: 'Unyellowing',
  SWAP_SOLE: 'Swap Sole',
};

export type OrderStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  OPEN: 'Baru Masuk',
  IN_PROGRESS: 'Diproses',
  COMPLETED: 'Selesai',
  ARCHIVED: 'Diarsipkan',
};

export type ShoeStatus = 'WAITING' | 'IN_PROGRESS' | 'PENDING_QC' | 'REWORK' | 'COMPLETED' | 'ARCHIVED';

export const SHOE_STATUS_LABELS: Record<ShoeStatus, string> = {
  WAITING: 'Waiting List',
  IN_PROGRESS: 'Dikerjakan',
  PENDING_QC: 'Menunggu QC',
  REWORK: 'Rework',
  COMPLETED: 'Selesai',
  ARCHIVED: 'Diarsipkan',
};

export type AssignmentStatus =
  | 'LOCKED'
  | 'WAITING'
  | 'READY'
  | 'CLAIMED'
  | 'IN_PROGRESS'
  | 'PENDING_QC'
  | 'APPROVED'
  | 'REWORK'
  | 'ARCHIVED';

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  LOCKED: 'Belum Dapat Dimulai',
  WAITING: 'Menunggu Giliran',
  READY: 'Siap Diambil',
  CLAIMED: 'Diambil Teknisi',
  IN_PROGRESS: 'Sedang Dikerjakan',
  PENDING_QC: 'Menunggu Persetujuan',
  APPROVED: 'Tahapan Selesai',
  REWORK: 'Perlu Perbaikan',
  ARCHIVED: 'Diarsipkan',
};

export type PhotoType = 'BEFORE' | 'PROCESS' | 'AFTER' | 'QC_EVIDENCE' | 'SHOE_INITIAL' | 'PAYROLL_RECEIPT';

export const PHOTO_TYPE_LABELS: Record<PhotoType, string> = {
  BEFORE: 'Foto Before',
  PROCESS: 'Foto Proses',
  AFTER: 'Foto After',
  QC_EVIDENCE: 'Bukti QC',
  SHOE_INITIAL: 'Kondisi Awal',
  PAYROLL_RECEIPT: 'Bukti Pembayaran',
};

export type OrderPhotoDocType = 'INITIAL_CONDITION' | 'DAMAGE_DETAIL' | 'PROCESS' | 'FINAL_RESULT';

export const ORDER_PHOTO_DOC_TYPE_LABELS: Record<OrderPhotoDocType, string> = {
  INITIAL_CONDITION: 'Kondisi Awal',
  DAMAGE_DETAIL: 'Foto Kerusakan',
  PROCESS: 'Proses',
  FINAL_RESULT: 'Hasil Akhir',
};

export type PayrollStatus = 'DRAFT' | 'REVIEWED' | 'APPROVED' | 'PARTIALLY_PAID' | 'PAID';

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  DRAFT: 'Draft',
  REVIEWED: 'Ditinjau',
  APPROVED: 'Disetujui',
  PARTIALLY_PAID: 'Dibayar Sebagian',
  PAID: 'Lunas',
};

export type PaidStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export const PAID_STATUS_LABELS: Record<PaidStatus, string> = {
  UNPAID: 'Belum Dibayar',
  PARTIALLY_PAID: 'Sebagian',
  PAID: 'Sudah Dibayar',
};

export type ArchiveStatus = 'GENERATED' | 'VERIFIED' | 'APPROVED' | 'RESET_EXECUTED';

export const ARCHIVE_STATUS_LABELS: Record<ArchiveStatus, string> = {
  GENERATED: 'Arsip Dibuat',
  VERIFIED: 'Terverifikasi',
  APPROVED: 'Disetujui Owner',
  RESET_EXECUTED: 'Reset Selesai',
};

export type ReportType =
  | 'PRODUCTION'
  | 'TECHNICIAN_PRODUCTIVITY'
  | 'TECHNICIAN_EARNINGS'
  | 'MONTHLY_PAYROLL'
  | 'QC_REPORT'
  | 'ORDER_HISTORY'
  | 'ARCHIVE_REPORT';

export const REPORT_TYPE_META: Record<ReportType, { title: string; subtitle: string }> = {
  PRODUCTION: {
    title: 'Laporan Produksi',
    subtitle: 'Ringkasan sepatu masuk, selesai, antrean & tahapan',
  },
  TECHNICIAN_PRODUCTIVITY: {
    title: 'Produktivitas Teknisi',
    subtitle: 'Total tahap, rata-rata waktu, QC pass & rework',
  },
  TECHNICIAN_EARNINGS: {
    title: 'Pendapatan Teknisi',
    subtitle: 'Rincian upah per tahap, pembayaran & outstanding',
  },
  MONTHLY_PAYROLL: {
    title: 'Laporan Payroll Bulanan',
    subtitle: 'Gross earnings, adjustment, dibayar & status payroll',
  },
  QC_REPORT: {
    title: 'Laporan Quality Control',
    subtitle: 'Statistik inspeksi, approve, reject & catatan QC',
  },
  ORDER_HISTORY: {
    title: 'Riwayat Order & Sepatu',
    subtitle: 'Histori pengerjaan lengkap per kode sepatu',
  },
  ARCHIVE_REPORT: {
    title: 'Laporan Arsip Dua Bulanan',
    subtitle: 'Ringkasan periode arsip, order & status reset',
  },
};

export type FinancialCategory =
  | 'BASIC_CLEANING'
  | 'DEEP_CLEANING'
  | 'SPECIALTY_MATERIAL_CARE'
  | 'RESTORATION_RECOLORING'
  | 'REPAIR_STRUCTURAL'
  | 'CUSTOM_ARTWORK'
  | 'ADDON_TREATMENTS'
  | 'EXPRESS_PRIORITY_FEES'
  | 'PICKUP_DELIVERY_FEES'
  | 'OTHER_OPERATIONAL_REVENUE';

export const FINANCIAL_CATEGORIES: FinancialCategory[] = [
  'BASIC_CLEANING',
  'DEEP_CLEANING',
  'SPECIALTY_MATERIAL_CARE',
  'RESTORATION_RECOLORING',
  'REPAIR_STRUCTURAL',
  'CUSTOM_ARTWORK',
  'ADDON_TREATMENTS',
  'EXPRESS_PRIORITY_FEES',
  'PICKUP_DELIVERY_FEES',
  'OTHER_OPERATIONAL_REVENUE',
];

export const FINANCIAL_CATEGORY_LABELS: Record<FinancialCategory, { label: string; shortLabel: string }> = {
  BASIC_CLEANING: { label: 'Cleaning Dasar', shortLabel: 'Basic Clean' },
  DEEP_CLEANING: { label: 'Deep Cleaning & Khusus', shortLabel: 'Deep Clean' },
  SPECIALTY_MATERIAL_CARE: { label: 'Perawatan Material Khusus', shortLabel: 'Material Care' },
  RESTORATION_RECOLORING: { label: 'Restorasi & Recoloring', shortLabel: 'Restorasi' },
  REPAIR_STRUCTURAL: { label: 'Perbaikan & Struktural', shortLabel: 'Repair' },
  CUSTOM_ARTWORK: { label: 'Custom & Artwork', shortLabel: 'Custom Art' },
  ADDON_TREATMENTS: { label: 'Add-on & Proteksi', shortLabel: 'Add-on' },
  EXPRESS_PRIORITY_FEES: { label: 'Biaya Express & Prioritas', shortLabel: 'Express' },
  PICKUP_DELIVERY_FEES: { label: 'Biaya Antar-Jemput', shortLabel: 'Antar-Jemput' },
  OTHER_OPERATIONAL_REVENUE: { label: 'Pendapatan Operasional Lainnya', shortLabel: 'Lainnya' },
};

export type OrderPaymentStatus = 'UNPAID' | 'DP' | 'PAID';

export const ORDER_PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
  UNPAID: 'Belum Bayar',
  DP: 'DP / Sebagian',
  PAID: 'Lunas',
};

export type OrderSource = 'POS_COUNTER' | 'WHATSAPP' | 'B2B' | 'RESELLER';

export const ORDER_SOURCE_LABELS: Record<OrderSource, string> = {
  POS_COUNTER: 'POS Counter',
  WHATSAPP: 'WhatsApp / Online',
  B2B: 'B2B / Korporat',
  RESELLER: 'Reseller / Partner',
};

export type OpexStatus = 'DRAFT' | 'APPROVED' | 'REJECTED';

export const OPEX_STATUS_LABELS: Record<OpexStatus, string> = {
  DRAFT: 'Draft',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
};

export type OtherFinancialType = 'OTHER_INCOME' | 'OTHER_EXPENSE' | 'TAX_EXPENSE';

export const OTHER_FINANCIAL_TYPE_LABELS: Record<OtherFinancialType, string> = {
  OTHER_INCOME: 'Pendapatan Lainnya',
  OTHER_EXPENSE: 'Beban Lainnya (Bank/Bunga)',
  TAX_EXPENSE: 'Pajak Penghasilan',
};

export type OpexCategoryCode =
  | 'RENT_UTILITIES'
  | 'NON_TECH_PAYROLL'
  | 'MARKETING_PROMO'
  | 'ADMIN_OFFICE'
  | 'EQUIPMENT_MAINTENANCE'
  | 'PACKAGING_CONSUMABLES'
  | 'DELIVERY_TRANSPORT'
  | 'SOFTWARE_TECH'
  | 'MISCELLANEOUS_OPEX'
  | 'DEPRECIATION_AMORTIZATION';

export const OPEX_CATEGORIES: Array<{ code: OpexCategoryCode; label: string; examples: string }> = [
  { code: 'RENT_UTILITIES', label: 'Sewa & Utilitas', examples: 'Sewa ruko, listrik, air, internet, keamanan, sampah' },
  { code: 'NON_TECH_PAYROLL', label: 'Gaji & Tunjangan Non-Teknisi', examples: 'Gaji kasir, admin, CS, kurir, supervisor non-piece-rate' },
  { code: 'MARKETING_PROMO', label: 'Marketing & Promosi', examples: 'Meta/TikTok/Google Ads, KOL, voucher, brosur' },
  { code: 'ADMIN_OFFICE', label: 'Administrasi & Kantor', examples: 'ATK, cetak nota, biaya bank/QRIS, legal, akuntansi' },
  { code: 'EQUIPMENT_MAINTENANCE', label: 'Pemeliharaan Peralatan', examples: 'Servis UV box, pengering, kompresor, airbrush' },
  { code: 'PACKAGING_CONSUMABLES', label: 'Packaging & Perlengkapan', examples: 'Paper bag, box, tag sepatu, silica gel, lakban' },
  { code: 'DELIVERY_TRANSPORT', label: 'Transportasi & Antar-Jemput', examples: 'BBM, parkir, kurir pihak ketiga, tol' },
  { code: 'SOFTWARE_TECH', label: 'Software & Teknologi', examples: 'Langganan POS, cloud, domain, WA bisnis' },
  { code: 'MISCELLANEOUS_OPEX', label: 'Operasional Lainnya', examples: 'Konsumsi tim, kebersihan toko, perlengkapan darurat' },
  { code: 'DEPRECIATION_AMORTIZATION', label: 'Depresiasi & Amortisasi', examples: 'Penyusutan mesin, renovasi & aset tetap' },
];

export type FinancialPeriodFilter =
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_QUARTER'
  | 'THIS_YEAR'
  | 'CUSTOM';

export const FINANCIAL_PERIOD_LABELS: Record<FinancialPeriodFilter, string> = {
  TODAY: 'Hari Ini',
  YESTERDAY: 'Kemarin',
  THIS_WEEK: 'Minggu Ini',
  THIS_MONTH: 'Bulan Ini',
  LAST_MONTH: 'Bulan Lalu',
  THIS_QUARTER: 'Kuartal Ini',
  THIS_YEAR: 'Tahun Ini',
  CUSTOM: 'Kustom',
};

export type OwnerFinancialReportType =
  | 'PNL_MONTHLY'
  | 'PNL_ANNUAL'
  | 'DAILY_OPERATION'
  | 'OPEX_DETAIL'
  | 'SERVICE_PROFITABILITY'
  | 'FINANCIAL_PERFORMANCE'
  | 'OWNER_EXECUTIVE_SUMMARY';

export const OWNER_REPORT_META: Record<OwnerFinancialReportType, { title: string; subtitle: string }> = {
  PNL_MONTHLY: {
    title: 'Laporan Laba Rugi (Bulanan / Periode)',
    subtitle: 'Pendapatan diakui, biaya bahan, upah teknisi, OPEX & laba bersih',
  },
  PNL_ANNUAL: {
    title: 'Laporan Laba Rugi Tahunan',
    subtitle: 'Rekapitulasi performa keuangan tahun berjalan vs periode sebelumnya',
  },
  DAILY_OPERATION: {
    title: 'Laporan Operasional Harian',
    subtitle: 'Order baru, pasang sepatu, pendapatan diakui & kontribusi harian',
  },
  OPEX_DETAIL: {
    title: 'Laporan Pengeluaran Operasional (OPEX)',
    subtitle: 'Rincian biaya operasional per kategori, status & rasio OPEX',
  },
  SERVICE_PROFITABILITY: {
    title: 'Laporan Profitabilitas Layanan',
    subtitle: 'Kontribusi margin per layanan, kuadran performa & rekomendasi harga',
  },
  FINANCIAL_PERFORMANCE: {
    title: 'Laporan Kinerja & Target Keuangan',
    subtitle: 'Pencapaian terhadap target Owner, efisiensi unit & kesehatan margin',
  },
  OWNER_EXECUTIVE_SUMMARY: {
    title: 'Ringkasan Eksekutif Owner & Analisis AI',
    subtitle: 'KPI inti, narasi eksekutif, risiko bisnis & rencana aksi prioritas',
  },
};

export type InventoryMovementType =
  | 'STOCK_IN'
  | 'STOCK_OUT_ORDER'
  | 'STOCK_OUT_MANUAL'
  | 'REORDER_RESTOCK'
  | 'ADJUSTMENT';

export const INVENTORY_MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  STOCK_IN: 'Stok Masuk',
  STOCK_OUT_ORDER: 'Keluar Otomatis (Order)',
  STOCK_OUT_MANUAL: 'Stok Keluar Manual',
  REORDER_RESTOCK: 'Reorder / Restock',
  ADJUSTMENT: 'Penyesuaian Stok',
};

export type PrinterConnectionType = 'BROWSER_PRINT' | 'THERMAL_BRIDGE';

export const PRINTER_CONNECTION_LABELS: Record<PrinterConnectionType, { label: string; description: string }> = {
  BROWSER_PRINT: {
    label: 'Cetak Sistem / Browser Print (Wi-Fi / LAN / USB / PDF)',
    description: 'Menggunakan dialog cetak browser/sistem dengan layout thermal 58mm/80mm siap cetak atau simpan PDF',
  },
  THERMAL_BRIDGE: {
    label: 'Printer Thermal ESC/POS (58mm/80mm)',
    description: 'Layout teks & ESC/POS ringkas untuk printer thermal atau jembatan cetak lokal',
  },
};

export type ReceiptFontSize = 'SMALL' | 'NORMAL' | 'LARGE';

export const RECEIPT_FONT_SIZE_LABELS: Record<ReceiptFontSize, string> = {
  SMALL: 'Kecil (Compact)',
  NORMAL: 'Normal (Standar)',
  LARGE: 'Besar (Tegas)',
};

export type WhatsAppTemplateKey =
  | 'RECEIPT_POS'
  | 'ORDER_RECEIVED'
  | 'IDENTIFY'
  | 'PREPARE'
  | 'TREAT'
  | 'BOND'
  | 'PRESS'
  | 'CURE'
  | 'INSPECT'
  | 'READY_FOR_PICKUP';

export const WA_TEMPLATE_META: Record<WhatsAppTemplateKey, { label: string; category: 'POS' | 'TAHAP' }> = {
  RECEIPT_POS: { label: 'Kwitansi / Bukti Order POS', category: 'POS' },
  ORDER_RECEIVED: { label: 'A. Order Telah Diterima', category: 'TAHAP' },
  IDENTIFY: { label: 'B. Pemeriksaan Selesai (IDENTIFY)', category: 'TAHAP' },
  PREPARE: { label: 'C. Persiapan Selesai (PREPARE)', category: 'TAHAP' },
  TREAT: { label: 'C2. Perawatan Material (TREAT)', category: 'TAHAP' },
  BOND: { label: 'D. Bonding / Perekatan Selesai (BOND)', category: 'TAHAP' },
  PRESS: { label: 'E. Pressing Selesai (PRESS)', category: 'TAHAP' },
  CURE: { label: 'F. Curing / Pengeringan Selesai (CURE)', category: 'TAHAP' },
  INSPECT: { label: 'G. Pemeriksaan Akhir / QC Selesai (INSPECT)', category: 'TAHAP' },
  READY_FOR_PICKUP: { label: 'H. Order Siap Diambil / Dikirim', category: 'TAHAP' },
};

export type WhatsAppDeliveryStatus =
  | 'NOT_SENT'
  | 'PENDING_APPROVAL'
  | 'OPENED_IN_WHATSAPP'
  | 'FAILED';

export const WA_DELIVERY_STATUS_LABELS: Record<WhatsAppDeliveryStatus, string> = {
  NOT_SENT: 'Belum Dikirim',
  PENDING_APPROVAL: 'Menunggu Persetujuan Admin',
  OPENED_IN_WHATSAPP: 'Dibuka di WhatsApp',
  FAILED: 'Gagal',
};

export type AppearanceMode = 'light' | 'dark' | 'system';

export type ImageStorageProvider = 'GOOGLE_DRIVE' | 'LOCAL_ARCHIVE';

export interface WorkshopMember {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: AppRole;
  slotCode: string;
  linkedTechnicianId?: string | null;
  pinCode: string;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkshopInvite {
  id: string;
  email: string;
  displayName: string;
  role: AppRole;
  slotCode: string;
  linkedTechnicianId?: string | null;
  active: boolean;
  claimedByUid?: string | null;
  createdByUid: string;
  createdAt: number;
}

export interface Technician {
  id: string;
  linkedAccountId?: string | null;
  name: string;
  phone?: string | null;
  roleTitle: AppRole;
  skills: ServiceCode[];
  active: boolean;
  maxActiveTasks: number;
  createdAt: number;
  updatedAt: number;
}

export interface ServiceStageConfig {
  stageCode: string;
  name: string;
  description: string;
  orderIndex: number;
  tariffRp: number;
  estimatedMinutes: number;
  requiredSkill: ServiceCode;
  requirePhotoBefore: boolean;
  requirePhotoProcess: boolean;
  requirePhotoAfter: boolean;
  requireQc: boolean;
  active: boolean;
}

export interface ServiceTemplate {
  id: string;
  code: ServiceCode;
  name: string;
  description?: string | null;
  version: number;
  active: boolean;
  stageConfigs: ServiceStageConfig[];
  createdAt: number;
  updatedAt: number;
}

export interface MasterServiceItem {
  catalogCode: string;
  displayName: string;
  groupName: string;
  financialCategory: FinancialCategory;
  workshopServiceCode: ServiceCode;
  defaultPosPriceRp: number;
  defaultDirectMaterialCostRp: number;
  isAddon?: boolean;
  linkedInventoryItemId?: string | null;
  inventoryUsageQty: number;
  active: boolean;
  sortOrder: number;
}

export interface InventoryItem {
  id: string;
  skuCode: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  reorderLevel: number;
  reorderTargetQty: number;
  unitCostRp: number;
  supplierName?: string | null;
  notes?: string | null;
  active: boolean;
  updatedAt: number;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName: string;
  movementType: InventoryMovementType;
  quantityDelta: number;
  stockBefore: number;
  stockAfter: number;
  unitCostRp: number;
  referenceOrderId?: string | null;
  referenceOrderNumber?: string | null;
  referenceShoeCode?: string | null;
  notes?: string | null;
  actorUid: string;
  actorName: string;
  createdAt: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string | null;
  notes?: string | null;
  status: OrderStatus;
  totalShoes: number;
  archived: boolean;
  archiveBatchId?: string | null;
  deadlineMillis: number;
  createdAt: number;
  updatedAt: number;
  posSubtotalRp: number;
  expressFeeRp: number;
  deliveryFeeRp: number;
  discountRp: number;
  totalBillRp: number;
  downPaymentRp: number;
  amountPaidRp: number;
  paymentStatus: OrderPaymentStatus;
  paymentMethod?: string | null;
  orderSource: OrderSource;
  recognizedAtMillis?: number | null;
}

export type ShoeQueueStatus = 'ACTIVE' | 'HOLD' | 'BLOCKED' | 'COMPLETED';

export const SHOE_QUEUE_STATUS_LABELS: Record<ShoeQueueStatus, string> = {
  ACTIVE: 'Aktif di Antrean',
  HOLD: 'Ditahan (Hold)',
  BLOCKED: 'Tertahan (Blocked)',
  COMPLETED: 'Selesai',
};

export interface Shoe {
  id: string;
  orderId: string;
  orderNumber: string;
  shoeCode: string;
  customerName: string;
  brand: string;
  model?: string | null;
  color?: string | null;
  material?: string | null;
  serviceCode: ServiceCode;
  serviceName: string;
  templateId: string;
  templateVersion: number;
  initialConditionNotes?: string | null;
  qrPayload: string;
  status: ShoeStatus;
  currentStageIndex: number;
  totalStages: number;
  archived: boolean;
  archiveBatchId?: string | null;
  deadlineMillis: number;
  createdAt: number;
  updatedAt: number;
  serviceCatalogCode: string;
  financialCategory: FinancialCategory;
  posPriceRp: number;
  directMaterialCostRp: number;
  recognizedRevenueAtMillis?: number | null;
  globalQueueSeq?: number;
  queueStatus?: ShoeQueueStatus;
  holdReason?: string | null;
  heldById?: string | null;
  heldAtMillis?: number | null;
}

export interface WorkAssignment {
  id: string;
  orderId: string;
  orderNumber: string;
  shoeId: string;
  shoeCode: string;
  shoeSummary?: string | null;
  serviceCode: ServiceCode;
  serviceName: string;
  stageCode: string;
  stageName: string;
  stageOrder: number;
  requiredSkill: ServiceCode;
  estimatedMinutes: number;
  wageSnapshotRp: number;
  requireQc: boolean;
  requirePhotoBefore: boolean;
  requirePhotoProcess: boolean;
  requirePhotoAfter: boolean;
  status: AssignmentStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  assignedToAccountId?: string | null;
  workNotes?: string | null;
  qcRejectionReason?: string | null;
  reworkCount: number;
  photoCount: number;
  archived: boolean;
  archiveBatchId?: string | null;
  deadlineMillis: number;
  queueNumber?: number;
  stageQueueKey?: string;
  claimedAtMillis?: number | null;
  startedAtMillis?: number | null;
  completedAtMillis?: number | null;
  approvedAtMillis?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface WorkPhoto {
  id: string;
  assignmentId: string;
  shoeId?: string | null;
  shoeCode?: string | null;
  photoType: PhotoType;
  imageDataUrl: string;
  caption?: string | null;
  uploadedById: string;
  uploadedByName: string;
  fileSizeBytes: number;
  createdAt: number;
}

export interface OrderPhoto {
  id: string;
  orderId: string;
  shoeId?: string | null;
  docType: OrderPhotoDocType;
  imageDataUrl: string;
  isPrimary: boolean;
  caption?: string | null;
  uploadedById: string;
  uploadedByName: string;
  fileSizeBytes: number;
  createdAt: number;
}

export interface QcInspection {
  id: string;
  assignmentId: string;
  shoeId: string;
  shoeCode: string;
  serviceName: string;
  stageName: string;
  technicianId: string;
  technicianName: string;
  inspectorId: string;
  inspectorName: string;
  result: 'APPROVED' | 'REJECTED';
  notes?: string | null;
  rejectionReason?: string | null;
  createdAt: number;
}

export interface TechnicianEarning {
  id: string;
  technicianId: string;
  technicianName: string;
  assignmentId: string;
  shoeId: string;
  shoeCode: string;
  serviceName: string;
  stageName: string;
  amountRp: number;
  periodMonth: string;
  payrollId?: string | null;
  paidStatus: PaidStatus;
  earnedAtMillis: number;
  createdAt: number;
}

export interface Payroll {
  id: string;
  technicianId: string;
  technicianName: string;
  periodMonth: string;
  stageCount: number;
  grossEarningsRp: number;
  adjustmentTotalRp: number;
  totalPaidRp: number;
  outstandingRp: number;
  status: PayrollStatus;
  approvedById?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface PayrollPayment {
  id: string;
  payrollId: string;
  technicianId: string;
  technicianName: string;
  periodMonth: string;
  amountRp: number;
  method: string;
  referenceNote?: string | null;
  receiptImageDataUrl?: string | null;
  recordedById: string;
  recordedByName: string;
  createdAt: number;
}

export interface FinancialAdjustment {
  id: string;
  payrollId: string;
  technicianId: string;
  technicianName: string;
  periodMonth: string;
  amountRp: number;
  reason: string;
  createdById: string;
  createdByName: string;
  createdAt: number;
}

export interface ArchiveBatch {
  id: string;
  periodLabel: string;
  startMonth: string;
  endMonth: string;
  orderCount: number;
  shoeCount: number;
  assignmentCount: number;
  photoCount: number;
  totalEarningsRp: number;
  totalPaidRp: number;
  payrollClear: boolean;
  qcClear: boolean;
  integrityHash: string;
  status: ArchiveStatus;
  approvedById?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AppRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: number;
}

export interface SystemSettings {
  id: string;
  shopName: string;
  maxActiveTasksPerTech: number;
  orderSequence: number;
  biMonthlyCycleMonths: number;
  lastArchivePeriod?: string | null;
  nextArchiveSchedule?: string | null;
  imageStorageProvider: ImageStorageProvider;
  driveWebAppUrl?: string | null;
  driveRootFolderId?: string | null;
  updatedAt: number;
}

export interface OperatingExpense {
  id: string;
  expenseDateMillis: number;
  categoryCode: OpexCategoryCode;
  categoryName: string;
  title: string;
  description?: string | null;
  amountRp: number;
  paymentMethod: string;
  vendorName?: string | null;
  paymentAccount?: string | null;
  receiptImageDataUrl?: string | null;
  status: OpexStatus;
  createdById: string;
  createdByName: string;
  approvedById?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface OwnerFinancialTarget {
  id: string;
  periodLabel: string;
  targetMonthlyRevenueRp: number;
  targetContributionMarginPct: number;
  targetOperatingProfitMarginPct: number;
  maxOpexRatioPct: number;
  updatedById: string;
  updatedAt: number;
}

export interface FinancialPeriodSnapshot {
  id: string;
  periodLabel: string;
  periodStartMillis: number;
  periodEndMillis: number;
  recognizedRevenueRp: number;
  directMaterialCostRp: number;
  approvedTechnicianWagesRp: number;
  contributionProfitRp: number;
  totalOpexRp: number;
  operatingProfitRp: number;
  otherIncomeRp: number;
  otherExpenseRp: number;
  taxExpenseRp: number;
  netProfitRp: number;
  totalOrdersCount: number;
  totalPairsCount: number;
  lockedById: string;
  lockedByName: string;
  lockedAtMillis: number;
}

export interface OtherFinancialEntry {
  id: string;
  entryDateMillis: number;
  entryType: OtherFinancialType;
  title: string;
  notes?: string | null;
  amountRp: number;
  createdById: string;
  createdByName: string;
  createdAt: number;
}

export interface PrinterReceiptSettings {
  id: string;
  connectionType: PrinterConnectionType;
  printerDeviceLabel: string;
  paperWidthMm: number;
  fontSize: ReceiptFontSize;
  marginMm: number;
  lineSpacingPx: number;
  copies: number;
  businessName: string;
  tagline: string;
  addressContact: string;
  receiptTitle: string;
  policyNotes: string;
  closingMessage: string;
  showLogo: boolean;
  showCustomerPhone: boolean;
  showCashierName: boolean;
  showDeadlineEstimate: boolean;
  updatedById: string;
  updatedAt: number;
}

export interface WhatsAppTemplate {
  templateKey: WhatsAppTemplateKey;
  title: string;
  body: string;
  active: boolean;
  requireAdminApproval: boolean;
  updatedById: string;
  updatedAt: number;
}

export interface WhatsAppMessageLog {
  id: string;
  eventKey: string;
  orderId: string;
  orderNumber: string;
  shoeId?: string | null;
  stageCode?: string | null;
  templateKey: WhatsAppTemplateKey;
  recipientPhone: string;
  messageBody: string;
  status: WhatsAppDeliveryStatus;
  isResend: boolean;
  errorMessage?: string | null;
  sentById: string;
  sentByName: string;
  createdAt: number;
}

export interface StageProgressHistory {
  id: string;
  orderId: string;
  orderNumber: string;
  shoeId: string;
  shoeCode: string;
  assignmentId: string;
  stageCode: string;
  stageName: string;
  previousStatus: string;
  newStatus: string;
  actorId: string;
  actorName: string;
  notes?: string | null;
  whatsappEventKey?: string | null;
  createdAt: number;
}

export interface NewShoeInput {
  brand: string;
  model: string;
  color: string;
  material: string;
  serviceCode: ServiceCode;
  initialConditionNotes: string;
  serviceCatalogCode: string;
  catalogDisplayName: string;
  financialCategory: FinancialCategory;
  posPriceRp: number;
  directMaterialCostRp: number;
  linkedInventoryItemId?: string | null;
  inventoryUsageQty: number;
}

export interface PosOrderBillingInput {
  expressFeeRp: number;
  deliveryFeeRp: number;
  discountRp: number;
  amountPaidRp: number;
  paymentMethod: string;
  orderSource: OrderSource;
}

export interface DryRunResetSummary {
  eligibleOrders: number;
  eligibleShoes: number;
  eligibleAssignments: number;
  blockedPendingQc: number;
  blockedRework: number;
  blockedUnpaidPayrolls: number;
  canExecute: boolean;
}

export interface MonthlyOrderBucket {
  periodMonth: string;
  monthLabel: string;
  totalOrders: number;
  totalShoes: number;
  completedOrders: number;
  activeOrders: number;
  archivedOrders: number;
  totalBillRp: number;
  paidBillRp: number;
  hasPendingQcOrRework: boolean;
  orderIds: string[];
  hasUnpaidOrders: boolean;
}

export interface MonthlyOrderBatchResetPlan {
  selectedMonths: string[];
  ordersToReset: number;
  shoesToReset: number;
  assignmentsToReset: number;
  photosToReset: number;
  activeOrdersIncluded: number;
  pendingQcOrReworkCount: number;
  unpaidOrdersCount: number;
  totalReceivablesAtRiskRp: number;
  archivedOrdersIncluded: number;
  confirmationPhrase: string;
  canExecute: boolean;
  blockerReason?: string | null;
}

export type ProductionNotificationType =
  | 'NEW_ORDER'
  | 'TECHNICIAN_TURN'
  | 'STAGE_COMPLETED'
  | 'REMINDER'
  | 'OVERDUE'
  | 'REWORK'
  | 'HOLD'
  | 'QC_APPROVED';

export const PRODUCTION_NOTIFICATION_LABELS: Record<ProductionNotificationType, string> = {
  NEW_ORDER: 'Order Baru',
  TECHNICIAN_TURN: 'Giliran Teknisi',
  STAGE_COMPLETED: 'Tahapan Selesai',
  REMINDER: 'Pengingat',
  OVERDUE: 'Keterlambatan',
  REWORK: 'Rework',
  HOLD: 'Order Ditahan',
  QC_APPROVED: 'QC Disetujui',
};

export interface ProductionNotification {
  id: string;
  userId: string;
  workOrderId: string;
  shoeCode: string;
  notificationType: ProductionNotificationType;
  title: string;
  message: string;
  isRead: boolean;
  idempotencyKey: string;
  deepLinkScreen: AppScreenId;
  createdAt: number;
}

export interface ProductionQueueOverride {
  id: string;
  workOrderId: string;
  shoeCode: string;
  stageId: string;
  stageName: string;
  oldQueueNumber: number;
  newQueueNumber: number;
  supervisorId: string;
  supervisorName: string;
  reason: string;
  createdAt: number;
}

export interface ProductionAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AppRole;
  action: string;
  entityType: string;
  entityId: string;
  workOrderCode?: string | null;
  stageName?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  createdAt: number;
}

export type AppScreenId =
  | 'dashboard'
  | 'production_queue'
  | 'production_control_center'
  | 'waiting_list'
  | 'tasks'
  | 'qc'
  | 'finance'
  | 'payroll_summary'
  | 'orders'
  | 'services'
  | 'inventory'
  | 'technicians'
  | 'pos_printer_wa'
  | 'reports'
  | 'archive'
  | 'audit_profile'
  | 'owner_financial_center';

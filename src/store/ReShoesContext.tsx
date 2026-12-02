import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultOwnerTarget,
  createDefaultPrinterSettings,
  createDefaultServiceTemplates,
  createDefaultSystemSettings,
  createDefaultTechnicians,
  createDefaultWhatsAppTemplates,
  createDefaultWorkshopMembers,
  DEFAULT_INVENTORY_ITEMS,
  RESHOES_MASTER_CATALOG,
  WORKSHOP_CLOUD_CONSTANTS,
} from '../data/masterData';
import {
  computeFullAnalytics,
  buildAiPromptSummary,
  OwnerFinancialAnalytics,
} from '../domain/financialEngine';
import {
  AppearanceMode,
  AppRole,
  AppScreenId,
  ArchiveBatch,
  AuditLog,
  DryRunResetSummary,
  FinancialAdjustment,
  FinancialPeriodFilter,
  FinancialPeriodSnapshot,
  InventoryItem,
  InventoryMovement,
  InventoryMovementType,
  MasterServiceItem,
  NewShoeInput,
  OperatingExpense,
  OpexStatus,
  Order,
  OrderPhoto,
  OrderPhotoDocType,
  OrderStatus,
  OtherFinancialEntry,
  OwnerFinancialTarget,
  Payroll,
  PayrollPayment,
  PayrollStatus,
  PhotoType,
  PosOrderBillingInput,
  PrinterReceiptSettings,
  ProductionAuditLog,
  ProductionNotification,
  ProductionQueueOverride,
  QcInspection,
  ServiceTemplate,
  Shoe,
  ShoeQueueStatus,
  StageProgressHistory,
  SystemSettings,
  Technician,
  TechnicianEarning,
  WhatsAppDeliveryStatus,
  WhatsAppMessageLog,
  WhatsAppTemplate,
  WorkAssignment,
  WorkPhoto,
  WorkshopInvite,
  WorkshopMember,
} from '../types/models';
import {
  computeIntegrityHash,
  generateId,
} from '../utils/formatters';

export type AiNarrativeState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; text: string; generatedAt: number }
  | { status: 'error'; message: string };

export type RealtimeConnectionStatus = 'online' | 'reconnecting' | 'offline';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface PersistedState {
  activeMemberId: string | null;
  appearanceMode: AppearanceMode;
  settings: SystemSettings;
  members: WorkshopMember[];
  invites: WorkshopInvite[];
  technicians: Technician[];
  templates: ServiceTemplate[];
  catalogItems: MasterServiceItem[];
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  orders: Order[];
  shoes: Shoe[];
  assignments: WorkAssignment[];
  workPhotos: WorkPhoto[];
  orderPhotos: OrderPhoto[];
  qcInspections: QcInspection[];
  earnings: TechnicianEarning[];
  payrolls: Payroll[];
  payrollPayments: PayrollPayment[];
  adjustments: FinancialAdjustment[];
  archiveBatches: ArchiveBatch[];
  auditLogs: AuditLog[];
  operatingExpenses: OperatingExpense[];
  otherFinancialEntries: OtherFinancialEntry[];
  ownerTarget: OwnerFinancialTarget;
  financialSnapshots: FinancialPeriodSnapshot[];
  printerSettings: PrinterReceiptSettings;
  whatsappTemplates: WhatsAppTemplate[];
  whatsappLogs: WhatsAppMessageLog[];
  stageHistory: StageProgressHistory[];
  notifications: ProductionNotification[];
  queueOverrides: ProductionQueueOverride[];
  productionAuditLogs: ProductionAuditLog[];
}

const STORAGE_KEY = 'reshoes_web_state_v2';
const SERVER_URL_STORAGE_KEY = 'reshoes_server_url';
const DEFAULT_APK_SERVER_URL = (
  import.meta.env.VITE_SERVER_URL ||
  'https://ais-pre-qjrxsvawvlqqfnndhqxwm3-491326563806.asia-northeast1.run.app'
).trim();

function detectStandaloneShell(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    host === 'appassets.androidplatform.net' ||
    window.location.protocol === 'file:' ||
    Boolean((window as unknown as { __RESHOES_NATIVE_APK__?: boolean }).__RESHOES_NATIVE_APK__)
  );
}

export function normalizeServerBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let withScheme = trimmed;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(withScheme)) {
    const isLocalOrIp =
      /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/i.test(
        withScheme
      ) || /^[^/]+:\d+(\/|$)/.test(withScheme);
    withScheme = `${isLocalOrIp ? 'http' : 'https'}://${withScheme}`;
  }
  try {
    const parsed = new URL(withScheme);
    let pathname = parsed.pathname.replace(/\/+$/, '');
    if (/\/api(\/.*)?$/i.test(pathname)) {
      pathname = pathname.replace(/\/api(\/.*)?$/i, '');
    }
    return `${parsed.origin}${pathname}`;
  } catch {
    return withScheme.replace(/\/+$/, '');
  }
}

function loadInitialServerUrl(): string {
  try {
    const saved = localStorage.getItem(SERVER_URL_STORAGE_KEY);
    if (saved !== null && saved.trim() !== '') {
      return normalizeServerBaseUrl(saved);
    }
  } catch {
    // Ignore storage read errors
  }
  return detectStandaloneShell() && DEFAULT_APK_SERVER_URL
    ? normalizeServerBaseUrl(DEFAULT_APK_SERVER_URL)
    : '';
}

function createInitialPersistedState(): PersistedState {
  const now = Date.now();
  return {
    activeMemberId: null,
    appearanceMode: 'system',
    settings: createDefaultSystemSettings(now),
    members: createDefaultWorkshopMembers(now),
    invites: [],
    technicians: createDefaultTechnicians(now),
    templates: createDefaultServiceTemplates(now),
    catalogItems: [...RESHOES_MASTER_CATALOG],
    inventoryItems: [...DEFAULT_INVENTORY_ITEMS],
    inventoryMovements: [],
    orders: [],
    shoes: [],
    assignments: [],
    workPhotos: [],
    orderPhotos: [],
    qcInspections: [],
    earnings: [],
    payrolls: [],
    payrollPayments: [],
    adjustments: [],
    archiveBatches: [],
    auditLogs: [],
    operatingExpenses: [],
    otherFinancialEntries: [],
    ownerTarget: createDefaultOwnerTarget(now),
    financialSnapshots: [],
    printerSettings: createDefaultPrinterSettings(now),
    whatsappTemplates: createDefaultWhatsAppTemplates(now),
    whatsappLogs: [],
    stageHistory: [],
    notifications: [],
    queueOverrides: [],
    productionAuditLogs: [],
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = createInitialPersistedState();
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      ownerTarget: { ...defaults.ownerTarget, ...(parsed.ownerTarget ?? {}) },
      printerSettings: { ...defaults.printerSettings, ...(parsed.printerSettings ?? {}) },
      templates: parsed.templates?.length ? parsed.templates : defaults.templates,
      catalogItems: parsed.catalogItems?.length ? parsed.catalogItems : defaults.catalogItems,
      inventoryItems: parsed.inventoryItems?.length ? parsed.inventoryItems : defaults.inventoryItems,
      whatsappTemplates: parsed.whatsappTemplates?.length ? parsed.whatsappTemplates : defaults.whatsappTemplates,
      members: parsed.members?.length ? parsed.members : defaults.members,
      technicians: parsed.technicians?.length ? parsed.technicians : defaults.technicians,
      notifications: parsed.notifications ?? [],
      queueOverrides: parsed.queueOverrides ?? [],
      productionAuditLogs: parsed.productionAuditLogs ?? [],
    };
  } catch {
    return createInitialPersistedState();
  }
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface ReShoesContextValue {
  state: PersistedState;
  activeMember: WorkshopMember | null;
  activeTechnician: Technician | null;
  isManager: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isTechnician: boolean;
  currentScreen: AppScreenId;
  setCurrentScreen: (screen: AppScreenId) => void;
  highlightedShoeId: string | null;
  setHighlightedShoeId: (shoeId: string | null) => void;
  connectionStatus: RealtimeConnectionStatus;
  lastSyncedAt: number | null;
  serverUrl: string;
  isStandaloneApp: boolean;
  setServerUrl: (url: string) => string;
  testServerConnection: (candidateUrl?: string) => Promise<{ ok: boolean; latencyMs?: number; normalizedUrl?: string; error?: string }>;
  refreshFromServer: () => Promise<void>;
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  setAppearanceMode: (mode: AppearanceMode) => void;

  loginAsMember: (memberId: string, pinAttempt?: string) => boolean;
  logout: () => void;
  inviteWorkshopMember: (payload: {
    email: string;
    displayName: string;
    role: AppRole;
    slotCode: string;
    linkedTechnicianId?: string | null;
    pinCode?: string;
  }) => ActionResult;
  toggleMemberActive: (memberId: string) => void;
  deleteInvite: (inviteId: string) => void;
  deleteMember: (memberId: string) => void;

  createOrderWithShoes: (params: {
    customerName: string;
    customerPhone?: string;
    notes?: string;
    deadlineHours: number;
    shoes: NewShoeInput[];
    billing: PosOrderBillingInput;
    initialPhotos?: Array<{
      dataUrl: string;
      sizeBytes: number;
      docType: OrderPhotoDocType;
      caption?: string;
      targetShoeIndex?: number | null;
      isPrimary?: boolean;
    }>;
  }) => Promise<{ ok: boolean; order?: Order; shoes?: Shoe[]; error?: string }>;
  recordOrderPosPayment: (orderId: string, additionalPaidRp: number, method: string) => Promise<void>;
  updateShoeFinancials: (shoeId: string, posPriceRp: number, directMaterialCostRp: number) => Promise<void>;
  addPhotosToOrder: (
    orderId: string,
    photos: Array<{
      dataUrl: string;
      sizeBytes: number;
      docType: OrderPhotoDocType;
      caption?: string;
      shoeId?: string | null;
    }>
  ) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;

  claimAssignment: (assignmentId: string, technicianId?: string) => Promise<ActionResult>;
  startAssignment: (assignmentId: string) => Promise<ActionResult>;
  uploadWorkPhoto: (params: {
    assignmentId: string;
    photoType: PhotoType;
    imageDataUrl: string;
    fileSizeBytes: number;
    caption?: string;
  }) => Promise<ActionResult>;
  submitToQc: (assignmentId: string, workNotes: string) => Promise<{ ok: boolean; autoApproved?: boolean; error?: string }>;
  reassignAssignment: (assignmentId: string, technicianId: string, reason?: string) => Promise<ActionResult>;
  processQcInspection: (params: {
    assignmentId: string;
    approved: boolean;
    notes?: string;
    rejectionReason?: string;
    targetStageId?: string;
  }) => Promise<ActionResult>;

  supervisorOverrideQueue: (params: { assignmentId: string; newQueueNumber: number; reason: string }) => Promise<ActionResult>;
  supervisorHoldRelease: (params: { shoeId: string; queueStatus: ShoeQueueStatus; reason: string }) => Promise<ActionResult>;

  myNotifications: ProductionNotification[];
  unreadNotificationCount: number;
  markNotificationsRead: (notificationIds?: string[]) => Promise<void>;
  scanOverdueAlerts: () => Promise<void>;

  generateMonthlyPayroll: (periodMonth: string) => void;
  advancePayrollStatus: (payrollId: string, nextStatus: PayrollStatus) => void;
  addFinancialAdjustment: (payrollId: string, amountRp: number, reason: string) => void;
  recordPayrollPayment: (params: {
    payrollId: string;
    amountRp: number;
    method: string;
    referenceNote?: string;
    receiptImageDataUrl?: string | null;
  }) => void;

  saveServiceTemplate: (template: ServiceTemplate) => void;
  saveCatalogItem: (item: MasterServiceItem) => void;
  deleteCatalogItem: (catalogCode: string) => void;
  saveInventoryItem: (item: InventoryItem) => void;
  recordInventoryMovement: (params: {
    itemId: string;
    movementType: InventoryMovementType;
    quantity: number;
    unitCostRp?: number;
    notes?: string;
  }) => void;
  deleteInventoryItem: (itemId: string) => void;
  saveTechnician: (tech: Technician) => void;
  updateSystemSettings: (patch: Partial<SystemSettings>) => void;

  savePrinterSettings: (settings: PrinterReceiptSettings) => void;
  saveWhatsAppTemplate: (template: WhatsAppTemplate) => void;
  recordWhatsAppLog: (log: Omit<WhatsAppMessageLog, 'id' | 'createdAt' | 'sentById' | 'sentByName'>) => void;
  approvePendingWhatsAppLog: (logId: string) => void;

  computeDryRunSummary: () => DryRunResetSummary;
  generateArchiveBatch: (startMonth: string, endMonth: string) => ArchiveBatch | null;
  verifyArchiveBatch: (batchId: string) => void;
  approveArchiveBatch: (batchId: string) => void;
  executeArchiveReset: (batchId: string) => void;
  executeMonthlyBatchReset: (orderIds: string[]) => void;

  ownerPeriodFilter: FinancialPeriodFilter;
  setOwnerPeriodFilter: (f: FinancialPeriodFilter) => void;
  ownerCustomStartMillis: number | null;
  ownerCustomEndMillis: number | null;
  setOwnerCustomRange: (start: number | null, end: number | null) => void;
  ownerAnalytics: OwnerFinancialAnalytics;
  saveOpex: (opex: Omit<OperatingExpense, 'id' | 'createdAt' | 'updatedAt' | 'createdById' | 'createdByName'> & { id?: string }) => void;
  updateOpexStatus: (opexId: string, status: OpexStatus) => void;
  deleteOpex: (opexId: string) => void;
  saveOwnerTarget: (target: Partial<OwnerFinancialTarget>) => void;
  saveOtherFinancialEntry: (entry: Omit<OtherFinancialEntry, 'id' | 'createdAt' | 'createdById' | 'createdByName'> & { id?: string }) => void;
  deleteOtherFinancialEntry: (entryId: string) => void;
  lockFinancialSnapshot: () => void;
  aiNarrativeState: AiNarrativeState;
  runAiFinancialAnalysis: () => Promise<void>;

  loadDemoWorkshopData: () => Promise<void>;
  clearAllOperationalData: () => Promise<void>;
}

const ReShoesContext = createContext<ReShoesContextValue | null>(null);

export const ReShoesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [currentScreen, setCurrentScreen] = useState<AppScreenId>('dashboard');
  const [highlightedShoeId, setHighlightedShoeId] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<RealtimeConnectionStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [ownerPeriodFilter, setOwnerPeriodFilter] = useState<FinancialPeriodFilter>('THIS_MONTH');
  const [ownerCustomStartMillis, setOwnerCustomStartMillis] = useState<number | null>(null);
  const [ownerCustomEndMillis, setOwnerCustomEndMillis] = useState<number | null>(null);
  const [aiNarrativeState, setAiNarrativeState] = useState<AiNarrativeState>({ status: 'idle' });
  const [serverUrl, setServerUrlState] = useState<string>(() => loadInitialServerUrl());
  const isStandaloneApp = useMemo(() => detectStandaloneShell(), []);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const serverUrlRef = useRef(serverUrl);
  useEffect(() => {
    serverUrlRef.current = serverUrl;
  }, [serverUrl]);

  const buildApiUrl = useCallback((path: string) => {
    const base = normalizeServerBaseUrl(serverUrlRef.current);
    return base ? `${base}${path}` : path;
  }, []);

  const buildWsUrl = useCallback(() => {
    const base = normalizeServerBaseUrl(serverUrlRef.current);
    if (base) {
      return `${base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:')}/ws`;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }, []);

  const applyServerSnapshot = useCallback((snapshot: Partial<PersistedState> & { serverTimestamp?: number }) => {
    setState((prev) => ({
      ...prev,
      settings: snapshot.settings ?? prev.settings,
      members: snapshot.members ?? prev.members,
      invites: snapshot.invites ?? prev.invites,
      technicians: snapshot.technicians ?? prev.technicians,
      templates: snapshot.templates ?? prev.templates,
      catalogItems: snapshot.catalogItems ?? prev.catalogItems,
      inventoryItems: snapshot.inventoryItems ?? prev.inventoryItems,
      inventoryMovements: snapshot.inventoryMovements ?? prev.inventoryMovements,
      orders: snapshot.orders ?? prev.orders,
      shoes: snapshot.shoes ?? prev.shoes,
      assignments: snapshot.assignments ?? prev.assignments,
      workPhotos: snapshot.workPhotos ?? prev.workPhotos,
      orderPhotos: snapshot.orderPhotos ?? prev.orderPhotos,
      qcInspections: snapshot.qcInspections ?? prev.qcInspections,
      earnings: snapshot.earnings ?? prev.earnings,
      payrolls: snapshot.payrolls ?? prev.payrolls,
      payrollPayments: snapshot.payrollPayments ?? prev.payrollPayments,
      adjustments: snapshot.adjustments ?? prev.adjustments,
      archiveBatches: snapshot.archiveBatches ?? prev.archiveBatches,
      auditLogs: snapshot.auditLogs ?? prev.auditLogs,
      operatingExpenses: snapshot.operatingExpenses ?? prev.operatingExpenses,
      otherFinancialEntries: snapshot.otherFinancialEntries ?? prev.otherFinancialEntries,
      ownerTarget: snapshot.ownerTarget ?? prev.ownerTarget,
      financialSnapshots: snapshot.financialSnapshots ?? prev.financialSnapshots,
      printerSettings: snapshot.printerSettings ?? prev.printerSettings,
      whatsappTemplates: snapshot.whatsappTemplates ?? prev.whatsappTemplates,
      whatsappLogs: snapshot.whatsappLogs ?? prev.whatsappLogs,
      stageHistory: snapshot.stageHistory ?? prev.stageHistory,
      notifications: snapshot.notifications ?? prev.notifications,
      queueOverrides: snapshot.queueOverrides ?? prev.queueOverrides,
      productionAuditLogs: snapshot.productionAuditLogs ?? prev.productionAuditLogs,
    }));
    setLastSyncedAt(snapshot.serverTimestamp ?? Date.now());
  }, []);

  const refreshFromServer = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setConnectionStatus('offline');
      return;
    }
    if (isStandaloneApp && !normalizeServerBaseUrl(serverUrlRef.current)) {
      setConnectionStatus('offline');
      return;
    }
    try {
      const res = await fetch(buildApiUrl('/api/state'));
      if (!res.ok) throw new Error('HTTP error');
      const data = (await res.json()) as { snapshot?: Partial<PersistedState> & { serverTimestamp?: number } };
      if (data.snapshot) {
        applyServerSnapshot(data.snapshot);
        setConnectionStatus('online');
      }
    } catch {
      setConnectionStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
    }
  }, [applyServerSnapshot, buildApiUrl, isStandaloneApp]);

  // Initial HTTP fetch + single managed WebSocket subscription with clean reconnect
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let unmounted = false;
    let retryDelayMs = 1500;

    const connectWs = () => {
      if (unmounted) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setConnectionStatus('offline');
        return;
      }
      if (isStandaloneApp && !normalizeServerBaseUrl(serverUrlRef.current)) {
        setConnectionStatus('offline');
        return;
      }
      const url = buildWsUrl();

      try {
        ws = new WebSocket(url);
        ws.onopen = () => {
          retryDelayMs = 1500;
          setConnectionStatus('online');
        };
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as {
              type?: string;
              snapshot?: Partial<PersistedState> & { serverTimestamp?: number };
            };
            if (msg.type === 'state:sync' && msg.snapshot) {
              applyServerSnapshot(msg.snapshot);
            }
          } catch {
            // Ignore malformed message
          }
        };
        ws.onclose = () => {
          if (unmounted) return;
          setConnectionStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
          reconnectTimer = setTimeout(() => {
            retryDelayMs = Math.min(6000, retryDelayMs + 1000);
            connectWs();
          }, retryDelayMs);
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        setConnectionStatus('offline');
      }
    };

    const initialTimer = setTimeout(() => {
      void refreshFromServer();
      connectWs();
    }, 0);

    const handleOnline = () => {
      void refreshFromServer();
      if (!ws || ws.readyState === WebSocket.CLOSED) {
        connectWs();
      }
    };
    const handleOffline = () => {
      setConnectionStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unmounted = true;
      clearTimeout(initialTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      ws?.close();
    };
  }, [applyServerSnapshot, buildWsUrl, isStandaloneApp, refreshFromServer, serverUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => {
      if (dark) root.classList.add('dark');
      else root.classList.remove('dark');
    };

    if (state.appearanceMode === 'dark') {
      apply(true);
      return;
    }
    if (state.appearanceMode === 'light') {
      apply(false);
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [state.appearanceMode]);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId && m.active) ?? null,
    [state.members, state.activeMemberId]
  );

  const activeTechnician = useMemo(() => {
    if (!activeMember) return null;
    if (activeMember.linkedTechnicianId) {
      return state.technicians.find((t) => t.id === activeMember.linkedTechnicianId) ?? null;
    }
    return state.technicians.find((t) => t.linkedAccountId === activeMember.id) ?? null;
  }, [activeMember, state.technicians]);

  const isOwner = activeMember?.role === 'OWNER';
  const isAdmin = activeMember?.role === 'ADMIN' || activeMember?.role === 'QC_INSPECTOR';
  const isManager = isOwner || isAdmin;
  const isTechnician = activeMember?.role === 'TECHNICIAN';

  const setServerUrl = useCallback(
    (nextUrl: string) => {
      const normalized = normalizeServerBaseUrl(nextUrl);
      serverUrlRef.current = normalized;
      setServerUrlState(normalized);
      try {
        if (normalized) {
          localStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
        } else {
          localStorage.removeItem(SERVER_URL_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      showToast(
        normalized
          ? `Server workshop diatur ke ${normalized}`
          : isStandaloneApp
            ? 'URL server dikosongkan (mode lokal APK).'
            : 'Menggunakan server bawaan (same-origin).',
        'info'
      );
      void refreshFromServer();
      return normalized;
    },
    [isStandaloneApp, refreshFromServer, showToast]
  );

  const testServerConnection = useCallback(
    async (
      candidateUrl?: string
    ): Promise<{ ok: boolean; latencyMs?: number; normalizedUrl?: string; error?: string }> => {
      const targetBase = normalizeServerBaseUrl(candidateUrl ?? serverUrlRef.current);
      if (isStandaloneApp && !targetBase) {
        return {
          ok: false,
          error: 'Masukkan URL server workshop terlebih dahulu (contoh: http://192.168.1.10:3000 atau https://server-anda.com).',
        };
      }
      const endpoint = targetBase ? `${targetBase}/api/health` : '/api/health';
      const started = Date.now();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(endpoint, { method: 'GET', signal: controller.signal });
        if (!res.ok) {
          return {
            ok: false,
            normalizedUrl: targetBase,
            error: `Server merespons HTTP ${res.status} pada /api/health. Pastikan URL mengarah ke server ReShoes.`,
          };
        }
        const json = (await res.json()) as { ok?: boolean };
        if (!json.ok) {
          return {
            ok: false,
            normalizedUrl: targetBase,
            error: 'Respons /api/health tidak valid (bukan server ReShoes).',
          };
        }
        return { ok: true, normalizedUrl: targetBase, latencyMs: Date.now() - started };
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return { ok: false, normalizedUrl: targetBase, error: 'Timeout 5 detik saat menghubungi server.' };
        }
        const netBridge = (
          window as unknown as {
            __RESHOES_NET_BRIDGE__?: { probeHealth?: (u: string) => string };
          }
        ).__RESHOES_NET_BRIDGE__;
        if (netBridge?.probeHealth && targetBase) {
          try {
            const probeRaw = netBridge.probeHealth(endpoint);
            const probe = JSON.parse(probeRaw) as {
              ok?: boolean;
              statusCode?: number;
              location?: string;
              corsOrigin?: string;
              errorType?: string;
              errorMessage?: string;
            };
            if (probe.statusCode && [301, 302, 303, 307, 308].includes(probe.statusCode)) {
              const loc = probe.location || '';
              if (loc.includes('__cookie_check') || loc.includes('accounts.google.com')) {
                return {
                  ok: false,
                  normalizedUrl: targetBase,
                  error: `URL preview privat memerlukan login browser (HTTP ${probe.statusCode}). Gunakan server publik (Cloud Run) atau IP lokal workshop (mis. http://192.168.1.10:3000).`,
                };
              }
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: `Server mengalihkan permintaan (HTTP ${probe.statusCode}). Gunakan URL tujuan akhir secara langsung.`,
              };
            }
            if (probe.statusCode === 404) {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: 'Server merespons HTTP 404 pada /api/health. Pastikan URL server ReShoes benar dan aktif.',
              };
            }
            if (probe.statusCode && probe.statusCode >= 400) {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: `Server merespons HTTP ${probe.statusCode}.`,
              };
            }
            if (probe.statusCode === 200) {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error:
                  'Server terjangkau, namun WebView memblokir akses lintas-origin (CORS / Private Network Access). Pastikan backend ReShoes sudah diperbarui.',
              };
            }
            if (probe.errorType === 'UnknownHostException') {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: 'Host/domain server tidak ditemukan (DNS gagal). Periksa penulisan URL atau koneksi internet.',
              };
            }
            if (probe.errorType === 'ConnectException') {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error:
                  'Koneksi ditolak oleh server/port tersebut. Pastikan server ReShoes berjalan dan perangkat berada di jaringan Wi-Fi yang sama.',
              };
            }
            if (probe.errorType === 'SocketTimeoutException') {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: 'Timeout menghubungi server. Periksa firewall atau alamat IP/port server.',
              };
            }
            if (probe.errorType?.includes('SSL')) {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: 'Sertifikat SSL/HTTPS server tidak valid atau tidak cocok dengan domain.',
              };
            }
            if (probe.errorMessage) {
              return {
                ok: false,
                normalizedUrl: targetBase,
                error: `Gagal terhubung: ${probe.errorMessage}`,
              };
            }
          } catch {
            // Fall back to generic message below
          }
        }
        return {
          ok: false,
          normalizedUrl: targetBase,
          error:
            'Tidak dapat terhubung ke server tersebut (periksa alamat URL, koneksi Wi-Fi/internet, firewall, atau pastikan server ReShoes sedang aktif).',
        };
      } finally {
        clearTimeout(timeout);
      }
    },
    [isStandaloneApp]
  );

  const apiRequest = useCallback(
    async <T,>(
      url: string,
      options?: { method?: string; body?: unknown; actorOverrideId?: string }
    ): Promise<{ ok: boolean; data?: T; error?: string }> => {
      if (isStandaloneApp && !normalizeServerBaseUrl(serverUrlRef.current)) {
        return {
          ok: false,
          error: 'URL server workshop belum dikonfigurasi pada aplikasi APK. Simpan URL server terlebih dahulu.',
        };
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return {
          ok: false,
          error: 'Koneksi internet terputus. Perubahan antrean produksi membutuhkan konfirmasi server agar aturan FIFO tetap aman.',
        };
      }
      const actorId = options?.actorOverrideId ?? stateRef.current.activeMemberId ?? '';
      try {
        const res = await fetch(buildApiUrl(url), {
          method: options?.method ?? 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-actor-id': actorId,
          },
          body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
        const json = (await res.json()) as T & { error?: string; snapshot?: Partial<PersistedState> & { serverTimestamp?: number } };
        if (!res.ok) {
          return { ok: false, error: json.error || `Gagal memproses permintaan (HTTP ${res.status}).` };
        }
        if (json.snapshot) {
          applyServerSnapshot(json.snapshot);
        }
        setConnectionStatus('online');
        return { ok: true, data: json };
      } catch {
        setConnectionStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
        return {
          ok: false,
          error: 'Gagal terhubung ke server produksi. Periksa URL server & jaringan lalu coba ulang.',
        };
      }
    },
    [applyServerSnapshot, buildApiUrl, isStandaloneApp]
  );

  const syncKvPatchToServer = useCallback(
    (
      patch: Partial<PersistedState>,
      auditEntry?: { action: string; entityType: string; entityId: string; details: string },
      actorOverrideId?: string
    ) => {
      if (isStandaloneApp && !normalizeServerBaseUrl(serverUrlRef.current)) return;
      const actorId = actorOverrideId ?? stateRef.current.activeMemberId;
      if (!actorId) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      fetch(buildApiUrl('/api/state/sync'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-actor-id': actorId,
        },
        body: JSON.stringify({ patch, auditEntry }),
      })
        .then(async (r) => {
          const data = (await r.json()) as {
            snapshot?: Partial<PersistedState> & { serverTimestamp?: number };
            error?: string;
          };
          if (!r.ok) {
            throw new Error(data.error || `Gagal menyimpan perubahan (HTTP ${r.status}).`);
          }
          if (data.snapshot) {
            applyServerSnapshot(data.snapshot);
            setConnectionStatus('online');
          }
        })
        .catch((err) => {
          if (err instanceof Error && err.message) {
            // Keep UI responsive; toast only when server explicitly returned an error
            if (err.message.startsWith('Gagal')) {
              setToasts((prev) => [...prev.slice(-3), { id: generateId('toast'), message: err.message, tone: 'error' }]);
            }
          }
        });
    },
    [applyServerSnapshot, buildApiUrl, isStandaloneApp]
  );

  const makeAudit = useCallback(
    (prev: PersistedState, action: string, entityType: string, entityId: string, details: string): AuditLog => {
      const actor = prev.members.find((m) => m.id === prev.activeMemberId);
      return {
        id: generateId('audit'),
        actorId: actor?.id ?? 'system',
        actorName: actor?.displayName ?? 'Sistem ReShoes',
        actorRole: actor?.role ?? 'OWNER',
        action,
        entityType,
        entityId,
        details,
        createdAt: Date.now(),
      };
    },
    []
  );

  const setAppearanceMode = useCallback((mode: AppearanceMode) => {
    setState((prev) => ({ ...prev, appearanceMode: mode }));
  }, []);

  const loginAsMember = useCallback(
    (memberId: string, pinAttempt?: string) => {
      const target = stateRef.current.members.find((m) => m.id === memberId);
      if (!target || !target.active) {
        showToast('Akun workshop tidak aktif atau tidak ditemukan.', 'error');
        return false;
      }
      if (pinAttempt !== undefined && pinAttempt.trim() !== '' && pinAttempt.trim() !== target.pinCode) {
        showToast('PIN 6-digit tidak cocok.', 'error');
        return false;
      }
      setState((prev) => {
        const nextAudit = makeAudit(
          { ...prev, activeMemberId: target.id },
          'LOGIN',
          'WorkshopMember',
          target.id,
          `Masuk sebagai ${target.displayName} (${target.role})`
        );
        return {
          ...prev,
          activeMemberId: target.id,
          auditLogs: [nextAudit, ...prev.auditLogs],
        };
      });
      setCurrentScreen(target.role === 'TECHNICIAN' ? 'production_queue' : 'dashboard');
      showToast(`Selamat datang, ${target.displayName}`, 'success');
      syncKvPatchToServer(
        {},
        {
          action: 'LOGIN',
          entityType: 'WorkshopMember',
          entityId: target.id,
          details: `Masuk sebagai ${target.displayName} (${target.role})`,
        },
        target.id
      );
      return true;
    },
    [showToast, makeAudit, syncKvPatchToServer]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, activeMemberId: null }));
    setCurrentScreen('dashboard');
  }, []);

  const inviteWorkshopMember = useCallback<ReShoesContextValue['inviteWorkshopMember']>(
    (payload) => {
      const activeCount = state.members.filter((m) => m.active).length;
      if (activeCount >= WORKSHOP_CLOUD_CONSTANTS.MAX_ACTIVE_ACCOUNTS) {
        return {
          ok: false,
          error: `Batas maksimal ${WORKSHOP_CLOUD_CONSTANTS.MAX_ACTIVE_ACCOUNTS} akun workshop aktif telah tercapai.`,
        };
      }
      const now = Date.now();
      const id = generateId('mem');
      const newMember: WorkshopMember = {
        id,
        uid: id,
        email: payload.email.trim().toLowerCase(),
        displayName: payload.displayName.trim(),
        role: payload.role,
        slotCode: payload.slotCode.trim().toUpperCase(),
        linkedTechnicianId: payload.linkedTechnicianId ?? null,
        pinCode: payload.pinCode?.trim() || '123456',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      const invite: WorkshopInvite = {
        id: generateId('inv'),
        email: newMember.email,
        displayName: newMember.displayName,
        role: newMember.role,
        slotCode: newMember.slotCode,
        linkedTechnicianId: newMember.linkedTechnicianId,
        active: true,
        claimedByUid: id,
        createdByUid: activeMember?.id ?? 'acc_owner',
        createdAt: now,
      };
      const nextMembers = [...state.members, newMember];
      const nextInvites = [invite, ...state.invites];
      setState((prev) => ({
        ...prev,
        members: nextMembers,
        invites: nextInvites,
        auditLogs: [
          makeAudit(prev, 'INVITE_MEMBER', 'WorkshopMember', id, `Tambah akun ${newMember.displayName} (${newMember.slotCode})`),
          ...prev.auditLogs,
        ],
      }));
      syncKvPatchToServer(
        { members: nextMembers, invites: nextInvites },
        {
          action: 'INVITE_MEMBER',
          entityType: 'WorkshopMember',
          entityId: id,
          details: `Tambah akun ${newMember.displayName} (${newMember.slotCode})`,
        }
      );
      showToast(`Akun ${newMember.displayName} berhasil ditambahkan.`, 'success');
      return { ok: true };
    },
    [state.members, state.invites, activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const toggleMemberActive = useCallback(
    (memberId: string) => {
      const now = Date.now();
      const nextMembers = stateRef.current.members.map((m) =>
        m.id === memberId ? { ...m, active: !m.active, updatedAt: now } : m
      );
      setState((prev) => ({ ...prev, members: nextMembers }));
      syncKvPatchToServer({ members: nextMembers });
    },
    [syncKvPatchToServer]
  );

  const deleteInvite = useCallback(
    (inviteId: string) => {
      const nextInvites = stateRef.current.invites.filter((i) => i.id !== inviteId);
      setState((prev) => ({ ...prev, invites: nextInvites }));
      syncKvPatchToServer({ invites: nextInvites });
    },
    [syncKvPatchToServer]
  );

  const deleteMember = useCallback(
    (memberId: string) => {
      if (memberId === activeMember?.id) {
        showToast('Tidak dapat menghapus akun yang sedang aktif.', 'warning');
        return;
      }
      const nextMembers = stateRef.current.members.filter((m) => m.id !== memberId);
      setState((prev) => ({
        ...prev,
        members: nextMembers,
        auditLogs: [makeAudit(prev, 'DELETE_MEMBER', 'WorkshopMember', memberId, 'Hapus akun slot workshop'), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { members: nextMembers },
        {
          action: 'DELETE_MEMBER',
          entityType: 'WorkshopMember',
          entityId: memberId,
          details: 'Hapus akun slot workshop',
        }
      );
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const createOrderWithShoes = useCallback<ReShoesContextValue['createOrderWithShoes']>(
    async (params) => {
      if (!params.customerName.trim() || params.shoes.length === 0) {
        return { ok: false, error: 'Nama pelanggan dan minimal 1 pasang sepatu wajib diisi.' };
      }
      const res = await apiRequest<{ order: Order; snapshot: PersistedState }>('/api/orders', {
        method: 'POST',
        body: params,
      });
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error || 'Gagal membuat order.' };
      }
      const orderShoes = res.data.snapshot.shoes.filter((s) => s.orderId === res.data!.order.id);
      showToast(`Order ${res.data.order.orderNumber} (${orderShoes.length} pasang) masuk antrean FIFO.`, 'success');
      return { ok: true, order: res.data.order, shoes: orderShoes };
    },
    [apiRequest, showToast]
  );

  const recordOrderPosPayment = useCallback(
    async (orderId: string, additionalPaidRp: number, method: string) => {
      if (additionalPaidRp <= 0) return;
      const res = await apiRequest('/api/orders/' + encodeURIComponent(orderId) + '/payment', {
        method: 'POST',
        body: { additionalPaidRp, method },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mencatat pembayaran POS.', 'error');
        return;
      }
      showToast('Pembayaran POS tercatat.', 'success');
    },
    [apiRequest, showToast]
  );

  const updateShoeFinancials = useCallback(
    async (shoeId: string, posPriceRp: number, directMaterialCostRp: number) => {
      const res = await apiRequest('/api/shoes/' + encodeURIComponent(shoeId) + '/financials', {
        method: 'PATCH',
        body: { posPriceRp, directMaterialCostRp },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal memperbarui harga & HPP sepatu.', 'error');
        return;
      }
      showToast('Harga & HPP sepatu diperbarui.', 'success');
    },
    [apiRequest, showToast]
  );

  const addPhotosToOrder = useCallback<ReShoesContextValue['addPhotosToOrder']>(
    async (orderId, photos) => {
      const res = await apiRequest('/api/orders/' + encodeURIComponent(orderId) + '/photos', {
        method: 'POST',
        body: { photos },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal menyimpan foto dokumentasi order.', 'error');
        return;
      }
      showToast(`${photos.length} foto dokumentasi order ditambahkan.`, 'success');
    },
    [apiRequest, showToast]
  );

  const deleteOrder = useCallback(
    async (orderId: string) => {
      const res = await apiRequest('/api/orders/' + encodeURIComponent(orderId), {
        method: 'DELETE',
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal menghapus order.', 'error');
        return;
      }
      showToast('Order berhasil dihapus & antrean FIFO diperbarui.', 'info');
    },
    [apiRequest, showToast]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const res = await apiRequest('/api/orders/' + encodeURIComponent(orderId) + '/status', {
        method: 'PATCH',
        body: { status },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal memperbarui status order.', 'error');
      }
    },
    [apiRequest, showToast]
  );

  const claimAssignment = useCallback(
    async (assignmentId: string, technicianId?: string): Promise<ActionResult> => {
      if (connectionStatus === 'offline') {
        const msg = 'Mode Offline: Pengambilan antrean diblokir untuk mencegah pelanggaran FIFO & double-claim.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const idempotencyKey = generateId(`claim_${assignmentId}`);
      const res = await apiRequest<{ assignment: WorkAssignment }>('/api/queue/claim', {
        method: 'POST',
        body: { assignmentId, technicianId, idempotencyKey },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mengambil antrean.', 'error');
        return { ok: false, error: res.error };
      }
      const asg = res.data?.assignment;
      showToast(
        asg ? `Antrean ${asg.shoeCode} (${asg.stageName}) berhasil diklaim.` : 'Antrean berhasil diklaim.',
        'success'
      );
      return { ok: true };
    },
    [apiRequest, connectionStatus, showToast]
  );

  const startAssignment = useCallback(
    async (assignmentId: string): Promise<ActionResult> => {
      if (connectionStatus === 'offline') {
        const msg = 'Koneksi terputus. Mulai pengerjaan harus dikonfirmasi oleh server.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const res = await apiRequest('/api/queue/start', {
        method: 'POST',
        body: { assignmentId },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal memulai pengerjaan.', 'error');
        return { ok: false, error: res.error };
      }
      showToast('Timer aktif & pengerjaan tahapan dimulai.', 'info');
      return { ok: true };
    },
    [apiRequest, connectionStatus, showToast]
  );

  const uploadWorkPhoto = useCallback<ReShoesContextValue['uploadWorkPhoto']>(
    async (params): Promise<ActionResult> => {
      if (connectionStatus === 'offline') {
        const msg = 'Koneksi terputus. Unggah foto bukti memerlukan koneksi server aktif.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const res = await apiRequest('/api/queue/photo', {
        method: 'POST',
        body: params,
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mengunggah foto bukti kerja.', 'error');
        return { ok: false, error: res.error };
      }
      showToast('Foto bukti kerja berhasil diunggah.', 'success');
      return { ok: true };
    },
    [apiRequest, connectionStatus, showToast]
  );

  const submitToQc = useCallback(
    async (assignmentId: string, workNotes: string): Promise<{ ok: boolean; autoApproved?: boolean; error?: string }> => {
      if (connectionStatus === 'offline') {
        const msg = 'Mode Offline: Penyelesaian tahapan membutuhkan verifikasi server.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const idempotencyKey = generateId(`complete_${assignmentId}`);
      const res = await apiRequest<{ autoApproved: boolean; assignment: WorkAssignment }>('/api/queue/complete', {
        method: 'POST',
        body: { assignmentId, workNotes, idempotencyKey },
      });
      if (!res.ok || !res.data) {
        showToast(res.error || 'Gagal menyelesaikan tahapan.', 'error');
        return { ok: false, error: res.error };
      }
      if (res.data.autoApproved) {
        showToast(`Tahap ${res.data.assignment.stageName} (${res.data.assignment.shoeCode}) selesai & disetujui otomatis.`, 'success');
        return { ok: true, autoApproved: true };
      }
      showToast(`Tahap ${res.data.assignment.stageName} (${res.data.assignment.shoeCode}) dikirim ke QC.`, 'success');
      return { ok: true, autoApproved: false };
    },
    [apiRequest, connectionStatus, showToast]
  );

  const reassignAssignment = useCallback(
    async (assignmentId: string, technicianId: string, reason?: string): Promise<ActionResult> => {
      const res = await apiRequest('/api/queue/supervisor/reassign', {
        method: 'POST',
        body: { assignmentId, technicianId, reason },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mengalihkan PIC tahapan.', 'error');
        return { ok: false, error: res.error };
      }
      showToast('PIC teknisi berhasil dialihkan & tercatat di audit log.', 'success');
      return { ok: true };
    },
    [apiRequest, showToast]
  );

  const processQcInspection = useCallback<ReShoesContextValue['processQcInspection']>(
    async (params): Promise<ActionResult> => {
      const res = await apiRequest('/api/queue/qc', {
        method: 'POST',
        body: params,
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal memproses keputusan QC.', 'error');
        return { ok: false, error: res.error };
      }
      showToast(
        params.approved ? 'QC disetujui & upah teknisi diterbitkan.' : 'Order dikembalikan untuk Rework.',
        params.approved ? 'success' : 'warning'
      );
      return { ok: true };
    },
    [apiRequest, showToast]
  );

  const supervisorOverrideQueue = useCallback<ReShoesContextValue['supervisorOverrideQueue']>(
    async (params): Promise<ActionResult> => {
      const res = await apiRequest('/api/queue/supervisor/override', {
        method: 'POST',
        body: params,
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal melakukan override antrean.', 'error');
        return { ok: false, error: res.error };
      }
      showToast(`Urutan antrean diperbarui ke #${params.newQueueNumber} & dicatat di audit log.`, 'success');
      return { ok: true };
    },
    [apiRequest, showToast]
  );

  const supervisorHoldRelease = useCallback<ReShoesContextValue['supervisorHoldRelease']>(
    async (params): Promise<ActionResult> => {
      const res = await apiRequest('/api/queue/supervisor/hold', {
        method: 'POST',
        body: params,
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal memperbarui status penahanan order.', 'error');
        return { ok: false, error: res.error };
      }
      showToast(
        params.queueStatus === 'ACTIVE' ? 'Order dibuka kembali ke antrean aktif.' : `Status order diubah ke ${params.queueStatus}.`,
        params.queueStatus === 'ACTIVE' ? 'success' : 'warning'
      );
      return { ok: true };
    },
    [apiRequest, showToast]
  );

  const myNotifications = useMemo(() => {
    if (!activeMember) return [];
    return state.notifications
      .filter((n) => n.userId === activeMember.id)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.notifications, activeMember]);

  const unreadNotificationCount = useMemo(
    () => myNotifications.filter((n) => !n.isRead).length,
    [myNotifications]
  );

  const markNotificationsRead = useCallback(
    async (notificationIds?: string[]) => {
      await apiRequest('/api/notifications/read', {
        method: 'POST',
        body: { notificationIds },
      });
    },
    [apiRequest]
  );

  const scanOverdueAlerts = useCallback(async () => {
    await apiRequest('/api/queue/scan-alerts', { method: 'POST' });
  }, [apiRequest]);

  const generateMonthlyPayroll = useCallback(
    async (periodMonth: string) => {
      const res = await apiRequest<{ generatedCount: number }>('/api/payroll/generate', {
        method: 'POST',
        body: { periodMonth },
      });
      if (!res.ok) {
        showToast(res.error || `Gagal generate payroll periode ${periodMonth}.`, 'error');
        return;
      }
      if ((res.data?.generatedCount ?? 0) === 0) {
        showToast(`Belum ada upah teknisi yang terbit pada periode ${periodMonth}.`, 'warning');
        return;
      }
      showToast(`Payroll periode ${periodMonth} berhasil digenerate/diperbarui.`, 'success');
    },
    [apiRequest, showToast]
  );

  const advancePayrollStatus = useCallback(
    (payrollId: string, nextStatus: PayrollStatus) => {
      const now = Date.now();
      const nextPayrolls = stateRef.current.payrolls.map((p) =>
        p.id === payrollId
          ? {
              ...p,
              status: nextStatus,
              approvedById: nextStatus === 'APPROVED' ? activeMember?.id ?? p.approvedById : p.approvedById,
              updatedAt: now,
            }
          : p
      );
      setState((prev) => ({
        ...prev,
        payrolls: nextPayrolls,
        auditLogs: [
          makeAudit(prev, 'UPDATE_PAYROLL_STATUS', 'Payroll', payrollId, `Status payroll -> ${nextStatus}`),
          ...prev.auditLogs,
        ],
      }));
      syncKvPatchToServer(
        { payrolls: nextPayrolls },
        {
          action: 'UPDATE_PAYROLL_STATUS',
          entityType: 'Payroll',
          entityId: payrollId,
          details: `Status payroll -> ${nextStatus}`,
        }
      );
      showToast(`Status payroll diperbarui ke ${nextStatus}.`, 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const addFinancialAdjustment = useCallback(
    (payrollId: string, amountRp: number, reason: string) => {
      const now = Date.now();
      const payroll = stateRef.current.payrolls.find((p) => p.id === payrollId);
      if (!payroll) return;
      const adj: FinancialAdjustment = {
        id: generateId('adj'),
        payrollId,
        technicianId: payroll.technicianId,
        technicianName: payroll.technicianName,
        periodMonth: payroll.periodMonth,
        amountRp,
        reason: reason.trim(),
        createdById: activeMember?.id ?? 'system',
        createdByName: activeMember?.displayName ?? 'Owner',
        createdAt: now,
      };
      const newAdjTotal = payroll.adjustmentTotalRp + amountRp;
      const net = Math.max(0, payroll.grossEarningsRp + newAdjTotal);
      const outstanding = Math.max(0, net - payroll.totalPaidRp);
      const nextAdjustments = [adj, ...stateRef.current.adjustments];
      const nextPayrolls = stateRef.current.payrolls.map((p) =>
        p.id === payrollId ? { ...p, adjustmentTotalRp: newAdjTotal, outstandingRp: outstanding, updatedAt: now } : p
      );
      const details = `${payroll.technicianName} adjustment Rp${amountRp.toLocaleString('id-ID')} (${reason})`;
      setState((prev) => ({
        ...prev,
        adjustments: nextAdjustments,
        payrolls: nextPayrolls,
        auditLogs: [makeAudit(prev, 'PAYROLL_ADJUSTMENT', 'Payroll', payrollId, details), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { adjustments: nextAdjustments, payrolls: nextPayrolls },
        {
          action: 'PAYROLL_ADJUSTMENT',
          entityType: 'Payroll',
          entityId: payrollId,
          details,
        }
      );
      showToast('Penyesuaian (bonus/potongan) payroll dicatat.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const recordPayrollPayment = useCallback<ReShoesContextValue['recordPayrollPayment']>(
    async (params) => {
      const res = await apiRequest('/api/payroll/payment', {
        method: 'POST',
        body: params,
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mencatat pembayaran gaji teknisi.', 'error');
        return;
      }
      showToast('Pembayaran gaji teknisi berhasil dicatat.', 'success');
    },
    [apiRequest, showToast]
  );

  const saveServiceTemplate = useCallback(
    (template: ServiceTemplate) => {
      const now = Date.now();
      const exists = stateRef.current.templates.some((t) => t.id === template.id);
      const nextTpl: ServiceTemplate = {
        ...template,
        version: exists ? template.version + 1 : template.version,
        updatedAt: now,
      };
      const nextTemplates = exists
        ? stateRef.current.templates.map((t) => (t.id === template.id ? nextTpl : t))
        : [...stateRef.current.templates, nextTpl];
      setState((prev) => ({
        ...prev,
        templates: nextTemplates,
        auditLogs: [
          makeAudit(prev, 'SAVE_TEMPLATE', 'ServiceTemplate', template.id, `Simpan template ${template.name}`),
          ...prev.auditLogs,
        ],
      }));
      syncKvPatchToServer(
        { templates: nextTemplates },
        {
          action: 'SAVE_TEMPLATE',
          entityType: 'ServiceTemplate',
          entityId: template.id,
          details: `Simpan template ${template.name}`,
        }
      );
      showToast(`Template layanan ${template.name} disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const saveCatalogItem = useCallback(
    (item: MasterServiceItem) => {
      const exists = stateRef.current.catalogItems.some((c) => c.catalogCode === item.catalogCode);
      const next = (exists
        ? stateRef.current.catalogItems.map((c) => (c.catalogCode === item.catalogCode ? item : c))
        : [...stateRef.current.catalogItems, item]
      ).sort((a, b) => a.sortOrder - b.sortOrder);
      setState((prev) => ({
        ...prev,
        catalogItems: next,
        auditLogs: [
          makeAudit(prev, 'SAVE_CATALOG', 'MasterServiceItem', item.catalogCode, `Simpan item katalog ${item.displayName}`),
          ...prev.auditLogs,
        ],
      }));
      syncKvPatchToServer(
        { catalogItems: next },
        {
          action: 'SAVE_CATALOG',
          entityType: 'MasterServiceItem',
          entityId: item.catalogCode,
          details: `Simpan item katalog ${item.displayName}`,
        }
      );
      showToast(`Item katalog "${item.displayName}" disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const deleteCatalogItem = useCallback(
    (catalogCode: string) => {
      const next = stateRef.current.catalogItems.filter((c) => c.catalogCode !== catalogCode);
      setState((prev) => ({ ...prev, catalogItems: next }));
      syncKvPatchToServer({ catalogItems: next });
      showToast('Item katalog dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveInventoryItem = useCallback(
    (item: InventoryItem) => {
      const now = Date.now();
      const exists = stateRef.current.inventoryItems.some((i) => i.id === item.id);
      const nextItem = { ...item, updatedAt: now };
      const nextInventoryItems = exists
        ? stateRef.current.inventoryItems.map((i) => (i.id === item.id ? nextItem : i))
        : [...stateRef.current.inventoryItems, nextItem];
      setState((prev) => ({
        ...prev,
        inventoryItems: nextInventoryItems,
        auditLogs: [makeAudit(prev, 'SAVE_INVENTORY', 'InventoryItem', item.id, `Simpan SKU ${item.name}`), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { inventoryItems: nextInventoryItems },
        {
          action: 'SAVE_INVENTORY',
          entityType: 'InventoryItem',
          entityId: item.id,
          details: `Simpan SKU ${item.name}`,
        }
      );
      showToast(`SKU "${item.name}" disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const recordInventoryMovement = useCallback<ReShoesContextValue['recordInventoryMovement']>(
    (params) => {
      const now = Date.now();
      const item = stateRef.current.inventoryItems.find((i) => i.id === params.itemId);
      if (!item) return;
      const delta =
        params.movementType === 'STOCK_OUT_MANUAL' || params.movementType === 'STOCK_OUT_ORDER'
          ? -Math.abs(params.quantity)
          : params.movementType === 'ADJUSTMENT'
            ? params.quantity - item.currentStock
            : Math.abs(params.quantity);

      const after = params.movementType === 'ADJUSTMENT' ? params.quantity : item.currentStock + delta;

      const mov: InventoryMovement = {
        id: generateId('mov'),
        itemId: item.id,
        itemName: item.name,
        movementType: params.movementType,
        quantityDelta: delta,
        stockBefore: item.currentStock,
        stockAfter: after,
        unitCostRp: params.unitCostRp ?? item.unitCostRp,
        notes: params.notes?.trim() || null,
        actorUid: activeMember?.id ?? 'system',
        actorName: activeMember?.displayName ?? 'Admin',
        createdAt: now,
      };

      const nextInventoryItems = stateRef.current.inventoryItems.map((i) =>
        i.id === item.id
          ? { ...i, currentStock: after, unitCostRp: params.unitCostRp ?? i.unitCostRp, updatedAt: now }
          : i
      );
      const nextInventoryMovements = [mov, ...stateRef.current.inventoryMovements];
      const details = `${item.name} ${params.movementType}: ${delta >= 0 ? `+${delta}` : delta}`;

      setState((prev) => ({
        ...prev,
        inventoryItems: nextInventoryItems,
        inventoryMovements: nextInventoryMovements,
        auditLogs: [makeAudit(prev, 'INVENTORY_MOVEMENT', 'InventoryItem', item.id, details), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { inventoryItems: nextInventoryItems, inventoryMovements: nextInventoryMovements },
        {
          action: 'INVENTORY_MOVEMENT',
          entityType: 'InventoryItem',
          entityId: item.id,
          details,
        }
      );
      showToast('Mutasi stok persediaan dicatat.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const deleteInventoryItem = useCallback(
    (itemId: string) => {
      const next = stateRef.current.inventoryItems.filter((i) => i.id !== itemId);
      setState((prev) => ({ ...prev, inventoryItems: next }));
      syncKvPatchToServer({ inventoryItems: next });
      showToast('Item persediaan dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveTechnician = useCallback(
    (tech: Technician) => {
      const now = Date.now();
      const exists = stateRef.current.technicians.some((t) => t.id === tech.id);
      const nextTech = { ...tech, updatedAt: now };
      const nextTechnicians = exists
        ? stateRef.current.technicians.map((t) => (t.id === tech.id ? nextTech : t))
        : [...stateRef.current.technicians, nextTech];
      setState((prev) => ({
        ...prev,
        technicians: nextTechnicians,
        auditLogs: [
          makeAudit(prev, 'SAVE_TECHNICIAN', 'Technician', tech.id, `Simpan profil teknisi ${tech.name}`),
          ...prev.auditLogs,
        ],
      }));
      syncKvPatchToServer(
        { technicians: nextTechnicians },
        {
          action: 'SAVE_TECHNICIAN',
          entityType: 'Technician',
          entityId: tech.id,
          details: `Simpan profil teknisi ${tech.name}`,
        }
      );
      showToast(`Profil teknisi ${tech.name} disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const updateSystemSettings = useCallback(
    (patch: Partial<SystemSettings>) => {
      const nextSettings = { ...stateRef.current.settings, ...patch, updatedAt: Date.now() };
      setState((prev) => ({ ...prev, settings: nextSettings }));
      syncKvPatchToServer(
        { settings: nextSettings },
        {
          action: 'UPDATE_SETTINGS',
          entityType: 'SystemSettings',
          entityId: nextSettings.id,
          details: `Perbarui konfigurasi workshop (${nextSettings.shopName})`,
        }
      );
      showToast('Pengaturan workshop disimpan.', 'success');
    },
    [showToast, syncKvPatchToServer]
  );

  const savePrinterSettings = useCallback(
    (printerSettings: PrinterReceiptSettings) => {
      const nextPrinter = {
        ...printerSettings,
        updatedById: activeMember?.id ?? 'system',
        updatedAt: Date.now(),
      };
      setState((prev) => ({ ...prev, printerSettings: nextPrinter }));
      syncKvPatchToServer({ printerSettings: nextPrinter });
      showToast('Konfigurasi printer & kwitansi disimpan.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const saveWhatsAppTemplate = useCallback(
    (tpl: WhatsAppTemplate) => {
      const nextTemplates = stateRef.current.whatsappTemplates.map((w) =>
        w.templateKey === tpl.templateKey
          ? { ...tpl, updatedById: activeMember?.id ?? 'system', updatedAt: Date.now() }
          : w
      );
      setState((prev) => ({ ...prev, whatsappTemplates: nextTemplates }));
      syncKvPatchToServer({ whatsappTemplates: nextTemplates });
      showToast(`Template WhatsApp "${tpl.title}" diperbarui.`, 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const recordWhatsAppLog = useCallback<ReShoesContextValue['recordWhatsAppLog']>(
    (log) => {
      const entry: WhatsAppMessageLog = {
        ...log,
        id: generateId('walog'),
        sentById: activeMember?.id ?? 'system',
        sentByName: activeMember?.displayName ?? 'Admin',
        createdAt: Date.now(),
      };
      const nextLogs = [entry, ...stateRef.current.whatsappLogs];
      setState((prev) => ({ ...prev, whatsappLogs: nextLogs }));
      syncKvPatchToServer({ whatsappLogs: nextLogs });
    },
    [activeMember, syncKvPatchToServer]
  );

  const approvePendingWhatsAppLog = useCallback(
    (logId: string) => {
      const nextLogs = stateRef.current.whatsappLogs.map((l) =>
        l.id === logId ? { ...l, status: 'OPENED_IN_WHATSAPP' as WhatsAppDeliveryStatus } : l
      );
      setState((prev) => ({ ...prev, whatsappLogs: nextLogs }));
      syncKvPatchToServer({ whatsappLogs: nextLogs });
      showToast('Log pesan WhatsApp disetujui.', 'success');
    },
    [showToast, syncKvPatchToServer]
  );

  const computeDryRunSummary = useCallback((): DryRunResetSummary => {
    const completedOrders = state.orders.filter((o) => !o.archived && o.status === 'COMPLETED');
    const orderIds = new Set(completedOrders.map((o) => o.id));
    const eligibleShoes = state.shoes.filter((s) => !s.archived && orderIds.has(s.orderId));
    const eligibleAssignments = state.assignments.filter((a) => !a.archived && orderIds.has(a.orderId));
    const blockedPendingQc = state.assignments.filter((a) => !a.archived && a.status === 'PENDING_QC').length;
    const blockedRework = state.assignments.filter((a) => !a.archived && a.status === 'REWORK').length;
    const blockedUnpaidPayrolls = state.payrolls.filter((p) => p.outstandingRp > 0 || p.status !== 'PAID').length;
    const canExecute =
      completedOrders.length > 0 && blockedPendingQc === 0 && blockedRework === 0 && blockedUnpaidPayrolls === 0;
    return {
      eligibleOrders: completedOrders.length,
      eligibleShoes: eligibleShoes.length,
      eligibleAssignments: eligibleAssignments.length,
      blockedPendingQc,
      blockedRework,
      blockedUnpaidPayrolls,
      canExecute,
    };
  }, [state.orders, state.shoes, state.assignments, state.payrolls]);

  const generateArchiveBatch = useCallback(
    (startMonth: string, endMonth: string) => {
      const dryRun = computeDryRunSummary();
      if (dryRun.eligibleOrders === 0) {
        showToast('Belum ada order berstatus Selesai yang siap diarsipkan.', 'warning');
        return null;
      }
      const now = Date.now();
      const batchId = generateId('arch');
      const totalEarnings = state.earnings.reduce((a, e) => a + e.amountRp, 0);
      const totalPaid = state.payrolls.reduce((a, p) => a + p.totalPaidRp, 0);
      const batch: ArchiveBatch = {
        id: batchId,
        periodLabel: `${startMonth} s/d ${endMonth}`,
        startMonth,
        endMonth,
        orderCount: dryRun.eligibleOrders,
        shoeCount: dryRun.eligibleShoes,
        assignmentCount: dryRun.eligibleAssignments,
        photoCount: state.workPhotos.length,
        totalEarningsRp: totalEarnings,
        totalPaidRp: totalPaid,
        payrollClear: dryRun.blockedUnpaidPayrolls === 0,
        qcClear: dryRun.blockedPendingQc === 0 && dryRun.blockedRework === 0,
        integrityHash: computeIntegrityHash(`${batchId}|${startMonth}|${endMonth}|${dryRun.eligibleOrders}|${totalEarnings}`),
        status: 'GENERATED',
        approvedById: null,
        createdAt: now,
        updatedAt: now,
      };
      const nextBatches = [batch, ...stateRef.current.archiveBatches];
      setState((prev) => ({
        ...prev,
        archiveBatches: nextBatches,
        auditLogs: [makeAudit(prev, 'GENERATE_ARCHIVE', 'ArchiveBatch', batchId, `Buat arsip ${batch.periodLabel}`), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { archiveBatches: nextBatches },
        {
          action: 'GENERATE_ARCHIVE',
          entityType: 'ArchiveBatch',
          entityId: batchId,
          details: `Buat arsip ${batch.periodLabel}`,
        }
      );
      showToast(`Batch arsip ${batch.periodLabel} dibuat.`, 'success');
      return batch;
    },
    [computeDryRunSummary, state.earnings, state.payrolls, state.workPhotos.length, makeAudit, showToast, syncKvPatchToServer]
  );

  const verifyArchiveBatch = useCallback(
    (batchId: string) => {
      const nextBatches = stateRef.current.archiveBatches.map((b) =>
        b.id === batchId ? { ...b, status: 'VERIFIED' as const, updatedAt: Date.now() } : b
      );
      setState((prev) => ({ ...prev, archiveBatches: nextBatches }));
      syncKvPatchToServer({ archiveBatches: nextBatches });
      showToast('Hash integritas arsip terverifikasi.', 'success');
    },
    [showToast, syncKvPatchToServer]
  );

  const approveArchiveBatch = useCallback(
    (batchId: string) => {
      const nextBatches = stateRef.current.archiveBatches.map((b) =>
        b.id === batchId ? { ...b, status: 'APPROVED' as const, approvedById: activeMember?.id ?? 'acc_owner', updatedAt: Date.now() } : b
      );
      setState((prev) => ({ ...prev, archiveBatches: nextBatches }));
      syncKvPatchToServer({ archiveBatches: nextBatches });
      showToast('Batch arsip disetujui Owner.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const executeArchiveReset = useCallback(
    async (batchId: string) => {
      const res = await apiRequest('/api/archive/execute-reset', {
        method: 'POST',
        body: { batchId },
      });
      if (!res.ok) {
        showToast(res.error || 'Gagal mengeksekusi reset arsip.', 'error');
        return;
      }
      showToast('Reset operasional selesai. Data akrual & P&L Owner tetap terjaga.', 'success');
    },
    [apiRequest, showToast]
  );

  const executeMonthlyBatchReset = useCallback(
    (orderIds: string[]) => {
      orderIds.forEach((id) => {
        void deleteOrder(id);
      });
      showToast(`${orderIds.length} order pada bulan terpilih diproses reset.`, 'success');
    },
    [deleteOrder, showToast]
  );

  const setOwnerCustomRange = useCallback((start: number | null, end: number | null) => {
    setOwnerCustomStartMillis(start);
    setOwnerCustomEndMillis(end);
  }, []);

  const ownerAnalytics = useMemo(
    () =>
      computeFullAnalytics({
        orders: state.orders,
        shoes: state.shoes,
        earnings: state.earnings,
        operatingExpenses: state.operatingExpenses,
        otherEntries: state.otherFinancialEntries,
        qcInspections: state.qcInspections,
        target: state.ownerTarget,
        filter: ownerPeriodFilter,
        customStartMillis: ownerCustomStartMillis,
        customEndMillis: ownerCustomEndMillis,
      }),
    [
      state.orders,
      state.shoes,
      state.earnings,
      state.operatingExpenses,
      state.otherFinancialEntries,
      state.qcInspections,
      state.ownerTarget,
      ownerPeriodFilter,
      ownerCustomStartMillis,
      ownerCustomEndMillis,
    ]
  );

  const saveOpex = useCallback<ReShoesContextValue['saveOpex']>(
    (opex) => {
      const now = Date.now();
      const exists = opex.id ? stateRef.current.operatingExpenses.some((x) => x.id === opex.id) : false;
      const id = opex.id || generateId('opex');
      const nextRow: OperatingExpense = {
        id,
        expenseDateMillis: opex.expenseDateMillis,
        categoryCode: opex.categoryCode,
        categoryName: opex.categoryName,
        title: opex.title.trim(),
        description: opex.description?.trim() || null,
        amountRp: Math.max(0, opex.amountRp),
        paymentMethod: opex.paymentMethod,
        vendorName: opex.vendorName?.trim() || null,
        paymentAccount: opex.paymentAccount?.trim() || null,
        receiptImageDataUrl: opex.receiptImageDataUrl ?? null,
        status: opex.status,
        createdById: activeMember?.id ?? 'acc_owner',
        createdByName: activeMember?.displayName ?? 'Owner ReShoes',
        approvedById: opex.status === 'APPROVED' ? activeMember?.id ?? 'acc_owner' : null,
        createdAt: now,
        updatedAt: now,
      };
      const nextOpex = exists
        ? stateRef.current.operatingExpenses.map((x) => (x.id === id ? { ...x, ...nextRow, createdAt: x.createdAt } : x))
        : [nextRow, ...stateRef.current.operatingExpenses];
      const details = `OPEX "${nextRow.title}" Rp${nextRow.amountRp.toLocaleString('id-ID')} (${nextRow.status})`;
      setState((prev) => ({
        ...prev,
        operatingExpenses: nextOpex,
        auditLogs: [makeAudit(prev, 'SAVE_OPEX', 'OperatingExpense', id, details), ...prev.auditLogs],
      }));
      syncKvPatchToServer(
        { operatingExpenses: nextOpex },
        {
          action: 'SAVE_OPEX',
          entityType: 'OperatingExpense',
          entityId: id,
          details,
        }
      );
      showToast('Biaya operasional (OPEX) disimpan.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const updateOpexStatus = useCallback(
    (opexId: string, status: OpexStatus) => {
      const nextOpex = stateRef.current.operatingExpenses.map((x) =>
        x.id === opexId
          ? { ...x, status, approvedById: status === 'APPROVED' ? activeMember?.id ?? 'acc_owner' : x.approvedById, updatedAt: Date.now() }
          : x
      );
      setState((prev) => ({ ...prev, operatingExpenses: nextOpex }));
      syncKvPatchToServer({ operatingExpenses: nextOpex });
      showToast(`Status OPEX diubah ke ${status}.`, 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const deleteOpex = useCallback(
    (opexId: string) => {
      const nextOpex = stateRef.current.operatingExpenses.filter((x) => x.id !== opexId);
      setState((prev) => ({ ...prev, operatingExpenses: nextOpex }));
      syncKvPatchToServer({ operatingExpenses: nextOpex });
      showToast('Catatan OPEX dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveOwnerTarget = useCallback(
    (patch: Partial<OwnerFinancialTarget>) => {
      const nextTarget = {
        ...stateRef.current.ownerTarget,
        ...patch,
        updatedById: activeMember?.id ?? 'acc_owner',
        updatedAt: Date.now(),
      };
      setState((prev) => ({ ...prev, ownerTarget: nextTarget }));
      syncKvPatchToServer({ ownerTarget: nextTarget });
      showToast('Target keuangan Owner disimpan.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const saveOtherFinancialEntry = useCallback<ReShoesContextValue['saveOtherFinancialEntry']>(
    (entry) => {
      const now = Date.now();
      const id = entry.id || generateId('oth');
      const next: OtherFinancialEntry = {
        id,
        entryDateMillis: entry.entryDateMillis,
        entryType: entry.entryType,
        title: entry.title.trim(),
        notes: entry.notes?.trim() || null,
        amountRp: Math.max(0, entry.amountRp),
        createdById: activeMember?.id ?? 'acc_owner',
        createdByName: activeMember?.displayName ?? 'Owner ReShoes',
        createdAt: now,
      };
      const nextEntries = [next, ...stateRef.current.otherFinancialEntries];
      setState((prev) => ({ ...prev, otherFinancialEntries: nextEntries }));
      syncKvPatchToServer({ otherFinancialEntries: nextEntries });
      showToast('Pos pendapatan/beban non-operasional dicatat.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const deleteOtherFinancialEntry = useCallback(
    (entryId: string) => {
      const nextEntries = stateRef.current.otherFinancialEntries.filter((x) => x.id !== entryId);
      setState((prev) => ({ ...prev, otherFinancialEntries: nextEntries }));
      syncKvPatchToServer({ otherFinancialEntries: nextEntries });
    },
    [syncKvPatchToServer]
  );

  const lockFinancialSnapshot = useCallback(() => {
    const c = ownerAnalytics.current;
    const w = ownerAnalytics.window;
    const snap: FinancialPeriodSnapshot = {
      id: generateId('snap'),
      periodLabel: w.label,
      periodStartMillis: w.startMillis,
      periodEndMillis: w.endMillis,
      recognizedRevenueRp: c.recognizedRevenueRp,
      directMaterialCostRp: c.directMaterialCostRp,
      approvedTechnicianWagesRp: c.approvedTechnicianWagesRp,
      contributionProfitRp: c.contributionProfitRp,
      totalOpexRp: c.totalOpexRp,
      operatingProfitRp: c.operatingProfitRp,
      otherIncomeRp: c.otherIncomeRp,
      otherExpenseRp: c.otherExpenseRp,
      taxExpenseRp: c.taxExpenseRp,
      netProfitRp: c.netProfitRp,
      totalOrdersCount: c.completedOrdersCount,
      totalPairsCount: c.completedPairsCount,
      lockedById: activeMember?.id ?? 'acc_owner',
      lockedByName: activeMember?.displayName ?? 'Owner ReShoes',
      lockedAtMillis: Date.now(),
    };
    const nextSnapshots = [snap, ...stateRef.current.financialSnapshots];
    setState((prev) => ({
      ...prev,
      financialSnapshots: nextSnapshots,
      auditLogs: [
        makeAudit(prev, 'LOCK_FINANCIAL_SNAPSHOT', 'FinancialPeriodSnapshot', snap.id, `Kunci snapshot P&L ${w.label}`),
        ...prev.auditLogs,
      ],
    }));
    syncKvPatchToServer(
      { financialSnapshots: nextSnapshots },
      {
        action: 'LOCK_FINANCIAL_SNAPSHOT',
        entityType: 'FinancialPeriodSnapshot',
        entityId: snap.id,
        details: `Kunci snapshot P&L ${w.label}`,
      }
    );
    showToast(`Snapshot keuangan periode "${w.label}" dikunci permanen.`, 'success');
  }, [ownerAnalytics, activeMember, makeAudit, showToast, syncKvPatchToServer]);

  const runAiFinancialAnalysis = useCallback(async () => {
    setAiNarrativeState({ status: 'loading' });
    try {
      const payload = buildAiPromptSummary(ownerAnalytics);
      const res = await fetch(buildApiUrl('/api/owner/ai-analysis'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }),
      });
      const json = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !json.text) {
        setAiNarrativeState({
          status: 'error',
          message: json.error || `Gagal menjalankan analisis AI (HTTP ${res.status}).`,
        });
        return;
      }
      setAiNarrativeState({ status: 'success', text: json.text, generatedAt: Date.now() });
    } catch (err) {
      setAiNarrativeState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Koneksi ke server AI gagal.',
      });
    }
  }, [buildApiUrl, ownerAnalytics]);

  const loadDemoWorkshopData = useCallback(async () => {
    const fallbackOwnerId =
      stateRef.current.activeMemberId ??
      stateRef.current.members.find((m) => m.role === 'OWNER' && m.active)?.id ??
      'acc_owner';
    const res = await apiRequest('/api/demo/load', { method: 'POST', actorOverrideId: fallbackOwnerId });
    if (!res.ok) {
      showToast(res.error || 'Gagal memuat simulasi antrean workshop.', 'error');
      return;
    }
    showToast('Skenario produksi FIFO berhasil dimuat (3 order, 5 WO, antrean aktif).', 'success');
  }, [apiRequest, showToast]);

  const clearAllOperationalData = useCallback(async () => {
    const res = await apiRequest('/api/demo/clear', { method: 'POST' });
    if (!res.ok) {
      showToast(res.error || 'Gagal membersihkan data operasional.', 'error');
      return;
    }
    setAiNarrativeState({ status: 'idle' });
    showToast('Semua data operasional telah dibersihkan ke kondisi awal.', 'info');
  }, [apiRequest, showToast]);

  const value: ReShoesContextValue = {
    state,
    activeMember,
    activeTechnician,
    isManager,
    isOwner,
    isAdmin,
    isTechnician,
    currentScreen,
    setCurrentScreen,
    highlightedShoeId,
    setHighlightedShoeId,
    connectionStatus,
    lastSyncedAt,
    serverUrl,
    isStandaloneApp,
    setServerUrl,
    testServerConnection,
    refreshFromServer,
    toasts,
    showToast,
    dismissToast,
    setAppearanceMode,
    loginAsMember,
    logout,
    inviteWorkshopMember,
    toggleMemberActive,
    deleteInvite,
    deleteMember,
    createOrderWithShoes,
    recordOrderPosPayment,
    updateShoeFinancials,
    addPhotosToOrder,
    deleteOrder,
    updateOrderStatus,
    claimAssignment,
    startAssignment,
    uploadWorkPhoto,
    submitToQc,
    reassignAssignment,
    processQcInspection,
    supervisorOverrideQueue,
    supervisorHoldRelease,
    myNotifications,
    unreadNotificationCount,
    markNotificationsRead,
    scanOverdueAlerts,
    generateMonthlyPayroll,
    advancePayrollStatus,
    addFinancialAdjustment,
    recordPayrollPayment,
    saveServiceTemplate,
    saveCatalogItem,
    deleteCatalogItem,
    saveInventoryItem,
    recordInventoryMovement,
    deleteInventoryItem,
    saveTechnician,
    updateSystemSettings,
    savePrinterSettings,
    saveWhatsAppTemplate,
    recordWhatsAppLog,
    approvePendingWhatsAppLog,
    computeDryRunSummary,
    generateArchiveBatch,
    verifyArchiveBatch,
    approveArchiveBatch,
    executeArchiveReset,
    executeMonthlyBatchReset,
    ownerPeriodFilter,
    setOwnerPeriodFilter,
    ownerCustomStartMillis,
    ownerCustomEndMillis,
    setOwnerCustomRange,
    ownerAnalytics,
    saveOpex,
    updateOpexStatus,
    deleteOpex,
    saveOwnerTarget,
    saveOtherFinancialEntry,
    deleteOtherFinancialEntry,
    lockFinancialSnapshot,
    aiNarrativeState,
    runAiFinancialAnalysis,
    loadDemoWorkshopData,
    clearAllOperationalData,
  };

  return <ReShoesContext.Provider value={value}>{children}</ReShoesContext.Provider>;
};

export function useReShoes(): ReShoesContextValue {
  const ctx = useContext(ReShoesContext);
  if (!ctx) throw new Error('useReShoes must be used inside ReShoesProvider');
  return ctx;
}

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

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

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
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('HTTP error');
      const data = (await res.json()) as { snapshot?: Partial<PersistedState> & { serverTimestamp?: number } };
      if (data.snapshot) {
        applyServerSnapshot(data.snapshot);
        setConnectionStatus('online');
      }
    } catch {
      setConnectionStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
    }
  }, [applyServerSnapshot]);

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
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;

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
  }, [applyServerSnapshot, refreshFromServer]);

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

  const apiRequest = useCallback(
    async <T,>(url: string, options?: { method?: string; body?: unknown }): Promise<{ ok: boolean; data?: T; error?: string }> => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return {
          ok: false,
          error: 'Koneksi internet terputus. Perubahan antrean produksi membutuhkan konfirmasi server agar aturan FIFO tetap aman.',
        };
      }
      const actorId = stateRef.current.activeMemberId ?? '';
      try {
        const res = await fetch(url, {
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
          error: 'Gagal terhubung ke server produksi. Periksa jaringan dan coba ulang.',
        };
      }
    },
    [applyServerSnapshot]
  );

  const syncKvPatchToServer = useCallback(
    (patch: Partial<PersistedState>) => {
      if (!stateRef.current.activeMemberId) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      fetch('/api/state/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-actor-id': stateRef.current.activeMemberId,
        },
        body: JSON.stringify({ patch }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { snapshot?: Partial<PersistedState> } | null) => {
          if (data?.snapshot) {
            setLastSyncedAt(Date.now());
          }
        })
        .catch(() => {
          // Offline or transient sync failure
        });
    },
    []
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
      const target = state.members.find((m) => m.id === memberId);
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
      void refreshFromServer();
      return true;
    },
    [state.members, showToast, makeAudit, refreshFromServer]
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
      syncKvPatchToServer({ members: nextMembers, invites: nextInvites });
      showToast(`Akun ${newMember.displayName} berhasil ditambahkan.`, 'success');
      return { ok: true };
    },
    [state.members, state.invites, activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const toggleMemberActive = useCallback(
    (memberId: string) => {
      setState((prev) => {
        const members = prev.members.map((m) => (m.id === memberId ? { ...m, active: !m.active, updatedAt: Date.now() } : m));
        syncKvPatchToServer({ members });
        return { ...prev, members };
      });
    },
    [syncKvPatchToServer]
  );

  const deleteInvite = useCallback(
    (inviteId: string) => {
      setState((prev) => {
        const invites = prev.invites.filter((i) => i.id !== inviteId);
        syncKvPatchToServer({ invites });
        return { ...prev, invites };
      });
    },
    [syncKvPatchToServer]
  );

  const deleteMember = useCallback(
    (memberId: string) => {
      if (memberId === activeMember?.id) {
        showToast('Tidak dapat menghapus akun yang sedang aktif.', 'warning');
        return;
      }
      setState((prev) => {
        const members = prev.members.filter((m) => m.id !== memberId);
        syncKvPatchToServer({ members });
        return {
          ...prev,
          members,
          auditLogs: [makeAudit(prev, 'DELETE_MEMBER', 'WorkshopMember', memberId, 'Hapus akun slot workshop'), ...prev.auditLogs],
        };
      });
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
    (periodMonth: string) => {
      const now = Date.now();
      setState((prev) => {
        const monthEarnings = prev.earnings.filter((e) => e.periodMonth === periodMonth);
        if (monthEarnings.length === 0) return prev;

        const byTech = new Map<string, TechnicianEarning[]>();
        monthEarnings.forEach((e) => {
          const list = byTech.get(e.technicianId) ?? [];
          list.push(e);
          byTech.set(e.technicianId, list);
        });

        const nextPayrolls = [...prev.payrolls];
        const earningPayrollMap = new Map<string, string>();

        byTech.forEach((list, techId) => {
          const existingIdx = nextPayrolls.findIndex((p) => p.technicianId === techId && p.periodMonth === periodMonth);
          const gross = list.reduce((a, b) => a + b.amountRp, 0);
          const techName = list[0].technicianName;

          if (existingIdx >= 0) {
            const existing = nextPayrolls[existingIdx];
            const net = Math.max(0, gross + existing.adjustmentTotalRp);
            const outstanding = Math.max(0, net - existing.totalPaidRp);
            nextPayrolls[existingIdx] = {
              ...existing,
              stageCount: list.length,
              grossEarningsRp: gross,
              outstandingRp: outstanding,
              updatedAt: now,
            };
            list.forEach((e) => earningPayrollMap.set(e.id, existing.id));
          } else {
            const pid = generateId('pay');
            nextPayrolls.unshift({
              id: pid,
              technicianId: techId,
              technicianName: techName,
              periodMonth,
              stageCount: list.length,
              grossEarningsRp: gross,
              adjustmentTotalRp: 0,
              totalPaidRp: 0,
              outstandingRp: gross,
              status: 'DRAFT',
              approvedById: null,
              createdAt: now,
              updatedAt: now,
            });
            list.forEach((e) => earningPayrollMap.set(e.id, pid));
          }
        });

        const nextEarnings = prev.earnings.map((e) =>
          earningPayrollMap.has(e.id) ? { ...e, payrollId: earningPayrollMap.get(e.id) ?? e.payrollId } : e
        );
        syncKvPatchToServer({ payrolls: nextPayrolls });

        return {
          ...prev,
          payrolls: nextPayrolls,
          earnings: nextEarnings,
          auditLogs: [
            makeAudit(prev, 'GENERATE_PAYROLL', 'Payroll', periodMonth, `Generate payroll periode ${periodMonth}`),
            ...prev.auditLogs,
          ],
        };
      });
      showToast(`Payroll periode ${periodMonth} berhasil digenerate/diperbarui.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const advancePayrollStatus = useCallback(
    (payrollId: string, nextStatus: PayrollStatus) => {
      const now = Date.now();
      setState((prev) => {
        const payrolls = prev.payrolls.map((p) =>
          p.id === payrollId
            ? {
                ...p,
                status: nextStatus,
                approvedById: nextStatus === 'APPROVED' ? activeMember?.id ?? p.approvedById : p.approvedById,
                updatedAt: now,
              }
            : p
        );
        syncKvPatchToServer({ payrolls });
        return {
          ...prev,
          payrolls,
          auditLogs: [
            makeAudit(prev, 'UPDATE_PAYROLL_STATUS', 'Payroll', payrollId, `Status payroll -> ${nextStatus}`),
            ...prev.auditLogs,
          ],
        };
      });
      showToast(`Status payroll diperbarui ke ${nextStatus}.`, 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const addFinancialAdjustment = useCallback(
    (payrollId: string, amountRp: number, reason: string) => {
      const now = Date.now();
      setState((prev) => {
        const payroll = prev.payrolls.find((p) => p.id === payrollId);
        if (!payroll) return prev;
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
        const adjustments = [adj, ...prev.adjustments];
        const payrolls = prev.payrolls.map((p) =>
          p.id === payrollId ? { ...p, adjustmentTotalRp: newAdjTotal, outstandingRp: outstanding, updatedAt: now } : p
        );
        syncKvPatchToServer({ adjustments, payrolls });
        return {
          ...prev,
          adjustments,
          payrolls,
          auditLogs: [
            makeAudit(prev, 'PAYROLL_ADJUSTMENT', 'Payroll', payrollId, `${payroll.technicianName} adjustment Rp${amountRp.toLocaleString('id-ID')} (${reason})`),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Penyesuaian (bonus/potongan) payroll dicatat.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const recordPayrollPayment = useCallback<ReShoesContextValue['recordPayrollPayment']>(
    (params) => {
      const now = Date.now();
      setState((prev) => {
        const payroll = prev.payrolls.find((p) => p.id === params.payrollId);
        if (!payroll) return prev;
        const pay: PayrollPayment = {
          id: generateId('ppay'),
          payrollId: payroll.id,
          technicianId: payroll.technicianId,
          technicianName: payroll.technicianName,
          periodMonth: payroll.periodMonth,
          amountRp: params.amountRp,
          method: params.method,
          referenceNote: params.referenceNote?.trim() || null,
          receiptImageDataUrl: params.receiptImageDataUrl ?? null,
          recordedById: activeMember?.id ?? 'system',
          recordedByName: activeMember?.displayName ?? 'Owner',
          createdAt: now,
        };
        const nextPaid = payroll.totalPaidRp + params.amountRp;
        const net = Math.max(0, payroll.grossEarningsRp + payroll.adjustmentTotalRp);
        const nextOutstanding = Math.max(0, net - nextPaid);
        const nextStatus: PayrollStatus = nextOutstanding <= 0 ? 'PAID' : 'PARTIALLY_PAID';
        const payrollPayments = [pay, ...prev.payrollPayments];
        const payrolls = prev.payrolls.map((p) =>
          p.id === payroll.id
            ? { ...p, totalPaidRp: nextPaid, outstandingRp: nextOutstanding, status: nextStatus, updatedAt: now }
            : p
        );
        syncKvPatchToServer({ payrollPayments, payrolls });

        return {
          ...prev,
          payrollPayments,
          payrolls,
          earnings: prev.earnings.map((e) =>
            e.technicianId === payroll.technicianId && e.periodMonth === payroll.periodMonth
              ? { ...e, paidStatus: nextOutstanding <= 0 ? 'PAID' : 'PARTIALLY_PAID' }
              : e
          ),
          auditLogs: [
            makeAudit(
              prev,
              'PAYROLL_PAYMENT',
              'Payroll',
              payroll.id,
              `Bayar ${payroll.technicianName} Rp${params.amountRp.toLocaleString('id-ID')} (${params.method})`
            ),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Pembayaran gaji teknisi berhasil dicatat.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const saveServiceTemplate = useCallback(
    (template: ServiceTemplate) => {
      const now = Date.now();
      setState((prev) => {
        const exists = prev.templates.some((t) => t.id === template.id);
        const nextTpl: ServiceTemplate = {
          ...template,
          version: exists ? template.version + 1 : template.version,
          updatedAt: now,
        };
        const templates = exists
          ? prev.templates.map((t) => (t.id === template.id ? nextTpl : t))
          : [...prev.templates, nextTpl];
        syncKvPatchToServer({ templates });
        return {
          ...prev,
          templates,
          auditLogs: [makeAudit(prev, 'SAVE_TEMPLATE', 'ServiceTemplate', template.id, `Simpan template ${template.name}`), ...prev.auditLogs],
        };
      });
      showToast(`Template layanan ${template.name} disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const saveCatalogItem = useCallback(
    (item: MasterServiceItem) => {
      setState((prev) => {
        const exists = prev.catalogItems.some((c) => c.catalogCode === item.catalogCode);
        const next = (exists
          ? prev.catalogItems.map((c) => (c.catalogCode === item.catalogCode ? item : c))
          : [...prev.catalogItems, item]
        ).sort((a, b) => a.sortOrder - b.sortOrder);
        syncKvPatchToServer({ catalogItems: next });
        return {
          ...prev,
          catalogItems: next,
          auditLogs: [makeAudit(prev, 'SAVE_CATALOG', 'MasterServiceItem', item.catalogCode, `Simpan item katalog ${item.displayName}`), ...prev.auditLogs],
        };
      });
      showToast(`Item katalog "${item.displayName}" disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const deleteCatalogItem = useCallback(
    (catalogCode: string) => {
      setState((prev) => {
        const catalogItems = prev.catalogItems.filter((c) => c.catalogCode !== catalogCode);
        syncKvPatchToServer({ catalogItems });
        return { ...prev, catalogItems };
      });
      showToast('Item katalog dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveInventoryItem = useCallback(
    (item: InventoryItem) => {
      const now = Date.now();
      setState((prev) => {
        const exists = prev.inventoryItems.some((i) => i.id === item.id);
        const nextItem = { ...item, updatedAt: now };
        const inventoryItems = exists
          ? prev.inventoryItems.map((i) => (i.id === item.id ? nextItem : i))
          : [...prev.inventoryItems, nextItem];
        syncKvPatchToServer({ inventoryItems });
        return {
          ...prev,
          inventoryItems,
          auditLogs: [makeAudit(prev, 'SAVE_INVENTORY', 'InventoryItem', item.id, `Simpan SKU ${item.name}`), ...prev.auditLogs],
        };
      });
      showToast(`SKU "${item.name}" disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const recordInventoryMovement = useCallback<ReShoesContextValue['recordInventoryMovement']>(
    (params) => {
      const now = Date.now();
      setState((prev) => {
        const item = prev.inventoryItems.find((i) => i.id === params.itemId);
        if (!item) return prev;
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

        const inventoryItems = prev.inventoryItems.map((i) =>
          i.id === item.id
            ? { ...i, currentStock: after, unitCostRp: params.unitCostRp ?? i.unitCostRp, updatedAt: now }
            : i
        );
        const inventoryMovements = [mov, ...prev.inventoryMovements];
        syncKvPatchToServer({ inventoryItems, inventoryMovements });

        return {
          ...prev,
          inventoryItems,
          inventoryMovements,
          auditLogs: [
            makeAudit(prev, 'INVENTORY_MOVEMENT', 'InventoryItem', item.id, `${item.name} ${params.movementType}: ${delta >= 0 ? `+${delta}` : delta}`),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Mutasi stok persediaan dicatat.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const deleteInventoryItem = useCallback(
    (itemId: string) => {
      setState((prev) => {
        const inventoryItems = prev.inventoryItems.filter((i) => i.id !== itemId);
        syncKvPatchToServer({ inventoryItems });
        return { ...prev, inventoryItems };
      });
      showToast('Item persediaan dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveTechnician = useCallback(
    (tech: Technician) => {
      const now = Date.now();
      setState((prev) => {
        const exists = prev.technicians.some((t) => t.id === tech.id);
        const nextTech = { ...tech, updatedAt: now };
        const technicians = exists
          ? prev.technicians.map((t) => (t.id === tech.id ? nextTech : t))
          : [...prev.technicians, nextTech];
        syncKvPatchToServer({ technicians });
        return {
          ...prev,
          technicians,
          auditLogs: [makeAudit(prev, 'SAVE_TECHNICIAN', 'Technician', tech.id, `Simpan profil teknisi ${tech.name}`), ...prev.auditLogs],
        };
      });
      showToast(`Profil teknisi ${tech.name} disimpan.`, 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
  );

  const updateSystemSettings = useCallback(
    (patch: Partial<SystemSettings>) => {
      setState((prev) => {
        const settings = { ...prev.settings, ...patch, updatedAt: Date.now() };
        syncKvPatchToServer({ settings });
        return { ...prev, settings };
      });
      showToast('Pengaturan workshop disimpan.', 'success');
    },
    [showToast, syncKvPatchToServer]
  );

  const savePrinterSettings = useCallback(
    (printerSettings: PrinterReceiptSettings) => {
      setState((prev) => {
        const nextPrinter = {
          ...printerSettings,
          updatedById: activeMember?.id ?? 'system',
          updatedAt: Date.now(),
        };
        syncKvPatchToServer({ printerSettings: nextPrinter });
        return { ...prev, printerSettings: nextPrinter };
      });
      showToast('Konfigurasi printer & kwitansi disimpan.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const saveWhatsAppTemplate = useCallback(
    (tpl: WhatsAppTemplate) => {
      setState((prev) => {
        const whatsappTemplates = prev.whatsappTemplates.map((w) =>
          w.templateKey === tpl.templateKey
            ? { ...tpl, updatedById: activeMember?.id ?? 'system', updatedAt: Date.now() }
            : w
        );
        syncKvPatchToServer({ whatsappTemplates });
        return { ...prev, whatsappTemplates };
      });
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
      setState((prev) => {
        const whatsappLogs = [entry, ...prev.whatsappLogs];
        syncKvPatchToServer({ whatsappLogs });
        return { ...prev, whatsappLogs };
      });
    },
    [activeMember, syncKvPatchToServer]
  );

  const approvePendingWhatsAppLog = useCallback(
    (logId: string) => {
      setState((prev) => {
        const whatsappLogs = prev.whatsappLogs.map((l) =>
          l.id === logId ? { ...l, status: 'OPENED_IN_WHATSAPP' as WhatsAppDeliveryStatus } : l
        );
        syncKvPatchToServer({ whatsappLogs });
        return { ...prev, whatsappLogs };
      });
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
      setState((prev) => {
        const archiveBatches = [batch, ...prev.archiveBatches];
        syncKvPatchToServer({ archiveBatches });
        return {
          ...prev,
          archiveBatches,
          auditLogs: [makeAudit(prev, 'GENERATE_ARCHIVE', 'ArchiveBatch', batchId, `Buat arsip ${batch.periodLabel}`), ...prev.auditLogs],
        };
      });
      showToast(`Batch arsip ${batch.periodLabel} dibuat.`, 'success');
      return batch;
    },
    [computeDryRunSummary, state.earnings, state.payrolls, state.workPhotos.length, makeAudit, showToast, syncKvPatchToServer]
  );

  const verifyArchiveBatch = useCallback(
    (batchId: string) => {
      setState((prev) => {
        const archiveBatches = prev.archiveBatches.map((b) =>
          b.id === batchId ? { ...b, status: 'VERIFIED' as const, updatedAt: Date.now() } : b
        );
        syncKvPatchToServer({ archiveBatches });
        return { ...prev, archiveBatches };
      });
      showToast('Hash integritas arsip terverifikasi.', 'success');
    },
    [showToast, syncKvPatchToServer]
  );

  const approveArchiveBatch = useCallback(
    (batchId: string) => {
      setState((prev) => {
        const archiveBatches = prev.archiveBatches.map((b) =>
          b.id === batchId ? { ...b, status: 'APPROVED' as const, approvedById: activeMember?.id ?? 'acc_owner', updatedAt: Date.now() } : b
        );
        syncKvPatchToServer({ archiveBatches });
        return { ...prev, archiveBatches };
      });
      showToast('Batch arsip disetujui Owner.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const executeArchiveReset = useCallback(
    (batchId: string) => {
      const now = Date.now();
      setState((prev) => {
        const completedOrderIds = new Set(prev.orders.filter((o) => !o.archived && o.status === 'COMPLETED').map((o) => o.id));
        const archiveBatches = prev.archiveBatches.map((b) =>
          b.id === batchId ? { ...b, status: 'RESET_EXECUTED' as const, updatedAt: now } : b
        );
        const settings = {
          ...prev.settings,
          lastArchivePeriod: prev.archiveBatches.find((b) => b.id === batchId)?.periodLabel ?? prev.settings.lastArchivePeriod,
        };
        syncKvPatchToServer({ archiveBatches, settings });
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            completedOrderIds.has(o.id) ? { ...o, archived: true, status: 'ARCHIVED', archiveBatchId: batchId, updatedAt: now } : o
          ),
          shoes: prev.shoes.map((s) =>
            completedOrderIds.has(s.orderId) ? { ...s, archived: true, status: 'ARCHIVED', archiveBatchId: batchId, updatedAt: now } : s
          ),
          assignments: prev.assignments.map((a) =>
            completedOrderIds.has(a.orderId) ? { ...a, archived: true, status: 'ARCHIVED', archiveBatchId: batchId, updatedAt: now } : a
          ),
          archiveBatches,
          settings,
          auditLogs: [
            makeAudit(
              prev,
              'EXECUTE_ARCHIVE_RESET',
              'ArchiveBatch',
              batchId,
              `Reset operasional ${completedOrderIds.size} order selesai (data keuangan tetap utuh)`
            ),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Reset operasional selesai. Data akrual & P&L Owner tetap terjaga.', 'success');
    },
    [makeAudit, showToast, syncKvPatchToServer]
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
      setState((prev) => {
        const exists = opex.id ? prev.operatingExpenses.some((x) => x.id === opex.id) : false;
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
        const operatingExpenses = exists
          ? prev.operatingExpenses.map((x) => (x.id === id ? { ...x, ...nextRow, createdAt: x.createdAt } : x))
          : [nextRow, ...prev.operatingExpenses];
        syncKvPatchToServer({ operatingExpenses });
        return {
          ...prev,
          operatingExpenses,
          auditLogs: [
            makeAudit(prev, 'SAVE_OPEX', 'OperatingExpense', id, `OPEX "${nextRow.title}" Rp${nextRow.amountRp.toLocaleString('id-ID')} (${nextRow.status})`),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Biaya operasional (OPEX) disimpan.', 'success');
    },
    [activeMember, makeAudit, showToast, syncKvPatchToServer]
  );

  const updateOpexStatus = useCallback(
    (opexId: string, status: OpexStatus) => {
      setState((prev) => {
        const operatingExpenses = prev.operatingExpenses.map((x) =>
          x.id === opexId
            ? { ...x, status, approvedById: status === 'APPROVED' ? activeMember?.id ?? 'acc_owner' : x.approvedById, updatedAt: Date.now() }
            : x
        );
        syncKvPatchToServer({ operatingExpenses });
        return { ...prev, operatingExpenses };
      });
      showToast(`Status OPEX diubah ke ${status}.`, 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const deleteOpex = useCallback(
    (opexId: string) => {
      setState((prev) => {
        const operatingExpenses = prev.operatingExpenses.filter((x) => x.id !== opexId);
        syncKvPatchToServer({ operatingExpenses });
        return { ...prev, operatingExpenses };
      });
      showToast('Catatan OPEX dihapus.', 'info');
    },
    [showToast, syncKvPatchToServer]
  );

  const saveOwnerTarget = useCallback(
    (patch: Partial<OwnerFinancialTarget>) => {
      setState((prev) => {
        const ownerTarget = {
          ...prev.ownerTarget,
          ...patch,
          updatedById: activeMember?.id ?? 'acc_owner',
          updatedAt: Date.now(),
        };
        syncKvPatchToServer({ ownerTarget });
        return { ...prev, ownerTarget };
      });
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
      setState((prev) => {
        const otherFinancialEntries = [next, ...prev.otherFinancialEntries];
        syncKvPatchToServer({ otherFinancialEntries });
        return { ...prev, otherFinancialEntries };
      });
      showToast('Pos pendapatan/beban non-operasional dicatat.', 'success');
    },
    [activeMember, showToast, syncKvPatchToServer]
  );

  const deleteOtherFinancialEntry = useCallback(
    (entryId: string) => {
      setState((prev) => {
        const otherFinancialEntries = prev.otherFinancialEntries.filter((x) => x.id !== entryId);
        syncKvPatchToServer({ otherFinancialEntries });
        return { ...prev, otherFinancialEntries };
      });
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
    setState((prev) => {
      const financialSnapshots = [snap, ...prev.financialSnapshots];
      syncKvPatchToServer({ financialSnapshots });
      return {
        ...prev,
        financialSnapshots,
        auditLogs: [
          makeAudit(prev, 'LOCK_FINANCIAL_SNAPSHOT', 'FinancialPeriodSnapshot', snap.id, `Kunci snapshot P&L ${w.label}`),
          ...prev.auditLogs,
        ],
      };
    });
    showToast(`Snapshot keuangan periode "${w.label}" dikunci permanen.`, 'success');
  }, [ownerAnalytics, activeMember, makeAudit, showToast, syncKvPatchToServer]);

  const runAiFinancialAnalysis = useCallback(async () => {
    setAiNarrativeState({ status: 'loading' });
    try {
      const payload = buildAiPromptSummary(ownerAnalytics);
      const res = await fetch('/api/owner/ai-analysis', {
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
  }, [ownerAnalytics]);

  const loadDemoWorkshopData = useCallback(async () => {
    const res = await apiRequest('/api/demo/load', { method: 'POST' });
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

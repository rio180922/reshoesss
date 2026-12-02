import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  History,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  FilterChipRow,
  ModalDialog,
  ReShoesCard,
  ResponsiveDataView,
  SectionHeader,
  StatusBadge,
  TableColumn,
} from '../components/SharedComponents';
import { WORKSHOP_CLOUD_CONSTANTS } from '../data/masterData';
import { useReShoes } from '../store/ReShoesContext';
import { APP_ROLE_LABELS, AppRole, AppearanceMode, AuditLog } from '../types/models';
import { formatDateTime } from '../utils/formatters';

export const AuditAndProfileScreen: React.FC = () => {
  const {
    state,
    activeMember,
    isOwner,
    isManager,
    setAppearanceMode,
    logout,
    inviteWorkshopMember,
    toggleMemberActive,
    deleteMember,
    updateSystemSettings,
    loadDemoWorkshopData,
    clearAllOperationalData,
    isStandaloneApp,
    serverUrl,
    setServerUrl,
    testServerConnection,
    connectionStatus,
    showToast,
  } = useReShoes();

  const [serverUrlDraft, setServerUrlDraft] = useState(serverUrl);
  const [testingConn, setTestingConn] = useState(false);
  const [connTestResult, setConnTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<AppRole>('TECHNICIAN');
  const [inviteSlot, setInviteSlot] = useState('TEK-05');
  const [invitePin, setInvitePin] = useState('123456');
  const [inviteTechId, setInviteTechId] = useState('');

  const [settingsDraft, setSettingsDraft] = useState<{
    shopName?: string;
    maxTasks?: string;
    driveWebAppUrl?: string;
    driveRootFolderId?: string;
  }>({});
  const shopName = settingsDraft.shopName ?? state.settings.shopName;
  const maxTasks = settingsDraft.maxTasks ?? String(state.settings.maxActiveTasksPerTech);
  const driveWebAppUrl = settingsDraft.driveWebAppUrl ?? state.settings.driveWebAppUrl ?? '';
  const driveRootFolderId = settingsDraft.driveRootFolderId ?? state.settings.driveRootFolderId ?? '';

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'ORDER' | 'PRODUCTION' | 'FINANCE' | 'SYSTEM'>('ALL');
  const [auditQuery, setAuditQuery] = useState('');

  const activeAccountCount = state.members.filter((m) => m.active).length;

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (auditFilter === 'ORDER' && log.entityType !== 'Order' && log.entityType !== 'Shoe') return false;
      if (auditFilter === 'PRODUCTION' && log.entityType !== 'WorkAssignment' && log.entityType !== 'QcInspection') return false;
      if (
        auditFilter === 'FINANCE' &&
        !['Payroll', 'OperatingExpense', 'OwnerFinancialTarget', 'OtherFinancialEntry', 'FinancialPeriodSnapshot'].includes(
          log.entityType
        )
      ) {
        return false;
      }
      if (auditFilter === 'SYSTEM' && !['WorkshopMember', 'SystemSettings', 'ArchiveBatch'].includes(log.entityType)) {
        return false;
      }
      if (!q) return true;
      return (
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, auditFilter, auditQuery]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSystemSettings({
      shopName: shopName.trim() || 'ReShoes Flagship Workshop',
      maxActiveTasksPerTech: Math.max(1, Math.min(10, Number(maxTasks) || 2)),
      driveWebAppUrl: driveWebAppUrl.trim() || null,
      driveRootFolderId: driveRootFolderId.trim() || null,
    });
    setSettingsDraft({});
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) {
      showToast('Nama tampilan dan email wajib diisi.', 'warning');
      return;
    }
    const res = inviteWorkshopMember({
      email: inviteEmail,
      displayName: inviteName,
      role: inviteRole,
      slotCode: inviteSlot || (inviteRole === 'ADMIN' ? 'ADM-01' : 'TEK-05'),
      linkedTechnicianId: inviteTechId || null,
      pinCode: invitePin,
    });
    if (!res.ok) {
      showToast(res.error ?? 'Gagal menambahkan akun workshop.', 'error');
      return;
    }
    setInviteOpen(false);
    setInviteEmail('');
    setInviteName('');
  };

  const auditColumns: TableColumn<AuditLog>[] = [
    {
      key: 'time',
      header: 'Waktu',
      render: (r) => <span className="font-mono-num whitespace-nowrap text-[11px] text-[var(--text-muted)]">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: 'actor',
      header: 'Aktor & Role',
      render: (r) => (
        <div>
          <div className="font-bold">{r.actorName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{APP_ROLE_LABELS[r.actorRole]}</div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      render: (r) => <StatusBadge label={r.action} tone="info" />,
    },
    {
      key: 'entity',
      header: 'Entitas',
      render: (r) => <span className="font-mono-num text-[11px] font-semibold">{r.entityType}</span>,
    },
    {
      key: 'details',
      header: 'Detail Aktivitas',
      render: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.details}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Akun, Tampilan & Jejak Audit"
        subtitle="Kelola profil sesi aktif, tema ReShoes Atelier, slot akun workshop (maks. 6), & riwayat audit permanen."
      />

      {/* Profile + Appearance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ReShoesCard className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)] text-lg font-extrabold text-[var(--text-inverted)]">
                {activeMember?.displayName.slice(0, 2).toUpperCase() ?? 'RS'}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold">{activeMember?.displayName}</h3>
                  {activeMember && <StatusBadge label={APP_ROLE_LABELS[activeMember.role]} tone="gold" />}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{activeMember?.email}</p>
                <p className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  Slot: {activeMember?.slotCode} • PIN: {activeMember?.pinCode}
                </p>
              </div>
            </div>
            <ShieldCheck className="h-5 w-5 text-[var(--brand-gold)]" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider-subtle)] pt-3">
            <span className="text-xs text-[var(--text-muted)]">Sesi aktif tersimpan lokal di browser</span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--error)]/30 bg-[var(--error-bg)] px-3.5 py-2 text-xs font-bold text-[var(--error)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Ganti Akun / Logout
            </button>
          </div>
        </ReShoesCard>

        <ReShoesCard className="space-y-3">
          <h3 className="text-sm font-extrabold">Preferensi Tema ReShoes Atelier</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Pilih mode tampilan Light Workshop, Dark Atelier, atau ikuti preferensi sistem perangkat Anda.
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {(
              [
                { mode: 'light' as AppearanceMode, label: 'Terang', sub: 'Workshop Bright', icon: <Sun className="h-4 w-4" /> },
                { mode: 'dark' as AppearanceMode, label: 'Gelap', sub: 'Dark Atelier', icon: <Moon className="h-4 w-4" /> },
                { mode: 'system' as AppearanceMode, label: 'Sistem', sub: 'Otomatis OS', icon: <Monitor className="h-4 w-4" /> },
              ]
            ).map((opt) => {
              const active = state.appearanceMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => setAppearanceMode(opt.mode)}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--text-inverted)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-secondary)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {opt.icon}
                  <div className="text-xs font-extrabold">{opt.label}</div>
                  <div className={`text-[10px] ${active ? 'opacity-80' : 'text-[var(--text-muted)]'}`}>{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </ReShoesCard>
      </div>

      {/* Owner 6-Slot Workshop Members + Settings */}
      {isManager && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ReShoesCard className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold">
                  Slot Akun Workshop ({activeAccountCount}/{WORKSHOP_CLOUD_CONSTANTS.MAX_ACTIVE_ACCOUNTS} Aktif)
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  RBAC Workshop: 1 Owner + 1 Admin/QC + 4 Teknisi
                </p>
              </div>
              {isOwner && (
                <button
                  type="button"
                  disabled={activeAccountCount >= WORKSHOP_CLOUD_CONSTANTS.MAX_ACTIVE_ACCOUNTS}
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-inverted)] disabled:opacity-40"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Tambah Akun
                </button>
              )}
            </div>

            <div className="space-y-2">
              {state.members.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{m.displayName}</span>
                      <StatusBadge label={m.slotCode} tone="neutral" />
                      <StatusBadge label={APP_ROLE_LABELS[m.role]} tone={m.role === 'OWNER' ? 'gold' : 'info'} />
                      {!m.active && <StatusBadge label="Nonaktif" tone="error" />}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {m.email} • PIN {m.pinCode}
                    </div>
                  </div>
                  {isOwner && m.id !== activeMember?.id && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleMemberActive(m.id)}
                        className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {m.active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMember(m.id)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--error)]"
                        title="Hapus akun"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ReShoesCard>

          <ReShoesCard>
            <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-[var(--brand-gold)]" />
                <h3 className="text-sm font-extrabold">Konfigurasi Workshop & Penyimpanan</h3>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Nama Workshop</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setSettingsDraft((prev) => ({ ...prev, shopName: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Batas Maks. Tugas Aktif per Teknisi</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxTasks}
                  onChange={(e) => setSettingsDraft((prev) => ({ ...prev, maxTasks: e.target.value }))}
                  className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">URL Apps Script / Google Drive Foto (Opsional)</label>
                <input
                  type="url"
                  value={driveWebAppUrl}
                  onChange={(e) => setSettingsDraft((prev) => ({ ...prev, driveWebAppUrl: e.target.value }))}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Folder ID Root Google Drive (Opsional)</label>
                <input
                  type="text"
                  value={driveRootFolderId}
                  onChange={(e) => setSettingsDraft((prev) => ({ ...prev, driveRootFolderId: e.target.value }))}
                  placeholder="1AbCdEf..."
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Simpan Pengaturan
                </button>
              </div>
            </form>
          </ReShoesCard>
        </div>
      )}

      {isStandaloneApp && (
        <ReShoesCard className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold">Koneksi Server Workshop (Android APK)</h3>
              <p className="text-[var(--text-secondary)]">
                Atur alamat server backend ReShoes (Cloud publik atau IP lokal workshop) untuk sinkronisasi antrean real-time.
              </p>
            </div>
            <StatusBadge
              label={
                connectionStatus === 'online'
                  ? 'Terhubung'
                  : !serverUrl
                    ? 'Belum Diatur'
                    : connectionStatus === 'offline'
                      ? 'Offline'
                      : 'Menghubungkan'
              }
              tone={connectionStatus === 'online' ? 'success' : 'warning'}
            />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const saved = setServerUrl(serverUrlDraft);
              setServerUrlDraft(saved);
              setConnTestResult(null);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={serverUrlDraft}
              onChange={(e) => setServerUrlDraft(e.target.value)}
              placeholder="http://192.168.1.10:3000 atau https://server-anda.com"
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={testingConn}
              onClick={async () => {
                setTestingConn(true);
                const res = await testServerConnection(serverUrlDraft);
                setTestingConn(false);
                if (res.normalizedUrl) {
                  setServerUrlDraft(res.normalizedUrl);
                }
                setConnTestResult(
                  res.ok
                    ? { ok: true, text: `Terhubung ke ${res.normalizedUrl || 'server'} (${res.latencyMs ?? 0} ms)` }
                    : { ok: false, text: res.error ?? 'Gagal terhubung ke server.' }
                );
              }}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3.5 py-2 font-semibold disabled:opacity-50"
            >
              {testingConn ? 'Menguji...' : 'Uji Koneksi'}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
            >
              Simpan Server
            </button>
          </form>
          {connTestResult && (
            <div
              className={`text-[11px] font-semibold ${
                connTestResult.ok ? 'text-[var(--success)]' : 'text-[var(--error)]'
              }`}
            >
              {connTestResult.text}
            </div>
          )}
        </ReShoesCard>
      )}

      {/* Demo Data Simulator & Data Reset */}
      {isManager && (
        <ReShoesCard className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-tint)] text-[var(--warning)]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">Simulator Data Workshop & Reset Lokal</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Muat contoh data operasional lengkap (Order POS, Tahapan, QC, Upah, OPEX) atau kosongkan transaksi untuk mulai bersih.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadDemoWorkshopData}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5B339] px-4 py-2 text-xs font-extrabold text-[#101C28]"
            >
              <Sparkles className="h-4 w-4" />
              Muat Data Demo Workshop
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--error)]/40 bg-[var(--error-bg)] px-4 py-2 text-xs font-bold text-[var(--error)]"
              >
                <Trash2 className="h-4 w-4" />
                Reset Semua Transaksi
              </button>
            )}
          </div>
        </ReShoesCard>
      )}

      {/* Audit Log Feed */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--text-muted)]" />
            <h3 className="text-sm font-extrabold">Jejak Audit Sistem ({filteredAuditLogs.length})</h3>
          </div>
          <input
            type="text"
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
            placeholder="Cari aktor, aksi, detail..."
            className="w-64 max-w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs"
          />
        </div>

        <FilterChipRow
          options={[
            { value: 'ALL', label: 'Semua', count: state.auditLogs.length },
            { value: 'ORDER', label: 'Order & POS' },
            { value: 'PRODUCTION', label: 'Produksi & QC' },
            { value: 'FINANCE', label: 'Keuangan & Owner' },
            { value: 'SYSTEM', label: 'Akun & Arsip' },
          ]}
          selected={auditFilter}
          onSelect={setAuditFilter}
        />

        <ResponsiveDataView
          data={filteredAuditLogs.slice(0, 120)}
          columns={auditColumns}
          emptyState={
            <ReShoesCard>
              <p className="text-center text-xs text-[var(--text-muted)]">Belum ada aktivitas audit yang tercatat.</p>
            </ReShoesCard>
          }
          renderMobileCard={(r) => (
            <ReShoesCard className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge label={r.action} tone="info" />
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">{formatDateTime(r.createdAt)}</span>
              </div>
              <div className="font-bold">
                {r.actorName} ({APP_ROLE_LABELS[r.actorRole]})
              </div>
              <p className="text-[var(--text-secondary)]">{r.details}</p>
            </ReShoesCard>
          )}
        />
      </div>

      {/* Add Member Modal */}
      <ModalDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Tambah Akun Slot Workshop"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateMember} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Nama Tampilan</label>
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Misal: Teknisi Hendra"
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Email Akun</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teknisi5@reshoes.id"
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Peran (Role)</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as AppRole)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              >
                <option value="TECHNICIAN">Teknisi</option>
                <option value="ADMIN">Admin / Kasir</option>
                <option value="QC_INSPECTOR">QC Inspector</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Kode Slot</label>
              <input
                type="text"
                value={inviteSlot}
                onChange={(e) => setInviteSlot(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">PIN 6-Digit</label>
              <input
                type="text"
                maxLength={6}
                value={invitePin}
                onChange={(e) => setInvitePin(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tautkan Teknisi</label>
              <select
                value={inviteTechId}
                onChange={(e) => setInviteTechId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2"
              >
                <option value="">Tidak ditautkan</option>
                {state.technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-xl border border-[var(--border-default)] px-3.5 py-2 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 font-bold text-[var(--text-inverted)]"
            >
              <Plus className="h-4 w-4" />
              Simpan Akun
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Clear Confirmation Modal */}
      <ModalDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Reset Semua Data Transaksi"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-3 text-xs">
          <p className="text-[var(--text-secondary)]">
            Semua order, sepatu, tahap kerja, QC, upah, payroll, OPEX, log WhatsApp, dan snapshot periode akan dikosongkan. Master layanan, katalog, stok, dan akun tim tetap dipertahankan.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setClearConfirmOpen(false)}
              className="rounded-xl border border-[var(--border-default)] px-3.5 py-2 font-semibold"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllOperationalData();
                setClearConfirmOpen(false);
              }}
              className="rounded-xl bg-[var(--error)] px-4 py-2 font-bold text-white"
            >
              Ya, Kosongkan Transaksi
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};

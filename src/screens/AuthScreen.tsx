import React, { useState } from 'react';
import { Lock, Monitor, Moon, ShieldCheck, Sparkles, Sun, UserCheck } from 'lucide-react';
import { ReShoesCard, StatusBadge } from '../components/SharedComponents';
import { useReShoes } from '../store/ReShoesContext';
import { APP_ROLE_LABELS, WorkshopMember } from '../types/models';

export const AuthScreen: React.FC = () => {
  const {
    state,
    loginAsMember,
    setAppearanceMode,
    loadDemoWorkshopData,
    isStandaloneApp,
    serverUrl,
    setServerUrl,
    testServerConnection,
    connectionStatus,
  } = useReShoes();
  const [selectedMember, setSelectedMember] = useState<WorkshopMember | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [requirePinCheck, setRequirePinCheck] = useState(false);
  const [serverUrlDraft, setServerUrlDraft] = useState(serverUrl);
  const [testingConn, setTestingConn] = useState(false);
  const [connTestResult, setConnTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const activeMembers = state.members.filter((m) => m.active);

  const handleSelectAndLogin = (member: WorkshopMember) => {
    if (!requirePinCheck) {
      loginAsMember(member.id);
      return;
    }
    setSelectedMember(member);
    setPinInput('');
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    loginAsMember(selectedMember.id, pinInput);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--text-primary)] sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Hero Brand Card */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[#101C28] text-white shadow-xl">
          <img
            src="/images/hero-workshop.jpg"
            alt="Workshop ReShoes"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <img
                src="/images/reshoes-logo.png"
                alt="ReShoes Logo"
                className="h-16 w-16 rounded-2xl border border-white/15 bg-[#101C28] object-cover shadow-md"
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#E5B339]">
                  Workshop Operations & Financial OS
                </div>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  ReShoes Shoecare
                </h1>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  Sistem produksi per-tahap, POS & thermal receipt, QC, payroll teknisi, hingga laba rugi akrual Owner.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 self-start rounded-xl border border-white/15 bg-black/30 p-1 sm:self-center">
              {(
                [
                  { mode: 'light', icon: <Sun className="h-3.5 w-3.5" />, label: 'Terang' },
                  { mode: 'dark', icon: <Moon className="h-3.5 w-3.5" />, label: 'Gelap' },
                  { mode: 'system', icon: <Monitor className="h-3.5 w-3.5" />, label: 'Sistem' },
                ] as const
              ).map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setAppearanceMode(item.mode)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    state.appearanceMode === item.mode
                      ? 'bg-[#E5B339] text-[#101C28]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Pilih Akun Workshop (6 Slot Aktif)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Masuk sesuai peran Anda untuk mengakses modul operasional, QC, atau keuangan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={requirePinCheck}
                onChange={(e) => {
                  setRequirePinCheck(e.target.checked);
                  setSelectedMember(null);
                }}
                className="accent-[var(--primary)]"
              />
              <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              Verifikasi PIN 6-Digit
            </label>
            {state.orders.length === 0 && (
              <button
                type="button"
                onClick={loadDemoWorkshopData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--primary-tint)] px-3 py-1.5 text-xs font-bold text-[var(--warning)] hover:opacity-90"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Muat Data Simulasi
              </button>
            )}
          </div>
        </div>

        {/* Account Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activeMembers.map((member) => {
            const isOwnerRole = member.role === 'OWNER';
            const isAdminRole = member.role === 'ADMIN' || member.role === 'QC_INSPECTOR';
            return (
              <ReShoesCard
                key={member.id}
                onClick={() => handleSelectAndLogin(member)}
                className="flex flex-col justify-between gap-3 hover:bg-[var(--surface-secondary)]/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isOwnerRole
                          ? 'bg-[#E5B339] text-[#101C28]'
                          : isAdminRole
                            ? 'bg-[var(--info-bg)] text-[var(--info)]'
                            : 'bg-[var(--surface-secondary)] text-[var(--text-primary)]'
                      }`}
                    >
                      {member.slotCode}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{member.displayName}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{member.email}</div>
                    </div>
                  </div>
                  <StatusBadge
                    label={APP_ROLE_LABELS[member.role]}
                    tone={isOwnerRole ? 'gold' : isAdminRole ? 'info' : 'neutral'}
                  />
                </div>

                <div className="flex items-center justify-between border-t border-[var(--divider-subtle)] pt-2.5 text-xs">
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    PIN Default: {member.pinCode}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[var(--primary)]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Masuk
                  </span>
                </div>
              </ReShoesCard>
            );
          })}
        </div>

        {/* PIN Confirmation Modal-like Card if PIN check enabled */}
        {requirePinCheck && selectedMember && (
          <ReShoesCard className="mx-auto max-w-md border-[var(--primary)]">
            <form onSubmit={handlePinSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
                <span className="text-sm font-bold">
                  Masukkan PIN 6-Digit untuk {selectedMember.displayName}
                </span>
              </div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={`Contoh: ${selectedMember.pinCode}`}
                className="font-mono-num w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-[var(--primary)]"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="rounded-xl border border-[var(--border-default)] px-3.5 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--text-inverted)]"
                >
                  Verifikasi & Masuk
                </button>
              </div>
            </form>
          </ReShoesCard>
        )}
        {isStandaloneApp && (
          <ReShoesCard className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold">Koneksi Server Workshop (Mode APK)</span>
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
                className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] px-3 py-2 font-semibold disabled:opacity-50"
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
      </div>
    </div>
  );
};

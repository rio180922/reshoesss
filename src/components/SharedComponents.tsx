import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X, LayoutGrid, Table as TableIcon } from 'lucide-react';
import {
  ARCHIVE_STATUS_LABELS,
  ASSIGNMENT_STATUS_LABELS,
  OPEX_STATUS_LABELS,
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYROLL_STATUS_LABELS,
  WA_DELIVERY_STATUS_LABELS,
  Shoe,
} from '../types/models';
import { formatDate } from '../utils/formatters';

export const ReShoesCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => {
  const base =
    'rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 sm:p-5 transition-colors';
  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        className={`${base} cursor-pointer hover:border-[var(--border-strong)] ${className}`}
      >
        {children}
      </div>
    );
  }
  return <div className={`${base} ${className}`}>{children}</div>;
};

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'gold';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-default)]',
  success: 'bg-[var(--success-bg)] text-[var(--success)] border-transparent',
  warning: 'bg-[var(--warning-bg)] text-[var(--warning)] border-transparent',
  error: 'bg-[var(--error-bg)] text-[var(--error)] border-transparent',
  info: 'bg-[var(--info-bg)] text-[var(--info)] border-transparent',
  purple: 'bg-[var(--accent-purple-bg)] text-[var(--accent-purple)] border-transparent',
  gold: 'bg-[var(--primary-tint)] text-[var(--warning)] border-transparent',
};

export const StatusBadge: React.FC<{ label: string; tone?: BadgeTone; className?: string }> = ({
  label,
  tone = 'neutral',
  className = '',
}) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight ${TONE_CLASSES[tone]} ${className}`}
  >
    {label}
  </span>
);

export function getStatusToneAndLabel(status: string): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
    case 'PAID':
    case 'RESET_EXECUTED':
    case 'OPENED_IN_WHATSAPP':
      return {
        label:
          ASSIGNMENT_STATUS_LABELS[status as keyof typeof ASSIGNMENT_STATUS_LABELS] ??
          ORDER_PAYMENT_STATUS_LABELS[status as keyof typeof ORDER_PAYMENT_STATUS_LABELS] ??
          ARCHIVE_STATUS_LABELS[status as keyof typeof ARCHIVE_STATUS_LABELS] ??
          WA_DELIVERY_STATUS_LABELS[status as keyof typeof WA_DELIVERY_STATUS_LABELS] ??
          status,
        tone: 'success',
      };
    case 'PENDING_QC':
    case 'DP':
    case 'PARTIALLY_PAID':
    case 'PENDING_APPROVAL':
    case 'REVIEWED':
    case 'VERIFIED':
      return {
        label:
          ASSIGNMENT_STATUS_LABELS[status as keyof typeof ASSIGNMENT_STATUS_LABELS] ??
          ORDER_PAYMENT_STATUS_LABELS[status as keyof typeof ORDER_PAYMENT_STATUS_LABELS] ??
          PAYROLL_STATUS_LABELS[status as keyof typeof PAYROLL_STATUS_LABELS] ??
          ARCHIVE_STATUS_LABELS[status as keyof typeof ARCHIVE_STATUS_LABELS] ??
          WA_DELIVERY_STATUS_LABELS[status as keyof typeof WA_DELIVERY_STATUS_LABELS] ??
          status,
        tone: 'warning',
      };
    case 'REWORK':
    case 'REJECTED':
    case 'UNPAID':
    case 'FAILED':
    case 'HOLD':
    case 'BLOCKED':
      return {
        label:
          ASSIGNMENT_STATUS_LABELS[status as keyof typeof ASSIGNMENT_STATUS_LABELS] ??
          OPEX_STATUS_LABELS[status as keyof typeof OPEX_STATUS_LABELS] ??
          ORDER_PAYMENT_STATUS_LABELS[status as keyof typeof ORDER_PAYMENT_STATUS_LABELS] ??
          WA_DELIVERY_STATUS_LABELS[status as keyof typeof WA_DELIVERY_STATUS_LABELS] ??
          status,
        tone: 'error',
      };
    case 'IN_PROGRESS':
    case 'CLAIMED':
    case 'OPEN':
    case 'READY':
      return {
        label:
          ASSIGNMENT_STATUS_LABELS[status as keyof typeof ASSIGNMENT_STATUS_LABELS] ??
          ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] ??
          status,
        tone: 'info',
      };
    case 'WAITING':
      return { label: ASSIGNMENT_STATUS_LABELS.WAITING, tone: 'purple' };
    case 'LOCKED':
      return { label: ASSIGNMENT_STATUS_LABELS.LOCKED, tone: 'neutral' };
    default:
      return {
        label:
          ASSIGNMENT_STATUS_LABELS[status as keyof typeof ASSIGNMENT_STATUS_LABELS] ??
          ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] ??
          PAYROLL_STATUS_LABELS[status as keyof typeof PAYROLL_STATUS_LABELS] ??
          status,
        tone: 'neutral',
      };
  }
}

export const KpiMetricCard: React.FC<{
  title: string;
  value: string;
  subtitle?: string;
  accent?: BadgeTone;
  icon?: React.ReactNode;
  onClick?: () => void;
}> = ({ title, value, subtitle, accent = 'neutral', icon, onClick }) => (
  <ReShoesCard onClick={onClick} className="flex flex-col justify-between gap-2">
    <div className="flex items-start justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {title}
      </span>
      {icon && (
        <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[accent]}`}>
          {icon}
        </span>
      )}
    </div>
    <div className="font-mono-num text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
      {value}
    </div>
    {subtitle && <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>}
  </ReShoesCard>
);

export const EmptyStateCard: React.FC<{
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}> = ({ icon, title, subtitle, action }) => (
  <ReShoesCard className="flex flex-col items-center justify-center py-10 text-center">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)]">
        {icon}
      </div>
    )}
    <h3 className="text-sm font-bold text-[var(--text-primary)]">{title}</h3>
    <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">{subtitle}</p>
    {action && <div className="mt-4">{action}</div>}
  </ReShoesCard>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-end justify-between gap-2">
    <div>
      <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">{title}</h2>
      {subtitle && <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export function FilterChipRow<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  selected: T;
  onSelect: (val: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = opt.value === selected;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(opt.value)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--text-inverted)]'
                : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className={`font-mono-num text-[11px] ${active ? 'opacity-85' : 'text-[var(--text-muted)]'}`}>
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

export function ResponsiveDataView<T>({
  data,
  columns,
  renderMobileCard,
  emptyState,
  defaultMode = 'table',
}: {
  data: T[];
  columns: TableColumn<T>[];
  renderMobileCard: (row: T) => React.ReactNode;
  emptyState: React.ReactNode;
  defaultMode?: 'table' | 'cards';
}) {
  const [mode, setMode] = React.useState<'table' | 'cards'>(defaultMode);

  if (data.length === 0) return <>{emptyState}</>;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5">
          <button
            type="button"
            onClick={() => setMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'table'
                ? 'bg-[var(--primary)] text-[var(--text-inverted)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            Tabel
          </button>
          <button
            type="button"
            onClick={() => setMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'cards'
                ? 'bg-[var(--primary)] text-[var(--text-inverted)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Kartu
          </button>
        </div>
      </div>

      {mode === 'table' ? (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--surface-secondary)]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--divider-subtle)]">
              {data.map((row, idx) => (
                <tr key={idx} className="hover:bg-[var(--surface-secondary)]/50">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-middle ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.map((row, idx) => (
            <React.Fragment key={idx}>{renderMobileCard(row)}</React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

export const ModalDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidthClass = 'max-w-xl', children }) => {
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div
        className={`flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const ShoeQrCodeModal: React.FC<{ shoe: Shoe | null; onClose: () => void }> = ({ shoe, onClose }) => (
  <ModalDialog
    open={Boolean(shoe)}
    onClose={onClose}
    title={`QR Tag Sepatu • ${shoe?.shoeCode ?? ''}`}
    subtitle={shoe ? `${shoe.brand}${shoe.model ? ` ${shoe.model}` : ''} — ${shoe.serviceName}` : ''}
    maxWidthClass="max-w-sm"
  >
    {shoe && (
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-2xl border border-[var(--border-default)] bg-white p-4">
          <QRCodeSVG value={shoe.qrPayload || shoe.shoeCode} size={200} level="M" />
        </div>
        <div className="w-full rounded-xl bg-[var(--surface-secondary)] p-3 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Order</span>
            <span className="font-mono-num font-bold">{shoe.orderNumber}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-[var(--text-muted)]">Pelanggan</span>
            <span className="font-semibold">{shoe.customerName}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-[var(--text-muted)]">Deadline</span>
            <span>{formatDate(shoe.deadlineMillis)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-xs font-bold text-[var(--text-inverted)]"
        >
          <Printer className="h-4 w-4" />
          Cetak Tag QR
        </button>
      </div>
    )}
  </ModalDialog>
);

export const FullScreenPhotoModal: React.FC<{
  imageUrl: string | null;
  caption?: string;
  onClose: () => void;
}> = ({ imageUrl, caption, onClose }) => {
  if (!imageUrl) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <div className="relative max-h-[85vh] max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          className="absolute -right-2 -top-10 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          aria-label="Tutup foto"
        >
          <X className="h-5 w-5" />
        </button>
        <img src={imageUrl} alt={caption || 'Dokumentasi'} className="max-h-[78vh] rounded-2xl object-contain" />
        {caption && <p className="mt-2 text-center text-xs text-white/85">{caption}</p>}
      </div>
    </div>
  );
};

export const PrintableDocumentModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-white text-slate-900 shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
};

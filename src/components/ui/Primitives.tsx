import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AlertCircle, CheckCircle2, Clock, Info, Loader2, ShieldAlert, X } from 'lucide-react';
import type { ToastItem } from '@/src/providers/AppContext.tsx';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-[#1C1B18] text-[#F9F8F5] hover:bg-[#32302B] dark:bg-[#C4A257] dark:text-[#141311] dark:hover:bg-[#D4B56C] border border-[#1C1B18] dark:border-[#C4A257]',
    secondary:
      'bg-[#9A7B38] text-white hover:bg-[#82662C] dark:bg-[#24221E] dark:text-[#F5F3EE] dark:hover:bg-[#2E2C27] border border-[#9A7B38] dark:border-[rgba(245,243,238,0.2)]',
    outline:
      'bg-transparent text-[#1C1B18] border border-[#1C1B18] hover:bg-[#F2EFE9] dark:text-[#F5F3EE] dark:border-[rgba(245,243,238,0.35)] dark:hover:bg-[#24221E]',
    ghost:
      'bg-transparent text-[#1C1B18]/75 hover:bg-[#F2EFE9] dark:text-[#F5F3EE]/80 dark:hover:bg-[#24221E] border border-transparent',
    danger:
      'bg-red-800 text-white hover:bg-red-900 dark:bg-red-700 dark:hover:bg-red-600 border border-red-800',
  };

  const sizes: Record<string, string> = {
    sm: 'min-h-[38px] px-3.5 py-1.5 text-xs',
    md: 'min-h-[42px] px-5 py-2 text-sm',
    lg: 'min-h-[48px] px-6 py-2.5 text-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-none font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7B38] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[42px] rounded-none border border-[rgba(28,27,24,0.18)] bg-[#F9F8F5] px-3.5 py-2 text-sm text-[#1C1B18] placeholder:text-[#1C1B18]/45 focus-visible:outline-none focus-visible:border-[#1C1B18] dark:border-[rgba(245,243,238,0.2)] dark:bg-[#141311] dark:text-[#F5F3EE] dark:placeholder:text-[#F5F3EE]/40 dark:focus-visible:border-[#C4A257] disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-none border border-[rgba(28,27,24,0.18)] bg-[#F9F8F5] px-3.5 py-2.5 text-sm text-[#1C1B18] placeholder:text-[#1C1B18]/45 focus-visible:outline-none focus-visible:border-[#1C1B18] dark:border-[rgba(245,243,238,0.2)] dark:bg-[#141311] dark:text-[#F5F3EE] dark:placeholder:text-[#F5F3EE]/40 dark:focus-visible:border-[#C4A257] disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full min-h-[42px] rounded-none border border-[rgba(28,27,24,0.18)] bg-[#F9F8F5] px-3.5 py-2 text-sm text-[#1C1B18] focus-visible:outline-none focus-visible:border-[#1C1B18] dark:border-[rgba(245,243,238,0.2)] dark:bg-[#141311] dark:text-[#F5F3EE] dark:focus-visible:border-[#C4A257] disabled:opacity-50 cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-none border border-[rgba(28,27,24,0.14)] bg-white p-6 dark:border-[rgba(245,243,238,0.15)] dark:bg-[#1C1B18]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatusLabel({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const isPositive = ['approved', 'accepted', 'confirmed', 'completed', 'final', 'reviewed', 'active'].includes(status);
  const isWarning = ['pending', 'under_review', 'more_info_required', 'awaiting_professional', 'appointment_requested', 'rescheduled', 'awaiting_review', 'revision_requested', 'invited'].includes(status);
  const isDanger = ['rejected', 'suspended', 'declined', 'cancelled', 'no_show', 'revoked', 'expired'].includes(status);

  const colorClass = isPositive
    ? 'text-emerald-800 dark:text-emerald-400'
    : isWarning
    ? 'text-[#9A7B38] dark:text-[#C4A257]'
    : isDanger
    ? 'text-red-800 dark:text-red-400'
    : 'text-[#1C1B18]/70 dark:text-[#F5F3EE]/70';

  const IconComp = isPositive ? CheckCircle2 : isWarning ? Clock : isDanger ? ShieldAlert : Info;

  return (
    <span className={cn('inline-flex items-center gap-1.5 font-mono-label text-[11px] font-bold whitespace-nowrap shrink-0', colorClass)}>
      <IconComp className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function LoadingState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-[#9A7B38] dark:text-[#C4A257]" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center border border-dashed border-[rgba(28,27,24,0.2)] dark:border-[rgba(245,243,238,0.2)] gap-4">
      <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 max-w-md">{title}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 p-4 border border-red-300 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200 text-sm">
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger,
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141311]/70 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md border border-[#1C1B18] bg-[#F9F8F5] p-6 shadow-[6px_6px_0px_#1C1B18] dark:border-[#C4A257] dark:bg-[#1C1B18] dark:shadow-[6px_6px_0px_#C4A257] space-y-4">
        <h3 className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{title}</h3>
        <p className="text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-center justify-between gap-3 border px-4 py-3 text-sm shadow-lg',
            toast.type === 'error'
              ? 'border-red-400 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
              : toast.type === 'success'
              ? 'border-emerald-700 bg-white text-[#1C1B18] dark:border-emerald-600 dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
              : 'border-[#1C1B18] bg-white text-[#1C1B18] dark:border-[#C4A257] dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
          )}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => onDismiss(toast.id)}
            className="p-1 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

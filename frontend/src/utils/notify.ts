import { toast } from 'sonner';
import Swal from 'sweetalert2';

/**
 * Extracts a clean, user-friendly error message from Fetch, Axios, or PHP API errors.
 */
export function extractApiError(err: unknown, fallback = 'Operation failed. Please try again.'): string {
  if (!err) return fallback;
  let msg = '';

  if (typeof err === 'string') {
    msg = err;
  } else if (typeof err === 'object') {
    const e = err as any;
    msg =
      e?.response?.data?.message ||
      e?.response?.data?.detail ||
      e?.response?.data?.error ||
      e?.detail ||
      e?.message ||
      '';
  }

  msg = String(msg || '').trim();
  if (!msg) return fallback;

  if (/failed to fetch|networkerror|network error|load failed/i.test(msg)) {
    return 'Network error: Unable to reach the server. Please check your connection.';
  }
  if (/SQLSTATE|PDOException|Stack trace:/i.test(msg)) {
    // Keep duplicate entry hint if present, otherwise sanitize raw SQL
    if (/duplicate entry/i.test(msg)) {
      return 'Duplicate record: This entry already exists.';
    }
    return 'A server database error occurred. Please try again or contact support.';
  }
  return msg;
}

const dedupeId = (prefix: string, message: string, customId?: string | number): string => {
  if (customId !== undefined) return String(customId);
  return `${prefix}:${message.slice(0, 80)}`;
};

export const notify = {
  success(message: string, id?: string | number) {
    return toast.success(message, {
      id: dedupeId('ok', message, id),
      duration: 3000,
    });
  },

  error(errOrMessage: unknown, fallback = 'Something went wrong.', id?: string | number) {
    const message = extractApiError(errOrMessage, fallback);
    return toast.error(message, {
      id: dedupeId('err', message, id),
      duration: 4500,
    });
  },

  warning(message: string, id?: string | number) {
    return toast.warning(message, {
      id: dedupeId('warn', message, id),
      duration: 3500,
    });
  },

  info(message: string, id?: string | number) {
    return toast.info(message, {
      id: dedupeId('info', message, id),
      duration: 3000,
    });
  },

  loading(message: string, id?: string | number) {
    return toast.loading(message, {
      id: dedupeId('load', message, id),
    });
  },

  dismiss(id?: string | number) {
    toast.dismiss(id);
  },
};

export interface ConfirmOptions {
  title?: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  icon?: 'warning' | 'question' | 'info' | 'error';
  confirmColor?: string;
}

export async function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const result = await Swal.fire({
    title: opts.title || 'Are you sure?',
    text: opts.text,
    icon: opts.icon || 'warning',
    showCancelButton: true,
    confirmButtonText: opts.confirmText || 'Yes, Proceed',
    cancelButtonText: opts.cancelText || 'Cancel',
    confirmButtonColor: opts.confirmColor || '#e11d48',
    cancelButtonColor: '#64748b',
    focusCancel: true,
    background: isDark ? '#12161f' : '#ffffff',
    color: isDark ? '#f1f5f9' : '#0f172a',
    customClass: {
      popup: 'rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10',
      confirmButton: 'px-4 py-2 rounded-xl font-semibold text-xs',
      cancelButton: 'px-4 py-2 rounded-xl font-semibold text-xs',
    },
  });
  return Boolean(result.isConfirmed);
}

export async function confirmDelete(
  text: string = 'This record will be permanently deleted or cancelled.',
  title: string = 'Confirm Delete'
): Promise<boolean> {
  return confirmAction({
    title,
    text,
    confirmText: 'Yes, Delete',
    cancelText: 'Cancel',
    icon: 'warning',
    confirmColor: '#e11d48',
  });
}

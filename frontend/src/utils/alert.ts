/**
 * RUDRA SILVER ERP - SweetAlert2 Notification & Confirmation Utility
 * Provides standardized alerts matching the white-mode and royal-blue theme.
 */

import Swal, { SweetAlertResult } from 'sweetalert2';
import { notify, confirmDelete } from './notify';

export { Swal };

/**
 * Show Success Toast via Sonner
 */
export async function showSuccessAlert(
  message: string = 'Operation completed successfully.',
  _title: string = 'Success!'
): Promise<SweetAlertResult> {
  notify.success(message);
  return { isConfirmed: true, isDenied: false, isDismissed: false, value: true } as SweetAlertResult;
}

/**
 * Show Error Toast via Sonner
 */
export async function showErrorAlert(
  message: string = 'Operation failed. Please try again.',
  _title: string = 'Error!'
): Promise<SweetAlertResult> {
  notify.error(message);
  return { isConfirmed: true, isDenied: false, isDismissed: false, value: true } as SweetAlertResult;
}

/**
 * Show Warning / Form Validation Alert
 * (Suppressed: As per requirement, modal popups for form validation errors are disabled.
 * Inline field-wise errors are displayed below inputs instead.)
 */
export async function showValidationAlert(
  message: string = 'Please fill in all required fields.',
  title: string = 'Validation Warning'
): Promise<SweetAlertResult> {
  console.warn(`[Validation Alert Suppressed] ${title}: ${message}`);
  return {
    isConfirmed: true,
    isDenied: false,
    isDismissed: false,
    value: true,
  } as SweetAlertResult;
}

/**
 * Show Delete Confirmation Dialog
 * Returns Promise<SweetAlertResult> with .isConfirmed boolean
 */
export async function showDeleteConfirmDialog(
  message: string = 'This record will be deleted.',
  title: string = 'Are you sure?'
): Promise<SweetAlertResult> {
  const isConfirmed = await confirmDelete(message, title);
  return { isConfirmed, isDenied: false, isDismissed: !isConfirmed, value: isConfirmed } as SweetAlertResult;
}

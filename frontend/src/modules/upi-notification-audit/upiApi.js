import { apiClient } from '../auth-customer/apiClient.js';

/**
 * UPI API.
 *
 * All calls route through the shared apiClient, which attaches the auth module's JWT as
 * `Authorization: Bearer <token>`. SecurityConfig ends with `anyRequest().authenticated()`, so a
 * bare fetch() here returns 401 regardless of the signed-in session.
 *
 * UPI leans on the ApiError body far more than the HTTP status: INVALID_UPI_PIN, UPI_PIN_LOCKED,
 * UPI_DAILY_COUNT_EXCEEDED, QR_NOT_RECOGNIZED and QR_AMOUNT_MISMATCH all carry the meaning the
 * screen needs to show, and apiClient lifts `errorCode` and `status` onto the thrown Error so those
 * codes reach the UI intact.
 */

export function fetchProfiles(customerId) {
  return apiClient.get(`/upi/profile?customerId=${encodeURIComponent(customerId)}`);
}

export function createProfile({ customerId, vpa, defaultAccountId, upiPin }) {
  return apiClient.post('/upi/profile', { customerId, vpa, defaultAccountId, upiPin });
}

export function changePin({ vpa, currentUpiPin, newUpiPin }) {
  return apiClient.post('/upi/pin', { vpa, currentUpiPin, newUpiPin });
}

export function pay({ payerVpa, payeeVpa, amount, upiPin, qrPayload }, idempotencyKey) {
  return apiClient.post(
    '/upi/pay',
    { payerVpa, payeeVpa, amount, upiPin, qrPayload: qrPayload || null },
    { headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {} }
  );
}

export function generateQr({ vpa, merchantName, fixedAmount, dynamic }) {
  return apiClient.post('/upi/qr', {
    vpa,
    merchantName,
    fixedAmount: fixedAmount === '' || fixedAmount == null ? null : Number(fixedAmount),
    dynamic
  });
}

export function scanQr(qrPayload) {
  return apiClient.post('/upi/qr/scan', { qrPayload });
}

export function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `key-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

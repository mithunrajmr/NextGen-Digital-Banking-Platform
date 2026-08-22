import { apiClient } from '../auth-customer/apiClient.js';

/**
 * Transaction Engine API.
 *
 * All calls route through the shared apiClient, which attaches the auth module's JWT as
 * `Authorization: Bearer <token>`. SecurityConfig ends with `anyRequest().authenticated()`, so a
 * bare fetch() here returns 401 regardless of the signed-in session.
 *
 * The engine communicates business-rule rejections through the ApiError body
 * ({ statusCode, errorCode, message }), not just the HTTP status. Those rejections are the
 * interesting part of this module — daily ceilings, duplicate shields, idempotency — and apiClient
 * lifts `errorCode` and `status` onto the thrown Error so the UI can render them verbatim instead
 * of a generic "request failed".
 */

export function fetchAccounts(customerId) {
  return apiClient.get(`/accounts?customerId=${encodeURIComponent(customerId)}`);
}

export function fetchBalance(accountId) {
  return apiClient.get(`/accounts/${encodeURIComponent(accountId)}/balance`);
}

export function openAccount({ customerId, accountType, currency = 'INR' }) {
  return apiClient.post('/accounts', { customerId, accountType, currency });
}

export function fetchHistory(accountId) {
  return apiClient.get(`/transactions/history?accountId=${encodeURIComponent(accountId)}`);
}

export function deposit({ destinationAccountId, amount, narrative }) {
  return apiClient.post('/transactions/deposit', { destinationAccountId, amount, narrative });
}

export function withdraw({ sourceAccountId, amount, narrative }) {
  return apiClient.post('/transactions/withdraw', { sourceAccountId, amount, narrative });
}

/**
 * BR-TXN-001: the backend deduplicates on X-Idempotency-Key, so replaying a key returns the
 * original transaction rather than moving money twice.
 */
export function transfer({ sourceAccountId, destinationAccountId, amount, narrative }, idempotencyKey) {
  return apiClient.post(
    '/transactions/transfer',
    { sourceAccountId, destinationAccountId, amount, narrative },
    { headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {} }
  );
}

export function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `key-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

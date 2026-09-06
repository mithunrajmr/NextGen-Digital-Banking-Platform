import { apiClient } from '../auth-customer/apiClient.js';

/**
 * Account & Card API.
 *
 * Every call routes through the shared apiClient so the JWT from the auth module is attached as
 * `Authorization: Bearer <token>`. SecurityConfig ends with `anyRequest().authenticated()`, so a
 * bare fetch() here returns 401 regardless of the signed-in session.
 *
 * apiClient also unwraps the ApiError body ({ statusCode, errorCode, message }) onto the thrown
 * Error, so callers can branch on `err.errorCode` / `err.status` instead of a generic failure.
 */

export async function fetchCustomerAccounts(customerId) {
  return apiClient.get(`/accounts?customerId=${encodeURIComponent(customerId)}`);
}

export async function openAccount(payload) {
  return apiClient.post('/accounts', payload);
}

/**
 * Freeze/unfreeze are restricted to BANK_STAFF and ADMIN in AccountController, so a CUSTOMER
 * calling these gets 403 ACCESS_DENIED. Callers gate the control on role rather than relying on
 * the rejection.
 */
export async function freezeAccount(accountId, reason) {
  return apiClient.post(`/accounts/${encodeURIComponent(accountId)}/freeze`, { freezeReason: reason });
}

export async function unfreezeAccount(accountId) {
  return apiClient.post(`/accounts/${encodeURIComponent(accountId)}/unfreeze`);
}

export async function fetchCustomerCards(customerId) {
  return apiClient.get(`/cards?customerId=${encodeURIComponent(customerId)}`);
}

export async function issueCard(payload) {
  return apiClient.post('/cards', payload);
}

export async function blockCard(cardId, reason) {
  return apiClient.post(`/cards/${encodeURIComponent(cardId)}/block`, { reason });
}

export async function unblockCard(cardId) {
  return apiClient.post(`/cards/${encodeURIComponent(cardId)}/unblock`);
}

export async function updateCardLimits(cardId, payload) {
  return apiClient.put(`/cards/${encodeURIComponent(cardId)}/limits`, payload);
}


import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from './authApi.js';
import { customerApi } from './customerApi.js';
import { getAuthToken, setAuthToken, clearAuthToken, registerUnauthorizedHandler } from './apiClient.js';

const AuthContext = createContext(null);

function parseJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function isTokenExpired(payload) {
  if (!payload || !payload.exp) return true;
  const nowInSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= nowInSeconds;
}

export const AuthProvider = ({ children }) => {
  const [accessToken, setAccessTokenState] = useState(null);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // The banking modules are foreign-keyed to cust_profiles.id, which is a different identity from
  // the auth_users.id carried in the JWT (`user.userId`). Resolving it here means every consumer
  // reads one authenticated customerId instead of being handed one.
  const [customerProfile, setCustomerProfile] = useState(null);
  const [profileResolved, setProfileResolved] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Invalidates in-flight profile loads so a logout (or a fast re-login) can't be overwritten by a
  // response that was already on the wire.
  const profileRequestRef = useRef(0);

  const logout = useCallback(() => {
    profileRequestRef.current += 1;
    clearAuthToken();
    setAccessTokenState(null);
    setUser(null);
    setRole(null);
    setCustomerProfile(null);
    setProfileResolved(false);
    setProfileError('');
  }, []);

  const loadCustomerProfile = useCallback(async () => {
    const seq = (profileRequestRef.current += 1);
    const isCurrent = () => seq === profileRequestRef.current;

    if (isCurrent()) setProfileError('');

    try {
      const profile = await customerApi.getCustomerProfile();
      if (isCurrent()) {
        setCustomerProfile(profile);
        setProfileError('');
      }
      return profile;
    } catch (err) {
      if (!isCurrent()) return null;

      setCustomerProfile(null);
      const status = err.status ?? err.statusCode;

      if (status === 404) {
        // Expected state, not a failure: the customer authenticated against auth_users but has no
        // cust_profiles row yet, so there is no customerId to bind accounts/transactions/UPI to.
        // Consumers branch on `hasProfile` and prompt for onboarding.
        setProfileError('');
      } else if (status === 401) {
        // The apiClient unauthorized handler is already tearing the session down; surfacing an
        // error banner on top of the redirect to login would just be noise.
        setProfileError('');
      } else {
        setProfileError(err.message || 'Unable to load your customer profile.');
      }
      return null;
    } finally {
      if (isCurrent()) setProfileResolved(true);
    }
  }, []);

  const initializeAuth = useCallback(() => {
    const storedToken = getAuthToken();
    if (storedToken) {
      const payload = parseJwtPayload(storedToken);
      if (payload && !isTokenExpired(payload)) {
        setAccessTokenState(storedToken);
        setUser({
          username: payload.sub,
          userId: payload.userId,
          role: payload.role,
        });
        setRole(payload.role || 'CUSTOMER');
      } else {
        clearAuthToken();
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    initializeAuth();
    registerUnauthorizedHandler(() => {
      logout();
    });
  }, [initializeAuth, logout]);

  // Resolve the customer profile whenever an authenticated CUSTOMER session exists — on login and
  // on a page reload that restored the token from sessionStorage. Staff and admin users have no
  // cust_profiles row of their own, so asking would only produce a 404.
  useEffect(() => {
    if (!accessToken || role !== 'CUSTOMER') {
      profileRequestRef.current += 1;
      setCustomerProfile(null);
      setProfileResolved(false);
      setProfileError('');
      return;
    }
    loadCustomerProfile();
  }, [accessToken, role, loadCustomerProfile]);

  const login = async (username, password, portal = 'CUSTOMER') => {
    const response = await authApi.login(username, password, portal);
    const token = response.accessToken;
    setAuthToken(token);
    setAccessTokenState(token);

    const payload = parseJwtPayload(token);
    if (payload) {
      setUser({
        username: payload.sub || username,
        userId: payload.userId,
        role: payload.role,
      });
      setRole(payload.role || 'CUSTOMER');
    } else {
      setUser({ username });
      setRole('CUSTOMER');
    }

    // The profile load is driven by the accessToken/role effect above, so it runs for both the
    // login path and the restored-session path without being duplicated here.
    return response;
  };

  const register = async (userData) => {
    return authApi.register(userData);
  };

  /**
   * Adopt a profile the caller already has in hand — the CreateProfileModal response, for example.
   * Without this, `customerId` would stay null until the next reload and the banking tabs would
   * keep showing the onboarding prompt to a customer who just onboarded.
   */
  const applyCustomerProfile = useCallback((profile) => {
    profileRequestRef.current += 1;
    setCustomerProfile(profile || null);
    setProfileResolved(true);
    setProfileError('');
  }, []);

  const isCustomerSession = Boolean(accessToken) && role === 'CUSTOMER';

  const value = {
    accessToken,
    user,
    role,
    isAuthenticated: Boolean(accessToken && user),
    isLoading,
    login,
    register,
    logout,

    // Customer identity for the account, transaction and UPI modules.
    customerProfile,
    customerId: customerProfile?.customerId ?? null,
    hasProfile: Boolean(customerProfile?.customerId),
    // Derived rather than stored, so the very first render of a restored session reports "loading"
    // instead of briefly reporting "no profile" and flashing the onboarding prompt.
    isProfileLoading: isCustomerSession && !profileResolved,
    profileError,
    refreshCustomerProfile: loadCustomerProfile,
    applyCustomerProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './modules/auth-customer/AuthContext.jsx';
import { LoginView } from './modules/auth-customer/LoginView.jsx';
import { StaffLoginView } from './modules/auth-customer/StaffLoginView.jsx';
import { RegisterView } from './modules/auth-customer/RegisterView.jsx';
import { StaffActivationView } from './modules/auth-customer/StaffActivationView.jsx';
import { CustomerProfileView } from './modules/auth-customer/CustomerProfileView.jsx';
import { StaffKycView } from './modules/auth-customer/StaffKycView.jsx';
import { AdminStaffManagementView } from './modules/auth-customer/AdminStaffManagementView.jsx';
import { AccountDashboard } from './modules/account-card';
import { TransactionWorkspace } from './modules/transaction';
import { UpiWorkspace } from './modules/upi-notification-audit';
import { ComponentShowcase } from './components/ComponentShowcase.jsx';
import { Button } from './components/Button.jsx';
import { StatusBadge } from './components/StatusBadge.jsx';
import { IconUser, IconShield, IconUsers, IconPalette, IconRefresh, IconLock, IconCreditCard, IconAlertTriangle } from './components/Icons.jsx';

const NAV_BUTTON_BASE = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  padding: 'var(--space-2) var(--space-4)',
  borderRadius: 'var(--radius-md)',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: '0.9rem',
  transition: 'all 0.2s ease',
};

const navButtonStyle = (active) => ({
  ...NAV_BUTTON_BASE,
  backgroundColor: active ? 'var(--color-pine-950)' : 'transparent',
  color: active ? 'var(--color-gold-500)' : 'var(--color-pine-950)',
});

const NOTICE_BASE = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-3)',
  padding: 'var(--space-4)',
  borderRadius: 'var(--radius-md)',
};

/**
 * Shown to a customer who is authenticated but has no cust_profiles row yet. The banking modules are
 * foreign-keyed to that row, so there is no customerId to load against — the fix is onboarding, not
 * an error.
 */
function ProfileRequiredNotice({ onGoToProfile }) {
  return (
    <div
      style={{
        ...NOTICE_BASE,
        flexDirection: 'column',
        textAlign: 'center',
        gap: 'var(--space-4)',
        padding: 'var(--space-8)',
        backgroundColor: 'var(--color-info-100, #e8f0fb)',
        border: '1px solid var(--color-info-600, #2563eb)',
        color: 'var(--color-pine-950)',
      }}
      role="status"
    >
      <IconUser size={36} />
      <div>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Complete your customer profile</h3>
        <p style={{ margin: 'var(--space-2) 0 0', color: 'var(--color-text-secondary)', maxWidth: '520px' }}>
          Accounts, transactions and UPI are all tied to your customer profile. Add your personal
          details, address and nominee to unlock them.
        </p>
      </div>
      <Button variant="primary" onClick={onGoToProfile}>
        Go to Customer Profile &amp; KYC
      </Button>
    </div>
  );
}

function MainApp() {
  const {
    isAuthenticated,
    isLoading,
    user,
    role,
    logout,
    customerId,
    customerProfile,
    hasProfile,
    isProfileLoading,
    profileError,
    refreshCustomerProfile,
  } = useAuth();

  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [activeTab, setActiveTab] = useState('profile');

  // Staff and admin have no cust_profiles row of their own, so the operator-style consoles need an
  // explicit subject. Customers never see this — they always act as themselves.
  const [operatorCustomerId, setOperatorCustomerId] = useState('');

  const isAdmin = role === 'ADMIN';
  const isStaff = role === 'BANK_STAFF';
  const isCustomer = role === 'CUSTOMER';
  const isStaffOrAdmin = isStaff || isAdmin;

  // Identity the banking modules are keyed to: the authenticated customer's cust_profiles id, or
  // the operator's chosen subject when staff/admin are driving the consoles.
  const effectiveCustomerId = isCustomer ? customerId : operatorCustomerId.trim();

  // Listen to browser navigation (back/forward)
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
  };

  // Set default tab according to role
  useEffect(() => {
    if (isAdmin) {
      setActiveTab('admin-staff');
    } else if (isStaff) {
      setActiveTab('staff-kyc');
    } else if (isCustomer) {
      setActiveTab('profile');
    }
  }, [role, isAdmin, isStaff, isCustomer]);

  // Wait for the stored token to be validated before deciding what to render, otherwise a reload of
  // a live session paints the login screen for a frame.
  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-cream-50)',
          color: 'var(--color-text-secondary)',
        }}
      >
        Restoring your secure session…
      </div>
    );
  }

  // Unauthenticated Navigation Logic
  if (!isAuthenticated) {
    // 1. Staff Activation (/staff/activate or /activate-staff)
    const isStaffActivationRoute =
      currentPath === '/staff/activate' ||
      currentPath.startsWith('/staff/activate') ||
      currentPath === '/activate-staff' ||
      currentPath.startsWith('/activate-staff');

    if (isStaffActivationRoute) {
      const searchToken = new URLSearchParams(window.location.search).get('token') || '';
      return (
        <StaffActivationView
          defaultToken={searchToken}
          onNavigateToLogin={() => navigateTo('/staff/login')}
        />
      );
    }

    // 2. Internal Staff & Admin Login (/staff/login or /staff)
    if (currentPath === '/staff/login' || currentPath === '/staff') {
      return (
        <StaffLoginView
          onNavigateToActivate={() => navigateTo('/staff/activate')}
          onNavigateToCustomerLogin={() => navigateTo('/login')}
        />
      );
    }

    // 3. Customer Registration (/register)
    if (currentPath === '/register') {
      return (
        <RegisterView
          onNavigateToLogin={() => navigateTo('/login')}
          onRegisterSuccess={() => navigateTo('/login')}
        />
      );
    }

    // 4. Default / Customer Banking Login (/login, /, etc.)
    return (
      <LoginView
        onNavigateToRegister={() => navigateTo('/register')}
      />
    );
  }

  const isBankingTab = activeTab === 'accounts' || activeTab === 'transactions' || activeTab === 'upi';
  const showOperatorSubject = isStaffOrAdmin && isBankingTab;

  /**
   * Gate the customerId-bound modules on a resolved identity. Rendering them without one produces
   * requests with an undefined customerId, which the API rejects as a validation error and reads to
   * the customer as a broken screen.
   */
  const withResolvedCustomer = (node) => {
    if (isCustomer) {
      if (isProfileLoading) {
        return (
          <div style={{ ...NOTICE_BASE, justifyContent: 'center', color: 'var(--color-text-secondary)' }}>
            Resolving your customer profile…
          </div>
        );
      }
      if (profileError) {
        return (
          <div
            style={{
              ...NOTICE_BASE,
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              backgroundColor: 'var(--color-danger-100)',
              border: '1px solid var(--color-danger-600)',
              color: 'var(--color-danger-600)',
            }}
            role="alert"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <IconAlertTriangle size={18} /> {profileError}
            </span>
            <Button variant="secondary" onClick={refreshCustomerProfile}>Retry</Button>
          </div>
        );
      }
      if (!hasProfile) {
        return <ProfileRequiredNotice onGoToProfile={() => setActiveTab('profile')} />;
      }
      return node;
    }

    if (!effectiveCustomerId) {
      return (
        <div
          style={{
            ...NOTICE_BASE,
            justifyContent: 'center',
            backgroundColor: 'var(--color-cream-100)',
            border: '1px dashed var(--color-cream-200)',
            color: 'var(--color-text-secondary)',
          }}
          role="status"
        >
          Enter the customer ID you are acting for to load this console.
        </div>
      );
    }
    return node;
  };

  // Authenticated Portal View
  return (
    <div className="app-shell" style={{ minHeight: '100vh', backgroundColor: 'var(--color-cream-50)' }}>
      {/* Top Header */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--space-4) var(--space-6)',
          backgroundColor: 'var(--color-pine-950)',
          color: 'var(--color-text-inverse)',
          borderBottom: '1px solid var(--color-pine-800)',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '1.15rem',
              color: 'var(--color-gold-500)',
              letterSpacing: '0.5px',
            }}
          >
            NEXTGEN DIGITAL BANK
          </span>
          {role && (
            <StatusBadge
              status={role === 'ADMIN' ? 'danger' : role === 'BANK_STAFF' ? 'warning' : 'success'}
              label={role}
            />
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--color-cream-100)' }}>
            Signed in as <strong>{user?.username}</strong>
            {isCustomer && customerProfile?.customerNumber && (
              <>
                {' · '}
                <code style={{ fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-gold-100)' }}>
                  {customerProfile.customerNumber}
                </code>
              </>
            )}
          </span>
          <Button
            variant="inverse"
            onClick={() => {
              logout();
              navigateTo(isStaffOrAdmin ? '/staff/login' : '/login');
            }}
          >
            Sign Out
          </Button>
        </div>
      </header>

      {/* Role-Aware Navigation Bar */}
      <nav
        style={{
          display: 'flex',
          gap: 'var(--space-2)',
          padding: 'var(--space-3) var(--space-6)',
          backgroundColor: 'var(--glass-fill-solid)',
          borderBottom: '1px solid var(--color-cream-200)',
          flexWrap: 'wrap',
        }}
      >
        {isCustomer && (
          <button type="button" onClick={() => setActiveTab('profile')} style={navButtonStyle(activeTab === 'profile')}>
            <IconUser size={16} /> Customer Profile & KYC
          </button>
        )}

        {isStaffOrAdmin && (
          <button type="button" onClick={() => setActiveTab('staff-kyc')} style={navButtonStyle(activeTab === 'staff-kyc')}>
            <IconShield size={16} /> Staff KYC Verification
          </button>
        )}

        {isAdmin && (
          <button type="button" onClick={() => setActiveTab('admin-staff')} style={navButtonStyle(activeTab === 'admin-staff')}>
            <IconUsers size={16} /> Admin Staff Management
          </button>
        )}

        <button type="button" onClick={() => setActiveTab('accounts')} style={navButtonStyle(activeTab === 'accounts')}>
          <IconCreditCard size={16} /> Accounts & Cards
        </button>

        <button type="button" onClick={() => setActiveTab('transactions')} style={navButtonStyle(activeTab === 'transactions')}>
          <IconRefresh size={16} /> Transactions
        </button>

        <button type="button" onClick={() => setActiveTab('upi')} style={navButtonStyle(activeTab === 'upi')}>
          <IconLock size={16} /> UPI
        </button>

        <button type="button" onClick={() => setActiveTab('showcase')} style={navButtonStyle(activeTab === 'showcase')}>
          <IconPalette size={16} /> UI Design Showcase
        </button>
      </nav>

      {/* Operator subject — staff and admin only. Customers are always the subject of their own
          session, so there is nothing to choose. */}
      {showOperatorSubject && (
        <section
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            flexWrap: 'wrap',
            padding: 'var(--space-3) var(--space-6)',
            backgroundColor: 'var(--color-cream-100)',
            borderBottom: '1px solid var(--color-cream-200)',
          }}
        >
          <label
            htmlFor="operator-customer-id"
            style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}
          >
            Acting for customer ID
          </label>
          <input
            id="operator-customer-id"
            value={operatorCustomerId}
            onChange={(e) => setOperatorCustomerId(e.target.value)}
            placeholder="cust_profiles UUID — find it in Staff KYC Verification"
            style={{
              flex: '1 1 320px',
              minWidth: '260px',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-cream-200)',
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '0.8rem',
            }}
          />
        </section>
      )}

      {/* Main Content View */}
      <main style={{ padding: 'var(--space-6)' }}>
        {activeTab === 'profile' && isCustomer && <CustomerProfileView />}
        {activeTab === 'staff-kyc' && isStaffOrAdmin && <StaffKycView />}
        {activeTab === 'admin-staff' && isAdmin && <AdminStaffManagementView />}
        {activeTab === 'accounts' &&
          withResolvedCustomer(
            <AccountDashboard customerId={effectiveCustomerId} canManageFreeze={isStaffOrAdmin} />
          )}
        {activeTab === 'transactions' &&
          withResolvedCustomer(<TransactionWorkspace customerId={effectiveCustomerId} />)}
        {activeTab === 'upi' && withResolvedCustomer(<UpiWorkspace customerId={effectiveCustomerId} />)}
        {activeTab === 'showcase' && <ComponentShowcase />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;

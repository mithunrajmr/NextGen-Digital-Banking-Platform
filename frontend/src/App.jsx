import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './modules/auth-customer/AuthContext.jsx';
import { LoginView } from './modules/auth-customer/LoginView.jsx';
import { StaffLoginView } from './modules/auth-customer/StaffLoginView.jsx';
import { RegisterView } from './modules/auth-customer/RegisterView.jsx';
import { StaffActivationView } from './modules/auth-customer/StaffActivationView.jsx';
import { CustomerProfileView } from './modules/auth-customer/CustomerProfileView.jsx';
import { StaffKycView } from './modules/auth-customer/StaffKycView.jsx';
import { AdminStaffManagementView } from './modules/auth-customer/AdminStaffManagementView.jsx';
import { TransactionWorkspace } from './modules/transaction';
import { UpiWorkspace } from './modules/upi-notification-audit';
import { ComponentShowcase } from './components/ComponentShowcase.jsx';
import { Button } from './components/Button.jsx';
import { StatusBadge } from './components/StatusBadge.jsx';
import { IconUser, IconShield, IconUsers, IconPalette, IconRefresh, IconLock } from './components/Icons.jsx';

// Local/demo customer identities for the operator-style Transaction and UPI consoles.
// TODO(unify): the Transaction and UPI modules take an explicit customerId, while the auth
// system resolves identity from the JWT. Until those modules are wired to the authenticated
// customer's profile id (and their endpoints secured under SecurityConfig), the acting customer
// is chosen here. See docs/PROJECT-STATUS.md "Integration follow-ups".
const SEEDED_CUSTOMERS = [
  { id: 'aaaaaaaa-0000-0000-0000-000000000001', label: 'Divya Payer' },
  { id: 'bbbbbbbb-0000-0000-0000-000000000002', label: 'Ankit Payee' },
];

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

function MainApp() {
  const { isAuthenticated, user, role, logout } = useAuth();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [activeTab, setActiveTab] = useState('profile');
  const [customerId, setCustomerId] = useState(SEEDED_CUSTOMERS[0].id);

  const isAdmin = role === 'ADMIN';
  const isStaff = role === 'BANK_STAFF';
  const isCustomer = role === 'CUSTOMER';
  const isStaffOrAdmin = isStaff || isAdmin;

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

  const showActingAsSelector = activeTab === 'transactions' || activeTab === 'upi';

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

      {/* Acting-as customer selector — only for the operator-style Transaction/UPI consoles */}
      {showActingAsSelector && (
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
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
            Acting as customer
          </span>
          {SEEDED_CUSTOMERS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCustomerId(c.id)}
              style={{
                ...NAV_BUTTON_BASE,
                padding: 'var(--space-1) var(--space-3)',
                fontSize: '0.85rem',
                backgroundColor: customerId === c.id ? 'var(--color-pine-950)' : 'var(--glass-fill-solid)',
                color: customerId === c.id ? 'var(--color-gold-500)' : 'var(--color-pine-950)',
              }}
            >
              {c.label}
            </button>
          ))}
          <input
            aria-label="Customer ID"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            style={{
              flex: '1 1 260px',
              minWidth: '240px',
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
        {activeTab === 'transactions' && <TransactionWorkspace customerId={customerId} />}
        {activeTab === 'upi' && <UpiWorkspace customerId={customerId} />}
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

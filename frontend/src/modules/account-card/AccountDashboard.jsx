import React, { useState, useEffect, useCallback } from 'react';
import HorizonCard from '../../components/HorizonCard';
import Button from '../../components/Button';
import StatusBadge from '../../components/StatusBadge';
import OpenAccountModal from './OpenAccountModal';
import IssueCardModal from './IssueCardModal';
import EditCardLimitsModal from './EditCardLimitsModal';
import CardManagementView from './CardManagementView';
import { fetchCustomerAccounts, fetchCustomerCards, freezeAccount, unfreezeAccount } from './accountCardApi';
import './AccountDashboard.css';

const formatMoney = (value, currency = 'INR') => {
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  return `${symbol} ${Number(value ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * StatusBadge only understands the four semantic tones, so AccountStatus has to be mapped onto one
 * — passing the raw enum through renders every account as "INFO".
 */
const accountTone = (status) => {
  if (status === 'ACTIVE') return 'success';
  if (status === 'FROZEN' || status === 'PENDING_APPROVAL' || status === 'CLOSURE_REQUESTED') return 'warning';
  if (status === 'CLOSED' || status === 'REJECTED') return 'danger';
  return 'info';
};

/**
 * Accounts & Cards console for the authenticated customer.
 *
 * `customerId` is the cust_profiles UUID resolved by AuthContext, not the JWT's auth_users id —
 * acc_accounts and card_cards are foreign-keyed to the former.
 */
export default function AccountDashboard({ customerId, canManageFreeze = false }) {
  const [accounts, setAccounts] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [editLimitsCard, setEditLimitsCard] = useState(null);
  const [activeTab, setActiveTab] = useState('accounts');

  const loadData = useCallback(async () => {
    if (!customerId) {
      setAccounts([]);
      setCards([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      // Both calls carry the JWT via apiClient; a failure here is a real failure, so it surfaces
      // instead of being replaced with a mock dataset. Fabricated balances in a banking screen are
      // worse than an honest error.
      const [accData, cardData] = await Promise.all([
        fetchCustomerAccounts(customerId),
        fetchCustomerCards(customerId)
      ]);
      setAccounts(Array.isArray(accData) ? accData : []);
      setCards(Array.isArray(cardData) ? cardData : []);
    } catch (err) {
      setAccounts([]);
      setCards([]);
      setError(err.message || 'Unable to load your accounts and cards.');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccountCreated = (newAccount) => {
    setAccounts((prev) => [...prev, newAccount]);
  };

  const handleCardCreated = async () => {
    await loadData();
    setActiveTab('cards');
  };

  const handleCardUpdated = (updatedCard) => {
    setCards((prev) =>
      prev.map((c) => (c.cardId === updatedCard.cardId ? updatedCard : c))
    );
  };

  const handleFreezeToggle = async (account) => {
    setActionError('');
    try {
      const res = account.status === 'FROZEN'
        ? await unfreezeAccount(account.accountId)
        : await freezeAccount(account.accountId, 'Customer self-service request');
      setAccounts((prev) => prev.map((a) => (a.accountId === res.accountId ? res : a)));
    } catch (err) {
      setActionError(err.message || 'Freeze action failed.');
    }
  };

  if (!customerId) {
    return (
      <div className="account-dashboard-container">
        <div className="dashboard-notice" role="status">
          Complete your customer profile to open accounts and issue cards.
        </div>
      </div>
    );
  }

  return (
    <div className="account-dashboard-container">
      <div className="dashboard-header">
        <div>
          <h2>Accounts &amp; Cards Management</h2>
          <p className="dashboard-subtitle">Overview of your bank accounts, debit/credit cards, and balance statements</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <Button onClick={() => setIsModalOpen(true)}>+ Open Account</Button>
          <Button
            variant="secondary"
            disabled={accounts.length === 0}
            onClick={() => setIsCardModalOpen(true)}
          >
            + Issue Card
          </Button>
        </div>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={loadData}>Retry</Button>
        </div>
      )}

      {actionError && (
        <div className="dashboard-error" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      <div className="dashboard-tabs">
        <button
          className={`tab-button ${activeTab === 'accounts' ? 'active' : ''}`}
          onClick={() => setActiveTab('accounts')}
        >
          Bank Accounts ({accounts.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'cards' ? 'active' : ''}`}
          onClick={() => setActiveTab('cards')}
        >
          Linked Cards ({cards.length})
        </button>
      </div>

      {loading ? (
        <div className="dashboard-loader">Loading accounts and card details...</div>
      ) : activeTab === 'accounts' ? (
        accounts.length === 0 ? (
          <div className="dashboard-notice">
            No accounts yet. Use “Open Account” to create your first savings or current account.
          </div>
        ) : (
          <div className="accounts-grid">
            {accounts.map((acc) => (
              <div key={acc.accountId} className="account-card-wrapper">
                <HorizonCard
                  accountType={`${acc.accountType} ACCOUNT`}
                  accountNumber={acc.accountNumber}
                  amount={formatMoney(acc.availableBalance ?? acc.balance, acc.currency)}
                  subtitle={`Available balance · Ledger ${formatMoney(acc.balance, acc.currency)}`}
                />
                <div className="account-card-actions">
                  <StatusBadge status={accountTone(acc.status)} label={acc.status} />
                  {/* AccountController restricts freeze/unfreeze to BANK_STAFF and ADMIN, so a
                      customer sees the state without a control that could only return 403. */}
                  {canManageFreeze && (
                    <Button
                      variant="secondary"
                      onClick={() => handleFreezeToggle(acc)}
                    >
                      {acc.status === 'FROZEN' ? 'Unfreeze' : 'Freeze'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <CardManagementView
          cards={cards}
          onCardUpdated={handleCardUpdated}
          onOpenIssueModal={() => setIsCardModalOpen(true)}
          onEditLimits={(card) => setEditLimitsCard(card)}
        />
      )}

      <OpenAccountModal
        customerId={customerId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAccountCreated={handleAccountCreated}
      />

      <IssueCardModal
        customerId={customerId}
        accounts={accounts}
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        onCardCreated={handleCardCreated}
      />

      <EditCardLimitsModal
        card={editLimitsCard}
        isOpen={editLimitsCard !== null}
        onClose={() => setEditLimitsCard(null)}
        onLimitsUpdated={loadData}
      />
    </div>
  );
}


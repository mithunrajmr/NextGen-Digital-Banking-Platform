import React, { useState, useEffect } from 'react';
import FormField from '../../components/FormField';
import Button from '../../components/Button';
import { issueCard } from './accountCardApi';
import './OpenAccountModal.css';

export default function IssueCardModal({ customerId, accounts, isOpen, onClose, onCardCreated }) {
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [cardType, setCardType] = useState('DEBIT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Set default selected account when accounts prop changes or modal opens
  useEffect(() => {
    if (accounts && accounts.length > 0) {
      const activeAccount = accounts.find((acc) => acc.status === 'ACTIVE') || accounts[0];
      setSelectedAccountId(activeAccount.accountId);
    } else {
      setSelectedAccountId('');
    }
  }, [accounts, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAccountId) {
      setError('Please select a valid account.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const newCard = await issueCard({
        accountId: selectedAccountId,
        customerId,
        cardType
      });
      onCardCreated(newCard);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to issue card');
    } finally {
      setLoading(false);
    }
  };

  const accountOptions = (accounts || []).map((acc) => ({
    value: acc.accountId,
    label: `${acc.accountType} (${acc.accountNumber}) · ${acc.status}`
  }));

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3>Issue New Debit/Credit Card</h3>
        {error && <div className="modal-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <FormField
            label="Linked Bank Account"
            type="select"
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            options={accountOptions}
            disabled={accountOptions.length === 0}
          />
          <FormField
            label="Card Type"
            type="select"
            value={cardType}
            onChange={(e) => setCardType(e.target.value)}
            options={[
              { value: 'DEBIT', label: 'Debit Card' },
              { value: 'CREDIT', label: 'Credit Card' }
            ]}
          />
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedAccountId}>
              {loading ? 'Issuing...' : 'Issue Card'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

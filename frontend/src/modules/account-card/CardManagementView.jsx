import React, { useState } from 'react';
import HorizonCard from '../../components/HorizonCard';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import { blockCard, unblockCard } from './accountCardApi';
import './CardManagementView.css';

const formatMoney = (value) =>
  `₹ ${Number(value ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('en-IN');
};

/**
 * StatusBadge only understands the four semantic tones, so CardStatus has to be mapped onto one —
 * passing the raw enum through renders every card as "INFO".
 */
const cardTone = (status) => {
  if (status === 'ACTIVE') return 'success';
  if (status === 'INACTIVE') return 'warning';
  if (status === 'BLOCKED' || status === 'CANCELLED' || status === 'EXPIRED') return 'danger';
  return 'info';
};

export default function CardManagementView({ cards, onCardUpdated, onOpenIssueModal, onEditLimits }) {
  const [loadingCardId, setLoadingCardId] = useState(null);
  const [error, setError] = useState('');

  const handleToggleBlock = async (card) => {
    setLoadingCardId(card.cardId);
    setError('');
    try {
      const updated = card.status === 'BLOCKED'
        ? await unblockCard(card.cardId)
        : await blockCard(card.cardId, 'CUSTOMER_REQUEST');
      onCardUpdated(updated);
    } catch (err) {
      setError(err.message || 'Card action failed.');
    } finally {
      setLoadingCardId(null);
    }
  };

  if (!cards || cards.length === 0) {
    return (
      <div className="card-empty-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
        <span>No active debit or credit cards issued yet.</span>
        {onOpenIssueModal && (
          <Button onClick={onOpenIssueModal}>
            Issue Debit/Credit Card
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      {error && <div className="card-action-error" role="alert">{error}</div>}

      <div className="card-management-grid">
        {cards.map((card) => (
          <div key={card.cardId} className="card-item-container">
            {/* HorizonCard's contract is (accountType, accountNumber, amount, subtitle) — card-shaped
                props like cardNumber/expiryDate are ignored and the component falls back to its
                hardcoded sample text, so the card's real data is mapped onto those four slots. */}
            <HorizonCard
              accountType={`${card.cardType} CARD · VISA`}
              accountNumber={card.maskedNumber}
              amount={formatMoney(card.dailyPosLimit)}
              subtitle={
                card.status === 'BLOCKED' && card.blockReason
                  ? `Blocked — ${card.blockReason}`
                  : `Daily POS limit · Expires ${formatDate(card.expiryDate)}`
              }
            />
            <div className="card-controls">
              <div className="card-status-row">
                <span className="card-status-label">Status:</span>
                <StatusBadge status={cardTone(card.status)} label={card.status} />
              </div>
              <div className="card-limits-preview">
                <div>Daily POS Limit: <strong>{formatMoney(card.dailyPosLimit)}</strong></div>
                <div>Daily ATM Limit: <strong>{formatMoney(card.dailyAtmLimit)}</strong></div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                {onEditLimits && (
                  <Button
                    variant="secondary"
                    disabled={card.status === 'BLOCKED' || loadingCardId === card.cardId}
                    onClick={() => onEditLimits(card)}
                  >
                    Edit Limits
                  </Button>
                )}
                <Button
                  variant={card.status === 'BLOCKED' ? 'primary' : 'secondary'}
                  disabled={loadingCardId === card.cardId}
                  onClick={() => handleToggleBlock(card)}
                >
                  {loadingCardId === card.cardId
                    ? 'Updating...'
                    : card.status === 'BLOCKED'
                    ? 'Unblock Card'
                    : 'Block Card'}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

import React, { useState, useEffect } from 'react';
import FormField from '../../components/FormField';
import Button from '../../components/Button';
import { updateCardLimits } from './accountCardApi';
import './OpenAccountModal.css';

export default function EditCardLimitsModal({ card, isOpen, onClose, onLimitsUpdated }) {
  const [dailyPosLimit, setDailyPosLimit] = useState('');
  const [dailyAtmLimit, setDailyAtmLimit] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (card) {
      setDailyPosLimit(card.dailyPosLimit !== undefined && card.dailyPosLimit !== null ? card.dailyPosLimit : '');
      setDailyAtmLimit(card.dailyAtmLimit !== undefined && card.dailyAtmLimit !== null ? card.dailyAtmLimit : '');
    } else {
      setDailyPosLimit('');
      setDailyAtmLimit('');
    }
  }, [card, isOpen]);

  if (!isOpen || !card) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const posNum = Number(dailyPosLimit);
    const atmNum = Number(dailyAtmLimit);

    if (Number.isNaN(posNum) || posNum < 0) {
      setError('Daily POS limit must be a non-negative number.');
      return;
    }
    if (Number.isNaN(atmNum) || atmNum < 0) {
      setError('Daily ATM limit must be a non-negative number.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await updateCardLimits(card.cardId, {
        dailyPosLimit: posNum,
        dailyAtmLimit: atmNum
      });
      onLimitsUpdated();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update card limits');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3>Update Card Limits ({card.cardType} · {card.maskedNumber})</h3>
        {error && <div className="modal-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <FormField
            label="Daily POS Limit (₹)"
            type="number"
            value={dailyPosLimit}
            onChange={(e) => setDailyPosLimit(e.target.value)}
            placeholder="e.g. 60000"
          />
          <FormField
            label="Daily ATM Limit (₹)"
            type="number"
            value={dailyAtmLimit}
            onChange={(e) => setDailyAtmLimit(e.target.value)}
            placeholder="e.g. 30000"
          />
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Limits'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

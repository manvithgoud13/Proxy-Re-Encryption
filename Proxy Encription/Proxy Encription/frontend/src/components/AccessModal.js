import React, { useState } from 'react';

function AccessModal({ fileId, onClose, onGrant }) {
  const [recipientAddress, setRecipientAddress] = useState('');
  const [expiryHours, setExpiryHours] = useState(24);

  const handleSubmit = (e) => {
    e.preventDefault();
    onGrant(recipientAddress, expiryHours);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Grant Access - File #{fileId}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Recipient Address:</label>
            <input
              type="text"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="0x..."
              required
            />
          </div>

          <div className="form-group">
            <label>Access Duration (hours, 0 for permanent):</label>
            <input
              type="number"
              value={expiryHours}
              onChange={(e) => setExpiryHours(parseInt(e.target.value))}
              min="0"
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="submit" style={{ flex: 1 }}>
              Grant Access
            </button>
            <button type="button" onClick={onClose} style={{ flex: 1, background: '#999' }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AccessModal;

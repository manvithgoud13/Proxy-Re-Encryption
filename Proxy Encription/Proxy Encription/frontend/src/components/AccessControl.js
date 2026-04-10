import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faKey, faUserShield, faLock, faClock, faInfoCircle, faSpinner } from '@fortawesome/free-solid-svg-icons';
import blockchainService from '../services/blockchain';
import proxyService from '../services/proxy';
import AFGHCrypto from '../utils/crypto';

const crypto = new AFGHCrypto();

function AccessControl({ account, keyPair, showError, showSuccess, addAuditLog }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientPublicKey, setRecipientPublicKey] = useState('');
  const [expiryHours, setExpiryHours] = useState(24);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadFiles();
  }, [account]);

  const loadFiles = async () => {
    try {
      setLoading(true);
      const fileIds = await blockchainService.getUserFiles(account);
      
      // Load files individually to skip deleted ones
      const filesData = [];
      for (const id of fileIds) {
        try {
          const metadata = await blockchainService.getFileMetadata(id);
          if (metadata.exists) {
            filesData.push(metadata);
          }
        } catch (err) {
          // Silently skip files that don't exist (were deleted)
          continue;
        }
      }
      
      setFiles(filesData);
    } catch (err) {
      showError('Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const handleGrantAccess = async () => {
    if (!selectedFile || !recipientAddress || !recipientPublicKey) {
      showError('Please fill all fields');
      return;
    }

    try {
      setProcessing(true);
      
      const publicKey = JSON.parse(recipientPublicKey);
      
      const { reEncryptionKey, keyId } = await proxyService.generateReEncryptionKey(
        keyPair.privateKey,
        publicKey,
        selectedFile.fileId
      );
      
      const expiryTime = expiryHours > 0 
        ? Math.floor(Date.now() / 1000) + (expiryHours * 3600)
        : 0;
      
      await blockchainService.grantAccess(selectedFile.fileId, recipientAddress, expiryTime);
      
      showSuccess('Access granted successfully');
      addAuditLog(
        'Access Granted',
        `File ID: ${selectedFile.fileId}, User: ${recipientAddress}, Key ID: ${keyId}`
      );
      
      setSelectedFile(null);
      setRecipientAddress('');
      setRecipientPublicKey('');
      setExpiryHours(24);
    } catch (err) {
      showError('Failed to grant access: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleRevoke = async (fileId, userAddress) => {
    if (!window.confirm('Are you sure you want to revoke access?')) {
      return;
    }

    try {
      await blockchainService.revokeAccess(fileId, userAddress);
      showSuccess('Access revoked');
      addAuditLog('Access Revoked', `File ID: ${fileId}, User: ${userAddress}`);
    } catch (err) {
      showError('Failed to revoke access');
    }
  };

  if (loading) {
    return <div className="loading">Loading files...</div>;
  }

  return (
    <div>
      <div className="section-header">
        <FontAwesomeIcon icon={faKey} className="section-icon" />
        <h2>Access Control Panel</h2>
      </div>
      
      <div className="access-control-section">
        <h3><FontAwesomeIcon icon={faUserShield} /> Grant Access</h3>
        
        <div className="form-group">
          <label><FontAwesomeIcon icon={faLock} /> Select File:</label>
          <select 
            value={selectedFile?.fileId || ''}
            onChange={(e) => {
              const file = files.find(f => f.fileId === parseInt(e.target.value));
              setSelectedFile(file);
            }}
            disabled={processing}
            className="form-control"
          >
            <option value="">-- Select a file --</option>
            {files.map(file => (
              <option key={file.fileId} value={file.fileId}>
                File #{file.fileId} - {file.ipfsCid.slice(0, 20)}...
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label><FontAwesomeIcon icon={faUserShield} /> Recipient Address:</label>
          <input
            type="text"
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder="0x..."
            disabled={processing}
            className="form-control"
          />
        </div>

        <div className="form-group">
          <label><FontAwesomeIcon icon={faKey} /> Recipient Public Key (JSON format):</label>
          <input
            type="text"
            value={recipientPublicKey}
            onChange={(e) => setRecipientPublicKey(e.target.value)}
            placeholder='{"x":"...","y":"..."}'
            disabled={processing}
            className="form-control"
          />
          <small className="form-hint">
            <FontAwesomeIcon icon={faInfoCircle} /> Recipient must share their public key with you
          </small>
        </div>

        <div className="form-group">
          <label><FontAwesomeIcon icon={faClock} /> Access Expiry (hours, 0 for no expiry):</label>
          <input
            type="number"
            value={expiryHours}
            onChange={(e) => setExpiryHours(parseInt(e.target.value))}
            min="0"
            disabled={processing}
            className="form-control"
          />
        </div>

        <button 
          onClick={handleGrantAccess}
          disabled={processing || !selectedFile}
          className="btn btn-primary btn-full"
        >
          <FontAwesomeIcon icon={processing ? faSpinner : faKey} spin={processing} />
          {processing ? ' Granting Access...' : ' Grant Access'}
        </button>
      </div>

      <div className="public-key-section">
        <h3><FontAwesomeIcon icon={faKey} /> Your Public Key</h3>
        <p className="section-description">
          <FontAwesomeIcon icon={faInfoCircle} /> Share this with others so they can grant you access to their files:
        </p>
        <textarea
          readOnly
          value={JSON.stringify(keyPair.publicKey)}
          className="public-key-textarea"
          onClick={(e) => {
            e.target.select();
            navigator.clipboard.writeText(e.target.value);
            showSuccess('Public key copied to clipboard');
          }}
        />
      </div>
    </div>
  );
}

export default AccessControl;

import React, { useState, useEffect, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolder, faDownload, faShare, faTrash, faFile, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import blockchainService from '../services/blockchain';
import ipfsService from '../services/ipfs';
import AFGHCrypto from '../utils/crypto';
import AccessModal from './AccessModal';

const crypto = new AFGHCrypto();

function MyFiles({ account, keyPair, showError, showSuccess, addAuditLog }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showAccessModal, setShowAccessModal] = useState(false);

  const loadFiles = useCallback(async () => {
    try {
      setLoading(true);
      const fileIds = await blockchainService.getUserFiles(account);
      
      // Load metadata for each file, skipping any that don't exist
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
      console.error('Failed to load files:', err);
      showError(`Failed to load files: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [account, showError]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleDownload = async (file) => {
    try {
      showSuccess('Downloading and decrypting...');
      
      // Download from IPFS
      let encryptedData;
      try {
        encryptedData = await ipfsService.downloadEncryptedFile(file.ipfsCid);
      } catch (ipfsErr) {
        console.error('IPFS download error:', ipfsErr);
        throw new Error('File not found in storage. It may have been cleared or session expired.');
      }
      
      // Decrypt the data
      let decryptedBuffer;
      try {
        decryptedBuffer = crypto.decrypt(encryptedData, keyPair.privateKey);
      } catch (decryptErr) {
        console.error('Decryption error:', decryptErr);
        throw new Error('Failed to decrypt file. Your encryption keys may not match.');
      }
      
      // Download the file
      const blob = new Blob([decryptedBuffer]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `file_${file.fileId}.dat`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      showSuccess('File downloaded and decrypted successfully');
      addAuditLog('File Downloaded', `File ID: ${file.fileId}`);
    } catch (err) {
      console.error('Failed to download file:', err);
      showError(`Download failed: ${err.message}`);
    }
  };

  const handleGrantAccess = (file) => {
    setSelectedFile(file);
    setShowAccessModal(true);
  };

  const handleAccessGranted = async (recipientAddress, expiryHours) => {
    try {
      // Validate recipient address
      if (!recipientAddress || recipientAddress.length !== 42 || !recipientAddress.startsWith('0x')) {
        throw new Error('Invalid recipient address format');
      }
      
      // Calculate expiry time
      const expiryTime = expiryHours > 0 
        ? Math.floor(Date.now() / 1000) + (expiryHours * 3600)
        : 0;
      
      // Grant access on blockchain
      await blockchainService.grantAccess(selectedFile.fileId, recipientAddress, expiryTime);
      
      showSuccess(`Access granted to ${recipientAddress.slice(0, 6)}...${recipientAddress.slice(-4)}`);
      addAuditLog('Access Granted', `File ID: ${selectedFile.fileId}, User: ${recipientAddress}`);
      setShowAccessModal(false);
      setSelectedFile(null);
    } catch (err) {
      console.error('Failed to grant access:', err);
      showError(`Share failed: ${err.message || 'Transaction rejected or failed'}`);
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Are you sure you want to delete File #${file.fileId}? This action cannot be undone.`)) {
      return;
    }

    try {
      // Delete from blockchain
      await blockchainService.deleteFile(file.fileId);
      
      // Try to clean up from IPFS storage (best effort)
      try {
        await ipfsService.deleteFile(file.ipfsCid);
      } catch (ipfsErr) {
        console.warn('Could not delete from IPFS:', ipfsErr.message);
        // Continue anyway - blockchain deletion is what matters
      }
      
      showSuccess(`File #${file.fileId} deleted successfully`);
      addAuditLog('File Deleted', `File ID: ${file.fileId}`);
      
      // Reload the file list
      await loadFiles();
    } catch (err) {
      console.error('Failed to delete file:', err);
      showError(`Delete failed: ${err.message || 'Transaction rejected or failed'}`);
    }
  };

  if (loading) {
    return <div className="loading">Loading your files...</div>;
  }

  if (files.length === 0) {
    return (
      <div className="empty-state">
        <h3>No files uploaded yet</h3>
        <p>Upload your first encrypted file to get started</p>
      </div>
    );
  }

  return (
    <div>
      {/* Info banner about mock IPFS storage */}
      <div style={{
        backgroundColor: '#fff3cd',
        border: '1px solid #ffc107',
        borderRadius: '4px',
        padding: '12px 16px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        <FontAwesomeIcon icon={faInfoCircle} style={{ color: '#856404', fontSize: '20px' }} />
        <div style={{ flex: 1, fontSize: '14px', color: '#856404' }}>
          <strong>Note:</strong> Mock IPFS uses browser sessionStorage (clears on page refresh). 
          If downloads fail, upload new files. For persistent storage, switch to real IPFS in ipfs.js.
        </div>
      </div>
      
      <div className="section-header">
        <FontAwesomeIcon icon={faFolder} className="section-icon" />
        <h2>My Files ({files.length})</h2>
      </div>
      <div className="file-list">
        {files.map((file) => (
          <div key={file.fileId} className="file-card">
            <div className="file-card-header">
              <FontAwesomeIcon icon={faFile} className="file-icon-large" />
              <div className="file-id">File #{file.fileId}</div>
            </div>
            <div className="file-info">
              <p><strong>IPFS CID:</strong> {file.ipfsCid.slice(0, 20)}...</p>
              <p><strong>Uploaded:</strong> {new Date(file.uploadTimestamp * 1000).toLocaleString()}</p>
              <p><strong>Owner:</strong> You</p>
            </div>
            <div className="file-actions">
              <button onClick={() => handleDownload(file)} className="btn btn-success">
                <FontAwesomeIcon icon={faDownload} /> Download
              </button>
              <button onClick={() => handleGrantAccess(file)} className="btn btn-info">
                <FontAwesomeIcon icon={faShare} /> Share
              </button>
              <button onClick={() => handleDelete(file)} className="btn btn-danger">
                <FontAwesomeIcon icon={faTrash} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAccessModal && (
        <AccessModal
          fileId={selectedFile.fileId}
          onClose={() => {
            setShowAccessModal(false);
            setSelectedFile(null);
          }}
          onGrant={handleAccessGranted}
        />
      )}
    </div>
  );
}

export default MyFiles;

import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShareNodes, faDownload, faFile, faClock } from '@fortawesome/free-solid-svg-icons';
import blockchainService from '../services/blockchain';
import ipfsService from '../services/ipfs';
import proxyService from '../services/proxy';
import AFGHCrypto from '../utils/crypto';

const crypto = new AFGHCrypto();

function SharedFiles({ account, keyPair, showError, showSuccess, addAuditLog }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSharedFiles();
  }, [account]);

  const loadSharedFiles = async () => {
    try {
      setLoading(true);
      const fileIds = await blockchainService.getSharedFiles(account);
      
      const filesData = await Promise.all(
        fileIds.map(async (id) => {
          try {
            const metadata = await blockchainService.getFileMetadata(id);
            const hasAccess = await blockchainService.checkAccess(id, account);
            const permission = await blockchainService.getAccessPermission(id, account);
            
            return {
              ...metadata,
              hasAccess,
              permission
            };
          } catch (err) {
            return null;
          }
        })
      );
      
      setFiles(filesData.filter(f => f && f.exists && f.hasAccess));
    } catch (err) {
      showError('Failed to load shared files');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      showSuccess('Downloading via proxy re-encryption...');
      
      let encryptedData;
      try {
        encryptedData = await ipfsService.downloadEncryptedFile(file.ipfsCid);
      } catch (ipfsErr) {
        throw new Error('File not found in storage. It may have been cleared or session expired.');
      }
      
      const keyId = `${file.fileId}_${keyPair.publicKey.x}`;
      let reEncryptionKey;
      
      try {
        reEncryptionKey = await proxyService.getReEncryptionKey(keyId);
      } catch (err) {
        showError('Re-encryption key not found. Owner must share the file with you first.');
        return;
      }
      
      let reEncryptedData;
      let decryptedBuffer;
      try {
        reEncryptedData = await proxyService.reEncrypt(encryptedData, reEncryptionKey);
        decryptedBuffer = crypto.decrypt(reEncryptedData, keyPair.privateKey);
      } catch (decryptErr) {
        throw new Error('Failed to decrypt file. Your encryption keys may not match.');
      }
      
      const blob = new Blob([decryptedBuffer]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shared_file_${file.fileId}.dat`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      showSuccess('File downloaded and decrypted');
      addAuditLog('Shared File Downloaded', `File ID: ${file.fileId}, Owner: ${file.owner}`);
    } catch (err) {
      console.error('Download error:', err);
      showError(`Failed to download file: ${err.message}`);
    }
  };

  if (loading) {
    return <div className="loading">Loading shared files...</div>;
  }

  if (files.length === 0) {
    return (
      <div className="empty-state">
        <h3>No files shared with you</h3>
        <p>Files shared by other users will appear here</p>
      </div>
    );
  }

  return (
    <div>
      <div className="section-header">
        <FontAwesomeIcon icon={faShareNodes} className="section-icon" />
        <h2>Shared With Me ({files.length})</h2>
      </div>
      <div className="file-list">
        {files.map((file) => (
          <div key={file.fileId} className="file-card">
            <div className="file-card-header">
              <FontAwesomeIcon icon={faFile} className="file-icon-large" />
              <div className="file-id">File #{file.fileId}</div>
              {file.permission.expiryTime > 0 && (
                <div className="file-expiry">
                  <FontAwesomeIcon icon={faClock} /> Expires: {new Date(file.permission.expiryTime * 1000).toLocaleString()}
                </div>
              )}
            </div>
            <div className="file-info">
              <p><strong>IPFS CID:</strong> {file.ipfsCid.slice(0, 20)}...</p>
              <p><strong>Owner:</strong> {file.owner.slice(0, 10)}...{file.owner.slice(-8)}</p>
              <p><strong>Shared:</strong> {new Date(file.permission.grantedAt * 1000).toLocaleString()}</p>
              <p>
                <strong>Access:</strong> 
                <span className={file.hasAccess ? 'status-active' : 'status-expired'}>
                  {file.hasAccess ? 'Active' : 'Expired'}
                </span>
              </p>
            </div>
            <div className="file-actions">
              <button 
                onClick={() => handleDownload(file)} 
                disabled={!file.hasAccess}
                className="btn btn-success"
              >
                <FontAwesomeIcon icon={faDownload} /> Download via Proxy
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SharedFiles;

import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUpload, faFile, faFolder, faRocket, faSpinner, faShieldAlt, faLock } from '@fortawesome/free-solid-svg-icons';
import blockchainService from '../services/blockchain';
import ipfsService from '../services/ipfs';
import AFGHCrypto from '../utils/crypto';
import { Buffer } from 'buffer';

// Make Buffer available globally for crypto libraries
window.Buffer = Buffer;

const crypto = new AFGHCrypto();

function UploadFile({ account, keyPair, showError, showSuccess, addAuditLog }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setFileName(file.name);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showError('Please select a file');
      return;
    }

    try {
      setUploading(true);
      setProgress('Reading file...');

      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const fileBuffer = Buffer.from(e.target.result);
          
          setProgress('Encrypting file with AFGH...');
          const encryptedData = crypto.encrypt(fileBuffer, keyPair.publicKey);
          
          setProgress('Uploading to IPFS...');
          const ipfsCid = await ipfsService.uploadEncryptedFile(encryptedData);
          
          setProgress('Storing metadata on blockchain...');
          const fileId = await blockchainService.uploadFile(ipfsCid);
          
          showSuccess(`File uploaded successfully! File ID: ${fileId}`);
          addAuditLog('File Uploaded', `File: ${fileName}, ID: ${fileId}, IPFS: ${ipfsCid}`);
          
          setSelectedFile(null);
          setFileName('');
          setProgress('');
        } catch (err) {
          console.error('Upload error:', err);
          showError(err.message);
          setProgress('');
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        showError('Failed to read file');
        setUploading(false);
        setProgress('');
      };

      reader.readAsArrayBuffer(selectedFile);
    } catch (err) {
      showError(err.message);
      setUploading(false);
      setProgress('');
    }
  };

  return (
    <div className="file-upload-section">
      <div className="section-header">
        <FontAwesomeIcon icon={faUpload} className="section-icon" />
        <h2>Upload Encrypted File</h2>
      </div>
      <p className="section-description">
        Files are encrypted client-side using AFGH Proxy Re-Encryption before being uploaded to IPFS.
      </p>

      <div className="file-input-wrapper">
        <input
          type="file"
          id="file-input"
          onChange={handleFileSelect}
          disabled={uploading}
          className="file-input-hidden"
        />
        <label htmlFor="file-input" className="file-input-label">
          <FontAwesomeIcon icon={selectedFile ? faFile : faFolder} />
          {selectedFile ? 'Change File' : 'Select File'}
        </label>
        
        {fileName && (
          <div className="selected-file">
            <FontAwesomeIcon icon={faFile} className="file-icon" />
            <strong>Selected:</strong> {fileName}
          </div>
        )}
      </div>

      {progress && (
        <div className="progress-box">
          <FontAwesomeIcon icon={faSpinner} spin className="progress-icon" />
          <strong>Progress:</strong> {progress}
        </div>
      )}

      <button 
        onClick={handleUpload} 
        disabled={!selectedFile || uploading}
        className="btn-primary btn-full"
      >
        <FontAwesomeIcon icon={uploading ? faSpinner : faRocket} spin={uploading} />
        {uploading ? ' Uploading...' : ' Upload & Encrypt'}
      </button>

      <div className="info-box">
        <h4><FontAwesomeIcon icon={faShieldAlt} /> How it works:</h4>
        <ol className="info-list">
          <li><FontAwesomeIcon icon={faLock} className="list-icon" /> File is encrypted locally with your public key (AFGH)</li>
          <li><FontAwesomeIcon icon={faUpload} className="list-icon" /> Encrypted file is uploaded to IPFS</li>
          <li><FontAwesomeIcon icon={faShieldAlt} className="list-icon" /> IPFS CID is stored on blockchain</li>
          <li><FontAwesomeIcon icon={faLock} className="list-icon" /> Only you can decrypt with your private key</li>
        </ol>
      </div>
    </div>
  );
}

export default UploadFile;

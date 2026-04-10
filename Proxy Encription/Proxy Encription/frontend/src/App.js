import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldAlt, faUpload, faFolder, faShareNodes, faKey, faChartLine, faWallet, faCheck, faExclamationTriangle, faCheckCircle } from '@fortawesome/free-solid-svg-icons';
import blockchainService from './services/blockchain';
import ipfsService from './services/ipfs';
import proxyService from './services/proxy';
import AFGHCrypto from './utils/crypto';
import UploadFile from './components/UploadFile';
import MyFiles from './components/MyFiles';
import SharedFiles from './components/SharedFiles';
import AccessControl from './components/AccessControl';
import AuditLog from './components/AuditLog';
import './App.css';

const crypto = new AFGHCrypto();

function App() {
  const [account, setAccount] = useState(null);
  const [keyPair, setKeyPair] = useState(null);
  const [activeTab, setActiveTab] = useState('upload');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const storedKeyPair = localStorage.getItem('keyPair');
      if (storedKeyPair) {
        setKeyPair(JSON.parse(storedKeyPair));
      }

      if (window.ethereum) {
        window.ethereum.on('accountsChanged', handleAccountsChanged);
      }
    } catch (err) {
      console.error('Initialization error:', err);
    }
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      setAccount(null);
      showError('Please connect to MetaMask');
    } else {
      setAccount(accounts[0]);
    }
  };

  const connectWallet = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const address = await blockchainService.connect();
      setAccount(address);
      
      if (!keyPair) {
        await generateKeys();
      }
      
      showSuccess('Wallet connected successfully');
      addAuditLog('Wallet Connected', `Address: ${address}`);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateKeys = async () => {
    // Warn if keys already exist
    if (keyPair) {
      const confirm = window.confirm(
        '⚠️ WARNING: Generating new keys will make ALL previously encrypted files UNREADABLE!\n\n' +
        'Existing files cannot be decrypted with new keys.\n\n' +
        'Are you sure you want to generate new keys?'
      );
      if (!confirm) return;
    }
    
    try {
      setLoading(true);
      const newKeyPair = crypto.generateKeyPair();
      setKeyPair(newKeyPair);
      localStorage.setItem('keyPair', JSON.stringify(newKeyPair));
      showSuccess('Encryption keys generated');
      addAuditLog('Keys Generated', 'New encryption key pair created');
    } catch (err) {
      showError('Failed to generate keys');
    } finally {
      setLoading(false);
    }
  };

  const showError = (message) => {
    setError(message);
    setTimeout(() => setError(null), 5000);
  };

  const showSuccess = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 5000);
  };

  const addAuditLog = (action, details) => {
    const log = {
      id: Date.now(),
      action,
      details,
      timestamp: new Date().toISOString(),
      account
    };
    setAuditLogs(prev => [log, ...prev]);
  };

  const renderTabContent = () => {
    if (!account || !keyPair) {
      return (
        <div className="empty-state">
          <h3>Please connect your wallet to continue</h3>
          <p>Connect MetaMask and generate encryption keys to use the system</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'upload':
        return <UploadFile 
          account={account} 
          keyPair={keyPair} 
          showError={showError}
          showSuccess={showSuccess}
          addAuditLog={addAuditLog}
        />;
      case 'myFiles':
        return <MyFiles 
          account={account} 
          keyPair={keyPair}
          showError={showError}
          showSuccess={showSuccess}
          addAuditLog={addAuditLog}
        />;
      case 'shared':
        return <SharedFiles 
          account={account} 
          keyPair={keyPair}
          showError={showError}
          showSuccess={showSuccess}
          addAuditLog={addAuditLog}
        />;
      case 'access':
        return <AccessControl 
          account={account} 
          keyPair={keyPair}
          showError={showError}
          showSuccess={showSuccess}
          addAuditLog={addAuditLog}
        />;
      case 'audit':
        return <AuditLog logs={auditLogs} />;
      default:
        return null;
    }
  };

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <div className="header-title">
            <FontAwesomeIcon icon={faShieldAlt} className="header-icon" />
            <h1>Proxy Encryption Storage</h1>
          </div>
          <p className="header-subtitle">AFGH Proxy Re-Encryption • Blockchain • IPFS</p>
        </header>

        <div className="wallet-section">
          <div className="wallet-info">
            {account ? (
              <>
                <div>
                  <strong>Connected:</strong>
                  <div className="address-display">{account}</div>
                </div>
                {keyPair && (
                  <div className="keys-status">
                    <FontAwesomeIcon icon={faCheckCircle} className="status-icon success" />
                    <strong>Encryption Keys:</strong> Active
                  </div>
                )}
              </>
            ) : (
              <div>
                <strong>Status:</strong> Not Connected
              </div>
            )}
            <div>
              {!account ? (
                <button onClick={connectWallet} disabled={loading} className="btn-primary">
                  <FontAwesomeIcon icon={faWallet} /> {loading ? 'Connecting...' : 'Connect Wallet'}
                </button>
              ) : !keyPair ? (
                <button onClick={generateKeys} disabled={loading} className="btn-primary">
                  <FontAwesomeIcon icon={faKey} /> Generate Keys
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {error && (
          <div className="error-message">
            <FontAwesomeIcon icon={faExclamationTriangle} /> {error}
          </div>
        )}

        {success && (
          <div className="success-message">
            <FontAwesomeIcon icon={faCheck} /> {success}
          </div>
        )}

        <div className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <FontAwesomeIcon icon={faUpload} /> Upload File
          </button>
          <button 
            className={`nav-tab ${activeTab === 'myFiles' ? 'active' : ''}`}
            onClick={() => setActiveTab('myFiles')}
          >
            <FontAwesomeIcon icon={faFolder} /> My Files
          </button>
          <button 
            className={`nav-tab ${activeTab === 'shared' ? 'active' : ''}`}
            onClick={() => setActiveTab('shared')}
          >
            <FontAwesomeIcon icon={faShareNodes} /> Shared With Me
          </button>
          <button 
            className={`nav-tab ${activeTab === 'access' ? 'active' : ''}`}
            onClick={() => setActiveTab('access')}
          >
            <FontAwesomeIcon icon={faKey} /> Access Control
          </button>
          <button 
            className={`nav-tab ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            <FontAwesomeIcon icon={faChartLine} /> Audit Log
          </button>
        </div>

        <div className="tab-content">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}

export default App;

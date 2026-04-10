# AFGH Proxy Re-Encryption Blockchain Storage System

Complete implementation of **Ateniese-Fu-Green-Hohenberger (AFGH) Proxy Re-Encryption** for secure decentralized file storage using Ethereum blockchain and IPFS.

## 🔐 Features

- **Client-side AFGH Encryption**: Files encrypted before upload using ECC secp256k1
- **Decentralized Storage**: Encrypted files stored on IPFS (Mock mode included)
- **Blockchain Access Control**: Smart contract manages permissions and metadata
- **Proxy Re-Encryption**: Zero-knowledge transformation for secure sharing
- **Time-based Access**: Grant temporary access with automatic expiration
- **Audit Trail**: Complete history of all actions
- **Professional UI**: Modern React interface with Font Awesome icons

## 🏗️ Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   React.js  │────▶│  Smart       │────▶│  Ganache    │
│   Frontend  │     │  Contract    │     │  Blockchain │
└─────────────┘     └──────────────┘     └─────────────┘
       │                                         
       │            ┌──────────────┐             
       └───────────▶│  Mock IPFS   │             
                    │  Storage     │             
                    └──────────────┘             
                           
       ┌──────────────┐
       │  Node.js     │
       │  Proxy       │
       │  Service     │
       └──────────────┘
```

## 📋 Prerequisites

- **Node.js** v16 or higher
- **Ganache** (GUI or CLI) - Local blockchain
- **MetaMask** browser extension
- **IPFS** (Optional - Mock IPFS included for testing)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Root dependencies (Hardhat, Smart Contracts)
npm install

# Backend dependencies (Proxy service)
cd backend
npm install
cd ..

# Frontend dependencies (React app)
cd frontend
npm install
cd ..
```

### 2. Start Ganache

**Option A: Ganache GUI**
- Download from [trufflesuite.com/ganache](https://trufflesuite.com/ganache)
- Start a workspace on port **7545**

**Option B: Ganache CLI**
```bash
npm install -g ganache
ganache -p 7545
```

Keep Ganache running in a separate terminal.

### 3. Deploy Smart Contract

```bash
# Compile contract
npx hardhat compile

# Deploy to Ganache
npx hardhat run scripts/deploy.js --network localhost
```

The contract address will be automatically saved to `.env` files.

### 4. Start Backend Proxy Service

```bash
cd backend
node server.js
```

Backend runs on: **http://localhost:5000**

Keep this running in a separate terminal.

### 5. Start Frontend

```bash
cd frontend
npm start
```

Frontend opens at: **http://localhost:3000**

### 6. Configure MetaMask

1. **Add Ganache Network**:
   - Network Name: `Ganache`
   - RPC URL: `http://127.0.0.1:7545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`

2. **Import Ganache Account**:
   - Click MetaMask menu → "Add account" → "Import account"
   - Copy private key from Ganache (click key icon next to any account)
   - Paste and import (You'll have 100 ETH for testing)

3. **Connect to App**:
   - Click "Connect Wallet" button
   - Approve MetaMask connection
   - Click "Generate Keys" to create encryption keys

## 📖 Usage Guide

### Upload Encrypted File

1. Go to **Upload File** tab
2. Click **Select File** and choose a file
3. Click **Upload & Encrypt**
4. Approve MetaMask transaction
5. File is encrypted locally, uploaded to Mock IPFS, and metadata stored on blockchain

### Download Your File

1. Go to **My Files** tab
2. Click **Download** on any file
3. File is downloaded from Mock IPFS and decrypted with your private key

### Share File with Another User

1. Go to **Access Control** tab
2. Copy your **Public Key** (auto-selected when clicked)
3. Share it with the recipient
4. Get recipient's public key
5. Select file, enter recipient address and public key
6. Set expiry time (hours, 0 = permanent)
7. Click **Grant Access**
8. Approve MetaMask transaction

### Access Shared Files

1. Go to **Shared With Me** tab
2. Files shared with you appear here
3. Click **Download via Proxy**
4. Proxy re-encrypts the file for you without decrypting
5. You decrypt with your private key

## 🔒 Security Architecture

### AFGH Proxy Re-Encryption Flow

```
Owner (Alice)                Proxy Server              Recipient (Bob)
     │                             │                         │
     │ 1. Generate key pair        │                         │
     │    (privA, pubA)            │                         │
     │                             │                         │
     │ 2. Encrypt file             │                         │
     │    E(file, pubA) = C1       │                         │
     │                             │                         │
     │ 3. Upload C1 to IPFS        │                         │
     │                             │                         │
     │ 4. Generate re-key          │                         │
     │    rk(privA, pubB) = rkAB   │                         │
     │                             │                         │
     │────────  rkAB  ────────────▶│                         │
     │                             │                         │
     │                             │ 5. Re-encrypt           │
     │                             │    ReEnc(C1, rkAB) = C2 │
     │                             │                         │
     │                             │────────  C2  ──────────▶│
     │                             │                         │
     │                             │                   6. Decrypt
     │                             │                      D(C2, privB) = file
```

### Key Security Properties

- ✅ **Client-side encryption**: Files encrypted in browser before upload
- ✅ **Zero-knowledge proxy**: Server never sees plaintext or private keys
- ✅ **Blockchain access control**: Immutable permission records
- ✅ **Forward secrecy**: Revoked access cannot decrypt new shares
- ✅ **Collusion resistance**: Proxy + unauthorized user cannot decrypt

## 🛠️ Technology Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React.js 18, ethers.js 6, Font Awesome |
| Backend | Node.js, Express.js |
| Blockchain | Solidity 0.8.19, Hardhat 2.17 |
| Storage | Mock IPFS (in-memory/sessionStorage) |
| Encryption | AFGH PRE with ECC secp256k1, AES-256 |
| Network | Ganache (Ethereum local network) |

## 📁 Project Structure

```
Proxy Encription/
├── contracts/
│   └── SecureFileStorage.sol      # Smart contract
├── backend/
│   ├── crypto/
│   │   └── afgh.js                # AFGH implementation
│   └── server.js                  # Proxy service
├── frontend/
│   ├── src/
│   │   ├── components/            # React components
│   │   ├── services/              # Blockchain, IPFS, Proxy clients
│   │   ├── utils/                 # Client-side crypto
│   │   ├── App.js                 # Main app
│   │   └── App.css                # Professional styling
│   └── public/
├── scripts/
│   └── deploy.js                  # Deployment script
├── hardhat.config.js              # Hardhat configuration
└── package.json                   # Dependencies
```

## 🧪 Mock IPFS Mode

The system uses **Mock IPFS** by default for easy testing without running IPFS daemon:

- Files stored in browser's **sessionStorage** (50MB+ quota)
- Persists during browser session
- Automatic fallback to in-memory storage if quota exceeded
- To use real IPFS: Set `USE_MOCK = false` in `frontend/src/services/ipfs.js`

## ⚙️ Configuration

### Environment Variables

**`.env` (root)**
```env
CONTRACT_ADDRESS=0x5D906976CDe8C484e14937Ce9d9c669b115F8C38
```

**`frontend/.env`**
```env
REACT_APP_CONTRACT_ADDRESS=0x5D906976CDe8C484e14937Ce9d9c669b115F8C38
REACT_APP_BACKEND_URL=http://localhost:5000
```

## 🐛 Troubleshooting

### MetaMask shows $0.00
Import a Ganache account with the private key from Ganache UI (click key icon).

### "File not found in mock IPFS"
Upload a new file after page refresh. Old files from in-memory storage are cleared on refresh.

### Backend port 5000 in use
Change port in `backend/server.js` and update `frontend/.env`

### Transaction errors
Ensure Ganache is running on port 7545 and MetaMask is connected to the right network.

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 📧 Support

For issues and questions, please open a GitHub issue.

---

Built with ❤️ using AFGH Proxy Re-Encryption

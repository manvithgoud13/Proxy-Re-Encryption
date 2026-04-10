# ⚡ Quick Start Guide

Get the AFGH Proxy Re-Encryption system running in 5 minutes!

## Prerequisites

- **Node.js v16+**: [Download here](https://nodejs.org/)
- **Ganache**: [Download GUI](https://trufflesuite.com/ganache) or install CLI: `npm install -g ganache`
- **MetaMask**: [Browser Extension](https://metamask.io/)

## Installation (1 minute)

```bash
# Clone or download the project
cd "Proxy Encription"

# Install all dependencies
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

## Setup (4 minutes)

### Step 1: Start Ganache (30 seconds)

**Ganache GUI:**
- Open Ganache → Click "Quickstart" → Port 7545 ✓

**Ganache CLI:**
```bash
ganache -p 7545
```

Leave running in Terminal 1.

### Step 2: Deploy Smart Contract (30 seconds)

```bash
# In a new terminal (Terminal 2)
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```

✅ Contract address saved automatically!

### Step 3: Start Backend (15 seconds)

```bash
# In Terminal 2
cd backend
node server.js
```

✅ Backend running on http://localhost:5000

Leave running.

### Step 4: Start Frontend (30 seconds)

```bash
# In a new terminal (Terminal 3)
cd frontend
npm start
```

✅ Opens http://localhost:3000 automatically

### Step 5: Configure MetaMask (2 minutes)

#### Add Ganache Network:
1. Click MetaMask → Networks dropdown → "Add Network"
2. Fill in:
   - **Network Name**: `Ganache`
   - **RPC URL**: `http://127.0.0.1:7545`
   - **Chain ID**: `1337`
   - **Currency**: `ETH`
3. Click "Save"

#### Import Test Account:
1. Open Ganache
2. Click the **key icon** 🔑 next to any account
3. Copy the private key
4. MetaMask → Menu → "Add account" → "Import account"
5. Paste private key → "Import"

✅ You now have 100 ETH!

#### Connect to App:
1. Go to http://localhost:3000
2. Click **"Connect Wallet"**
3. Approve MetaMask connection
4. Click **"Generate Keys"**

✅ You're ready to use the system!

---

## First Test (2 minutes)

### Upload a File:
1. **Upload File** tab → **Select File** → Choose any file
2. Click **Upload & Encrypt**
3. Approve MetaMask transaction
4. Wait for "File uploaded successfully!"

### Download Your File:
1. **My Files** tab
2. Click **Download** on your file
3. File decrypts and downloads automatically

🎉 **Success!** Your encrypted file system is working!

---

## Common Issues

| Problem | Solution |
|---------|----------|
| Port 7545 in use | Stop other Ganache instances or use `ganache -p 8545` and update `hardhat.config.js` |
| MetaMask shows $0 | Import Ganache account with private key (see Step 5) |
| Transaction fails | Check Ganache is running on 7545, MetaMask connected to Ganache network |
| Backend won't start | Kill process on port 5000: `npx kill-port 5000` or change port in `backend/server.js` |
| File not found | Upload a new file after page refresh (Mock IPFS clears on refresh) |

---

## What's Next?

### Test Access Control:
1. Import a second Ganache account into MetaMask
2. Go to **Access Control** tab
3. Copy your public key
4. Switch accounts in MetaMask
5. Grant access to the other account

### Test Proxy Re-Encryption:
1. Switch to the second account
2. Go to **Shared With Me** tab
3. Click **Download via Proxy**
4. File is re-encrypted for you without being decrypted!

---

## Architecture Overview

```
You (Browser)                                    Ganache Blockchain
    │                                                   │
    ├─ Generate Keys (Client-side)                     │
    ├─ Encrypt File (AFGH)                             │
    ├─ Upload to Mock IPFS ──────────────┐            │
    │                                      │            │
    └─ Store Metadata on Blockchain ──────┼───────────▶│
                                           │            │
    ┌──────────────────────────────────────┘            │
    │                                                   │
    ├─ Fetch Metadata from Blockchain ◀────────────────┤
    ├─ Download from Mock IPFS                         │
    └─ Decrypt File (Client-side)                      │

Proxy Server (Node.js)
    │
    ├─ Generate Re-encryption Keys
    ├─ Transform Ciphertext (Zero-knowledge)
    └─ Never sees plaintext or private keys
```

---

## Terminal Checklist

✅ **Terminal 1**: Ganache running  
✅ **Terminal 2**: Backend running  
✅ **Terminal 3**: Frontend running  
✅ **Browser**: http://localhost:3000 open  
✅ **MetaMask**: Connected to Ganache, Account imported

---

## System is Ready! 🚀

- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:5000
- **Blockchain**: Ganache port 7545
- **Storage**: Mock IPFS (sessionStorage)

For detailed documentation, see [README.md](README.md)

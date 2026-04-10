import { ethers } from 'ethers';
import SecureFileStorageABI from '../contracts/SecureFileStorage.json';

// Get contract address from imported JSON or environment variable
const CONTRACT_ADDRESS = SecureFileStorageABI.address || process.env.REACT_APP_CONTRACT_ADDRESS || '';

class BlockchainService {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contract = null;
    }

    async connect() {
        if (typeof window.ethereum === 'undefined') {
            throw new Error('MetaMask is not installed');
        }

        this.provider = new ethers.providers.Web3Provider(window.ethereum);
        await this.provider.send('eth_requestAccounts', []);
        this.signer = this.provider.getSigner();
        
        const address = await this.signer.getAddress();
        
        if (!CONTRACT_ADDRESS) {
            throw new Error('Contract address not found. Please deploy the contract first.');
        }
        
        this.contract = new ethers.Contract(
            CONTRACT_ADDRESS,
            SecureFileStorageABI.abi,
            this.signer
        );
        
        console.log('Connected to contract:', CONTRACT_ADDRESS);
        
        return address;
    }

    setContractAddress(address) {
        if (this.signer) {
            this.contract = new ethers.Contract(
                address,
                SecureFileStorageABI.abi,
                this.signer
            );
        }
    }

    async uploadFile(ipfsCid) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const tx = await this.contract.uploadFile(ipfsCid);
        const receipt = await tx.wait();
        
        const event = receipt.events.find(e => e.event === 'FileUploaded');
        const fileId = event.args.fileId.toNumber();
        
        return fileId;
    }

    async grantAccess(fileId, userAddress, expiryTime) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const tx = await this.contract.grantAccess(fileId, userAddress, expiryTime);
        await tx.wait();
        
        return true;
    }

    async revokeAccess(fileId, userAddress) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const tx = await this.contract.revokeAccess(fileId, userAddress);
        await tx.wait();
        
        return true;
    }

    async checkAccess(fileId, userAddress) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        return await this.contract.checkAccess(fileId, userAddress);
    }

    async getFileMetadata(fileId) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const metadata = await this.contract.getFileMetadata(fileId);
        
        return {
            fileId: metadata.fileId.toNumber(),
            ipfsCid: metadata.ipfsCid,
            owner: metadata.owner,
            uploadTimestamp: metadata.uploadTimestamp.toNumber(),
            exists: metadata.exists
        };
    }

    async getUserFiles(address) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const fileIds = await this.contract.getUserFiles(address);
        return fileIds.map(id => id.toNumber());
    }

    async getSharedFiles(address) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const fileIds = await this.contract.getSharedFiles(address);
        return fileIds.map(id => id.toNumber());
    }

    async getAccessPermission(fileId, userAddress) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const permission = await this.contract.getAccessPermission(fileId, userAddress);
        
        return {
            user: permission.user,
            expiryTime: permission.expiryTime.toNumber(),
            active: permission.active,
            grantedAt: permission.grantedAt.toNumber()
        };
    }

    async deleteFile(fileId) {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const tx = await this.contract.deleteFile(fileId);
        await tx.wait();
        
        return true;
    }

    async getTotalFiles() {
        if (!this.contract) throw new Error('Contract not initialized');
        
        const total = await this.contract.getTotalFiles();
        return total.toNumber();
    }

    onFileUploaded(callback) {
        if (!this.contract) return;
        
        this.contract.on('FileUploaded', (fileId, ipfsCid, owner, timestamp) => {
            callback({
                fileId: fileId.toNumber(),
                ipfsCid,
                owner,
                timestamp: timestamp.toNumber()
            });
        });
    }

    onAccessGranted(callback) {
        if (!this.contract) return;
        
        this.contract.on('AccessGranted', (fileId, owner, user, expiryTime, timestamp) => {
            callback({
                fileId: fileId.toNumber(),
                owner,
                user,
                expiryTime: expiryTime.toNumber(),
                timestamp: timestamp.toNumber()
            });
        });
    }

    onAccessRevoked(callback) {
        if (!this.contract) return;
        
        this.contract.on('AccessRevoked', (fileId, owner, user, timestamp) => {
            callback({
                fileId: fileId.toNumber(),
                owner,
                user,
                timestamp: timestamp.toNumber()
            });
        });
    }
}

export default new BlockchainService();

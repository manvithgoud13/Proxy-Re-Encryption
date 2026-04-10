import { Buffer } from 'buffer';

// Make Buffer available globally
window.Buffer = Buffer;

const IPFS_HOST = process.env.REACT_APP_IPFS_HOST || '127.0.0.1';
const IPFS_PORT = process.env.REACT_APP_IPFS_PORT || '5001';
const IPFS_PROTOCOL = process.env.REACT_APP_IPFS_PROTOCOL || 'http';

// Mock IPFS for testing when IPFS is not installed
const USE_MOCK = true; // Set to false when IPFS is running

// SessionStorage-backed mock IPFS (persists during session, larger quota)
class MockIPFSStorage {
    set(key, value) {
        try {
            sessionStorage.setItem(`ipfs_${key}`, value);
        } catch (e) {
            console.warn('SessionStorage full, using memory fallback');
            this.memoryFallback = this.memoryFallback || new Map();
            this.memoryFallback.set(key, value);
        }
    }
    
    get(key) {
        try {
            const value = sessionStorage.getItem(`ipfs_${key}`);
            if (value) return value;
        } catch (e) {
            console.warn('SessionStorage error, checking memory fallback');
        }
        return this.memoryFallback?.get(key);
    }
    
    get size() {
        try {
            let count = 0;
            for (let i = 0; i < sessionStorage.length; i++) {
                if (sessionStorage.key(i).startsWith('ipfs_')) count++;
            }
            return count + (this.memoryFallback?.size || 0);
        } catch (e) {
            return this.memoryFallback?.size || 0;
        }
    }
}

const mockIPFSStorage = new MockIPFSStorage();

class IPFSService {
    constructor() {
        this.client = null;
        // IPFS client will be initialized only when USE_MOCK is false
    }

    async uploadEncryptedFile(encryptedData) {
        try {
            if (USE_MOCK) {
                // Mock IPFS - store in memory (no localStorage limit)
                const jsonString = JSON.stringify(encryptedData);
                const mockCid = 'Qm' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
                mockIPFSStorage.set(mockCid, jsonString);
                console.log('✅ Mock IPFS Upload:', mockCid, `(${(jsonString.length / 1024).toFixed(2)} KB)`);
                return mockCid;
            }

            // Real IPFS implementation
            if (!this.client) {
                const { create } = await import('ipfs-http-client');
                this.client = create({
                    host: IPFS_HOST,
                    port: IPFS_PORT,
                    protocol: IPFS_PROTOCOL
                });
            }

            const jsonString = JSON.stringify(encryptedData);
            const buffer = Buffer.from(jsonString);
            
            const result = await this.client.add(buffer);
            
            return result.path;
        } catch (error) {
            console.error('IPFS upload error:', error);
            throw new Error('Failed to upload to IPFS');
        }
    }

    async downloadEncryptedFile(cid) {
        try {
            if (USE_MOCK) {
                // Mock IPFS - retrieve from memory
                const jsonString = mockIPFSStorage.get(cid);
                if (!jsonString) {
                    throw new Error('File not found in mock IPFS');
                }
                console.log('✅ Mock IPFS Download:', cid);
                return JSON.parse(jsonString);
            }

            // Real IPFS implementation
            if (!this.client) {
                const { create } = await import('ipfs-http-client');
                this.client = create({
                    host: IPFS_HOST,
                    port: IPFS_PORT,
                    protocol: IPFS_PROTOCOL
                });
            }

            const chunks = [];
            
            for await (const chunk of this.client.cat(cid)) {
                chunks.push(chunk);
            }
            
            const buffer = Buffer.concat(chunks);
            const jsonString = buffer.toString('utf8');
            const encryptedData = JSON.parse(jsonString);
            
            return encryptedData;
        } catch (error) {
            console.error('IPFS download error:', error);
            throw new Error('Failed to download from IPFS');
        }
    }

    async deleteFile(cid) {
        try {
            if (USE_MOCK) {
                // Mock IPFS - remove from sessionStorage
                try {
                    sessionStorage.removeItem(`ipfs_${cid}`);
                    console.log('✅ Mock IPFS Delete:', cid);
                } catch (e) {
                    // Try memory fallback
                    mockIPFSStorage.memoryFallback?.delete(cid);
                }
                return true;
            }

            // Real IPFS - Note: IPFS doesn't support deletion by design (content-addressed)
            // Files are garbage collected based on pinning
            if (!this.client) {
                const { create } = await import('ipfs-http-client');
                this.client = create({
                    host: IPFS_HOST,
                    port: IPFS_PORT,
                    protocol: IPFS_PROTOCOL
                });
            }
            
            // Unpin the file (if it was pinned)
            try {
                await this.client.pin.rm(cid);
                console.log('✅ IPFS Unpin:', cid);
            } catch (error) {
                console.warn('File was not pinned or unpin failed:', error.message);
            }
            
            return true;
        } catch (error) {
            console.error('IPFS delete error:', error);
            throw new Error('Failed to delete from IPFS');
        }
    }

    async checkConnection() {
        if (USE_MOCK) {
            console.log('✅ Using Mock IPFS (In-Memory Storage)');
            console.log(`📦 Stored files: ${mockIPFSStorage.size}`);
            return true;
        }
        
        try {
            if (!this.client) {
                const { create } = await import('ipfs-http-client');
                this.client = create({
                    host: IPFS_HOST,
                    port: IPFS_PORT,
                    protocol: IPFS_PROTOCOL
                });
            }
            await this.client.version();
            return true;
        } catch (error) {
            return false;
        }
    }
}

export default new IPFSService();

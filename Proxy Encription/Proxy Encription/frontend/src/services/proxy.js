import axios from 'axios';

const PROXY_API_URL = process.env.REACT_APP_PROXY_API_URL || 'http://localhost:5000/api';

class ProxyService {
    async generateKeyPair() {
        try {
            const response = await axios.post(`${PROXY_API_URL}/keys/generate`);
            return response.data.data;
        } catch (error) {
            console.error('Key generation error:', error);
            throw new Error('Failed to generate key pair');
        }
    }

    async verifyKeyPair(privateKey, publicKey) {
        try {
            const response = await axios.post(`${PROXY_API_URL}/keys/verify`, {
                privateKey,
                publicKey
            });
            return response.data.data.valid;
        } catch (error) {
            console.error('Key verification error:', error);
            throw new Error('Failed to verify key pair');
        }
    }

    async generateReEncryptionKey(ownerPrivateKey, recipientPublicKey, fileId) {
        try {
            const response = await axios.post(`${PROXY_API_URL}/reencryption/generate-key`, {
                ownerPrivateKey,
                recipientPublicKey,
                fileId
            });
            return response.data.data;
        } catch (error) {
            console.error('Re-encryption key generation error:', error);
            throw new Error('Failed to generate re-encryption key');
        }
    }

    async reEncrypt(ciphertext, reEncryptionKey) {
        try {
            const response = await axios.post(`${PROXY_API_URL}/reencryption/transform`, {
                ciphertext,
                reEncryptionKey
            });
            return response.data.data;
        } catch (error) {
            console.error('Re-encryption error:', error);
            throw new Error('Failed to perform re-encryption');
        }
    }

    async getReEncryptionKey(keyId) {
        try {
            const response = await axios.get(`${PROXY_API_URL}/reencryption/key/${keyId}`);
            return response.data.data.reEncryptionKey;
        } catch (error) {
            console.error('Key retrieval error:', error);
            throw new Error('Failed to retrieve re-encryption key');
        }
    }

    async deleteReEncryptionKey(keyId) {
        try {
            const response = await axios.delete(`${PROXY_API_URL}/reencryption/key/${keyId}`);
            return response.data;
        } catch (error) {
            console.error('Key deletion error:', error);
            throw new Error('Failed to delete re-encryption key');
        }
    }

    async getStats() {
        try {
            const response = await axios.get(`${PROXY_API_URL}/stats`);
            return response.data.data;
        } catch (error) {
            console.error('Stats retrieval error:', error);
            throw new Error('Failed to retrieve stats');
        }
    }

    async checkHealth() {
        try {
            const response = await axios.get('http://localhost:5000/health');
            return response.data.status === 'ok';
        } catch (error) {
            return false;
        }
    }
}

export default new ProxyService();

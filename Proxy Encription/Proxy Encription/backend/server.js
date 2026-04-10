const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const AFGHProxyReEncryption = require('./crypto/afgh');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize AFGH crypto system
const afgh = new AFGHProxyReEncryption();

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// In-memory storage for re-encryption keys (in production, use secure storage)
const reEncryptionKeys = new Map();

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        service: 'AFGH Proxy Re-Encryption Service',
        timestamp: new Date().toISOString()
    });
});

/**
 * Generate a new key pair
 * POST /api/keys/generate
 */
app.post('/api/keys/generate', (req, res) => {
    try {
        const keyPair = afgh.generateKeyPair();
        
        res.json({
            success: true,
            data: {
                privateKey: keyPair.privateKey,
                publicKey: keyPair.publicKey
            }
        });
    } catch (error) {
        console.error('Key generation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate key pair'
        });
    }
});

/**
 * Verify key pair validity
 * POST /api/keys/verify
 * Body: { privateKey, publicKey }
 */
app.post('/api/keys/verify', (req, res) => {
    try {
        const { privateKey, publicKey } = req.body;
        
        if (!privateKey || !publicKey) {
            return res.status(400).json({
                success: false,
                error: 'Missing privateKey or publicKey'
            });
        }
        
        const isValid = afgh.verifyKeyPair(privateKey, publicKey);
        
        res.json({
            success: true,
            data: { valid: isValid }
        });
    } catch (error) {
        console.error('Key verification error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to verify key pair'
        });
    }
});

/**
 * Generate re-encryption key
 * POST /api/reencryption/generate-key
 * Body: { ownerPrivateKey, recipientPublicKey, fileId }
 */
app.post('/api/reencryption/generate-key', (req, res) => {
    try {
        const { ownerPrivateKey, recipientPublicKey, fileId } = req.body;
        
        if (!ownerPrivateKey || !recipientPublicKey || !fileId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters'
            });
        }
        
        // Generate re-encryption key
        const reEncryptionKey = afgh.generateReEncryptionKey(
            ownerPrivateKey,
            recipientPublicKey
        );
        
        // Store re-encryption key (mapped to fileId and recipient)
        const keyId = `${fileId}_${recipientPublicKey.x}`;
        reEncryptionKeys.set(keyId, reEncryptionKey);
        
        res.json({
            success: true,
            data: {
                reEncryptionKey,
                keyId
            }
        });
    } catch (error) {
        console.error('Re-encryption key generation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate re-encryption key'
        });
    }
});

/**
 * Perform proxy re-encryption
 * POST /api/reencryption/transform
 * Body: { ciphertext, reEncryptionKey }
 */
app.post('/api/reencryption/transform', (req, res) => {
    try {
        const { ciphertext, reEncryptionKey } = req.body;
        
        if (!ciphertext || !reEncryptionKey) {
            return res.status(400).json({
                success: false,
                error: 'Missing ciphertext or reEncryptionKey'
            });
        }
        
        // Validate ciphertext structure
        if (!ciphertext.C1 || !ciphertext.C2 || !ciphertext.encryptedFile) {
            return res.status(400).json({
                success: false,
                error: 'Invalid ciphertext structure'
            });
        }
        
        // Perform re-encryption transformation
        const reEncryptedCiphertext = afgh.reEncrypt(ciphertext, reEncryptionKey);
        
        // Log transformation (without exposing sensitive data)
        console.log(`[PROXY] Re-encryption performed at ${new Date().toISOString()}`);
        
        res.json({
            success: true,
            data: reEncryptedCiphertext
        });
    } catch (error) {
        console.error('Re-encryption transformation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to perform re-encryption'
        });
    }
});

/**
 * Get stored re-encryption key
 * GET /api/reencryption/key/:keyId
 */
app.get('/api/reencryption/key/:keyId', (req, res) => {
    try {
        const { keyId } = req.params;
        
        const reEncryptionKey = reEncryptionKeys.get(keyId);
        
        if (!reEncryptionKey) {
            return res.status(404).json({
                success: false,
                error: 'Re-encryption key not found'
            });
        }
        
        res.json({
            success: true,
            data: { reEncryptionKey }
        });
    } catch (error) {
        console.error('Key retrieval error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve re-encryption key'
        });
    }
});

/**
 * Delete re-encryption key
 * DELETE /api/reencryption/key/:keyId
 */
app.delete('/api/reencryption/key/:keyId', (req, res) => {
    try {
        const { keyId } = req.params;
        
        const deleted = reEncryptionKeys.delete(keyId);
        
        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Re-encryption key not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Re-encryption key deleted'
        });
    } catch (error) {
        console.error('Key deletion error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete re-encryption key'
        });
    }
});

/**
 * Get proxy statistics
 * GET /api/stats
 */
app.get('/api/stats', (req, res) => {
    res.json({
        success: true,
        data: {
            activeReEncryptionKeys: reEncryptionKeys.size,
            uptime: process.uptime(),
            timestamp: new Date().toISOString()
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('AFGH Proxy Re-Encryption Service');
    console.log('='.repeat(50));
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('='.repeat(50));
});

module.exports = app;

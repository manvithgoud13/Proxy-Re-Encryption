const EC = require('elliptic').ec;
const BN = require('bn.js');
const CryptoJS = require('crypto-js');
const { Buffer } = require('buffer');

// Make Buffer available globally
window.Buffer = Buffer;

/**
 * Client-side AFGH Proxy Re-Encryption implementation
 * Same algorithm as backend but for browser environment
 */

class AFGHCrypto {
    constructor() {
        this.ec = new EC('secp256k1');
        this.curve = this.ec.curve;
    }

    generateKeyPair() {
        const keyPair = this.ec.genKeyPair();
        
        return {
            privateKey: keyPair.getPrivate().toString('hex'),
            publicKey: {
                x: keyPair.getPublic().getX().toString('hex'),
                y: keyPair.getPublic().getY().toString('hex')
            }
        };
    }

    encrypt(fileBuffer, publicKey) {
        const symmetricKey = this._generateRandomKey();
        
        const encryptedFile = CryptoJS.AES.encrypt(
            fileBuffer.toString('base64'),
            symmetricKey
        ).toString();
        
        const r = new BN(this._generateRandomKey(), 'hex');
        const C1 = this.ec.g.mul(r);
        
        const pkPoint = this.ec.keyFromPublic({
            x: publicKey.x,
            y: publicKey.y
        }).getPublic();
        
        const pkPowR = pkPoint.mul(r);
        const keyBN = new BN(symmetricKey, 'hex');
        const keyPoint = this.ec.g.mul(keyBN);
        const C2 = keyPoint.add(pkPowR);
        
        return {
            C1: {
                x: C1.getX().toString('hex'),
                y: C1.getY().toString('hex')
            },
            C2: {
                x: C2.getX().toString('hex'),
                y: C2.getY().toString('hex')
            },
            encryptedFile: encryptedFile
        };
    }

    decrypt(ciphertext, privateKey) {
        const sk = new BN(privateKey, 'hex');
        
        const C1 = this.ec.curve.point(
            new BN(ciphertext.C1.x, 'hex'),
            new BN(ciphertext.C1.y, 'hex')
        );
        
        const C2 = this.ec.curve.point(
            new BN(ciphertext.C2.x, 'hex'),
            new BN(ciphertext.C2.y, 'hex')
        );
        
        const C1_sk = C1.mul(sk);
        const keyPoint = C2.add(C1_sk.neg());
        const symmetricKey = keyPoint.getX().toString('hex').slice(0, 64);
        
        const decryptedFile = CryptoJS.AES.decrypt(
            ciphertext.encryptedFile,
            symmetricKey
        ).toString(CryptoJS.enc.Utf8);
        
        return Buffer.from(decryptedFile, 'base64');
    }

    generateReEncryptionKey(ownerPrivateKey, recipientPublicKey) {
        const pkB = recipientPublicKey.x + recipientPublicKey.y;
        const rkInput = ownerPrivateKey + pkB;
        
        return CryptoJS.SHA256(rkInput).toString();
    }

    _generateRandomKey() {
        const array = new Uint8Array(32);
        window.crypto.getRandomValues(array);
        return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
    }
}

export default AFGHCrypto;

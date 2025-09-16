import crypto from 'crypto';

export class EncryptionService {
  private algorithm = 'aes-256-cbc';
  private key: Buffer;

  constructor() {
    const keyString = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here!';
    this.key = crypto.createHash('sha256').update(keyString).digest();
  }

  encrypt(data: Buffer): Buffer {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(this.algorithm, this.key);
    cipher.setAutoPadding(true);
    
    const encrypted = Buffer.concat([
      iv,
      cipher.update(data),
      cipher.final()
    ]);
    
    return encrypted;
  }

  decrypt(encryptedData: Buffer): Buffer {
    const iv = encryptedData.slice(0, 16);
    const encrypted = encryptedData.slice(16);
    
    const decipher = crypto.createDecipher(this.algorithm, this.key);
    decipher.setAutoPadding(true);
    
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);
    
    return decrypted;
  }

  encryptString(text: string): string {
    const buffer = Buffer.from(text, 'utf8');
    const encrypted = this.encrypt(buffer);
    return encrypted.toString('base64');
  }

  decryptString(encryptedText: string): string {
    const buffer = Buffer.from(encryptedText, 'base64');
    const decrypted = this.decrypt(buffer);
    return decrypted.toString('utf8');
  }
}
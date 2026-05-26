const CryptoJS = require('crypto-js');

const SECRET_KEY = process.env.ENCRYPTION_KEY || 'default-32-char-key-change-this!!';

/**
 * Encrypt a plaintext string (e.g., Gmail App Password)
 * @param {string} plaintext
 * @returns {string} encrypted ciphertext
 */
const encrypt = (plaintext) => {
  try {
    return CryptoJS.AES.encrypt(plaintext, SECRET_KEY).toString();
  } catch (err) {
    throw new Error('Encryption failed');
  }
};

/**
 * Decrypt an encrypted ciphertext string
 * @param {string} ciphertext
 * @returns {string} decrypted plaintext
 */
const decrypt = (ciphertext) => {
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    if (!decrypted) throw new Error('Decryption produced empty string');
    return decrypted;
  } catch (err) {
    throw new Error('Decryption failed — invalid key or corrupted data');
  }
};

module.exports = { encrypt, decrypt };
